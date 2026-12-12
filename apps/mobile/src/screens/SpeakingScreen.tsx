import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../i18n';
import { AiThinking } from '../components/AiThinking';
import { FlatIcon, resolveFlatIcon } from '../components/FlatIcons';
import {
  alignWords,
  analyzeSpeechFluency,
  getDailyDrop,
  LISTENING_TRACKS,
  SPEAKING_TOPICS,
  type AlignmentResult,
  type CoachFeedback,
  type PronunciationReport,
  type SpeakingTopic,
} from '@lingopulse/shared';
import { useAppState } from '../context/AppStateContext';
import { useGame } from '../context/GameContext';
import { AlignmentView, FeedbackView } from '../components/FeedbackView';
import { DailyDoneCard } from '../components/DailyDoneCard';
import { PronunciationReportView } from '../components/PronunciationReportView';
import { RecorderPanel, type RecorderOutput } from '../components/RecorderPanel';
import { Reveal, ScoreRing } from '../components/motion';
import { Badge, Button, Card, Chip, Eyebrow, ScreenHeader, ui, type IconName } from '../components/ui';
import { playAudioUrl } from '../hooks/useSpeechCapture';
import { getCoachFeedback } from '../services/coach';
import { applyReview } from '../services/transcribe';
import { sayEnglish, stopAllAudio } from '../services/neuralTts';
import { THEME, TYPE } from '../theme/colors';

/** Máximo de intentos evaluados con IA por tema/frase: protege cuota de APIs y guarda siempre el mayor puntaje. */
const MAX_SPEAKING_ATTEMPTS = 3;
const MAX_DAILY_SPEAKING_TOPICS = 2;
const MAX_DAILY_READALOUD_PHRASES = 3;

type Mode = 'topic' | 'readaloud';

/**
 * `embedded`: la pantalla vive dentro de una isla (UnitScreen): sin cabecera propia,
 * sin cambiar de tema y sin el modo pronunciación.
 */
export function SpeakingScreen({ topicId, embedded = false }: { topicId?: string; embedded?: boolean }) {
  const { goBack } = useGame();
  const [mode, setMode] = useState<Mode>('topic');
  if (embedded) return <TopicPractice initialTopicId={topicId} embedded />;
  return (
    <View style={ui.screen}>
      <ScreenHeader title="Speaking" subtitle="Habla, grábate y recibe feedback" onBack={goBack} icon="mic" gradient="speaking" />
      <View style={ui.row}>
        <Chip label="Tema libre" icon="chatbubbles" active={mode === 'topic'} onPress={() => setMode('topic')} />
        <Chip label="Pronunciación" icon="pulse" active={mode === 'readaloud'} onPress={() => setMode('readaloud')} />
      </View>
      {mode === 'topic' ? <TopicPractice initialTopicId={topicId} /> : <ReadAloudPractice />}
    </View>
  );
}

function TopicPractice({ initialTopicId, embedded = false }: { initialTopicId?: string; embedded?: boolean }) {
  const { locale } = useAppState();
  const { progress, completeActivity, isDoneToday, countDoneToday } = useGame();
  const initial =
    SPEAKING_TOPICS.find((t) => t.id === initialTopicId) ??
    SPEAKING_TOPICS.find((t) => t.level === progress.level) ??
    SPEAKING_TOPICS[0]!;
  const [topic, setTopic] = useState<SpeakingTopic>(initial);
  const [question, setQuestion] = useState(initial.promptEn);
  const [recording, setRecording] = useState<RecorderOutput | null>(null);
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState<CoachFeedback | null>(null);
  const [loading, setLoading] = useState(false);
  const [recorderKey, setRecorderKey] = useState(0);
  const [reviewing, setReviewing] = useState(false);
  const [attemptsUsed, setAttemptsUsed] = useState(0);
  const [bestScore, setBestScore] = useState<number | null>(null);
  const attemptRef = useRef(0);

  useEffect(() => () => stopAllAudio(), []);

  const say = (t: string) => sayEnglish(t, locale);
  const fluency = useMemo(
    () => (recording && !recording.typed ? analyzeSpeechFluency(transcript || '', recording.metrics) : null),
    [recording, transcript]
  );

  const reset = () => {
    stopAllAudio();
    attemptRef.current += 1;
    setReviewing(false);
    setRecording(null);
    setTranscript('');
    setFeedback(null);
    setRecorderKey((k) => k + 1);
  };

  const nextTopic = () => {
    stopAllAudio();
    const sameLevel = SPEAKING_TOPICS.filter(
      (t) => t.level === topic.level && t.id !== topic.id && !isDoneToday(`speaking:${t.id}`)
    );
    const pool = sameLevel.length ? sameLevel : SPEAKING_TOPICS.filter((t) => t.id !== topic.id && !isDoneToday(`speaking:${t.id}`));
    if (!pool.length) return;
    const next = pool[0]!;
    setTopic(next);
    setQuestion(next.promptEn);
    setAttemptsUsed(0);
    setBestScore(null);
    reset();
  };

  const canTryAgain = attemptsUsed < MAX_SPEAKING_ATTEMPTS;
  const speakingDoneCount = countDoneToday('speaking:');
  const alreadyDoneToday = !embedded && attemptsUsed === 0 && isDoneToday(`speaking:${topic.id}`);
  const dailyCapReached = !embedded && attemptsUsed === 0 && speakingDoneCount >= MAX_DAILY_SPEAKING_TOPICS;

  if (alreadyDoneToday || dailyCapReached) {
    return (
      <DailyDoneCard
        title={alreadyDoneToday ? '¡Tema de voz completado hoy!' : 'Cupo diario de Speaking completado'}
        subtitle={
          alreadyDoneToday
            ? 'Ya grabaste y evaluaste este tema hoy. Guardamos tu mejor puntaje; mañana vuelve una nueva práctica.'
            : `Ya completaste tus ${MAX_DAILY_SPEAKING_TOPICS} sesiones diarias de Speaking con IA hoy. Mañana se desbloquean nuevos temas.`
        }
        badge={`${Math.min(MAX_DAILY_SPEAKING_TOPICS, speakingDoneCount)}/${MAX_DAILY_SPEAKING_TOPICS} hoy`}
      />
    );
  }

  const analyzeWith = async (rec: RecorderOutput, rawText: string) => {
    if (loading) return;
    const clean = rawText.trim();
    if (clean.split(/\s+/).filter(Boolean).length < 3) return;
    stopAllAudio();
    setLoading(true);
    let fb: CoachFeedback;
    try {
      fb = await getCoachFeedback({
        skill: 'speaking',
        level: topic.level,
        promptEn: question,
        text: clean,
        targetWords: topic.targetWords,
        minWords: Math.round(topic.suggestedSeconds * 1.2),
        audio: rec.typed ? undefined : rec.metrics,
        pronunciation: rec.typed ? null : rec.pronunciation,
      });
    } catch {
      setLoading(false);
      return;
    }
    const nextAttempts = attemptsUsed + 1;
    const topScore = bestScore === null ? fb.overallScore : Math.max(bestScore, fb.overallScore);
    setAttemptsUsed(nextAttempts);
    setBestScore(topScore);
    setFeedback(fb);
    setLoading(false);
    // Siempre guarda el mejor puntaje alcanzado (nunca baja la nota del estudiante).
    completeActivity({
      kind: 'speaking',
      title: topic.title,
      refId: topic.id,
      score: topScore,
      speakingSec: rec.typed ? 0 : rec.metrics.voicedMs / 1000,
    });
  };

  const analyze = () => {
    if (!recording) return;
    void analyzeWith(recording, transcript);
  };

  return (
    <View style={{ gap: 14 }}>
      <Reveal index={0}>
        <Card>
          <View style={ui.rowBetween}>
            <View style={[ui.row, { flexWrap: 'wrap' }]}>
              <Badge label={`Tema · ${topic.level}`} color={THEME.red} bg="#FFF0F3" icon="chatbubbles" />
              <Badge
                label={
                  bestScore !== null
                    ? `Mejor: ${bestScore}% · ${attemptsUsed}/${MAX_SPEAKING_ATTEMPTS}`
                    : `Intentos: ${attemptsUsed}/${MAX_SPEAKING_ATTEMPTS}`
                }
                color={bestScore !== null ? THEME.green : THEME.violet}
                bg={bestScore !== null ? '#EAF8EF' : '#F3F0FF'}
                icon={bestScore !== null ? 'trophy' : 'mic'}
              />
            </View>
            {embedded ? null : <Button label="Otro tema" small variant="secondary" icon="shuffle" onPress={nextTopic} />}
          </View>
          <Text style={TYPE.title1}>{topic.title}</Text>
          <Text style={[TYPE.body, { fontWeight: '500' }]}>{question}</Text>
          <View style={ui.row}>
            <Button label="Escuchar pregunta" icon="volume-high" small variant="blue" onPress={() => say(question)} />
          </View>
          {question === topic.promptEn ? (
            <>
              <Text style={[TYPE.caption, { marginTop: 4 }]}>Ideas para tu respuesta</Text>
              {topic.guidingQuestions.map((q) => (
                <View key={q} style={styles.bulletRow}>
                  <View style={styles.dot} />
                  <Text style={styles.bullet}>{q}</Text>
                </View>
              ))}
              <Text style={[TYPE.caption, { marginTop: 4 }]}>Frases útiles</Text>
              <View style={ui.rowWrap}>
                {topic.usefulPhrases.map((p) => (
                  <Badge key={p} label={p} color={THEME.ink} bg={THEME.fill} />
                ))}
              </View>
            </>
          ) : null}
          <Text style={[TYPE.caption, { marginTop: 4 }]}>Intenta usar · bonus</Text>
          <View style={ui.rowWrap}>
            {topic.targetWords.map((w) => {
              const used = feedback?.targetWordsUsed.includes(w);
              return (
                <Badge
                  key={w}
                  label={w}
                  icon={used ? 'checkmark-circle' : 'add-circle-outline'}
                  color={used ? THEME.green : THEME.violet}
                  bg={used ? '#EAF8EF' : '#F3F0FF'}
                />
              );
            })}
          </View>
        </Card>
      </Reveal>

      {!recording ? (
        <Reveal index={1}>
          <Card>
            <RecorderPanel
              key={recorderKey}
              locale={locale}
              targetSeconds={topic.suggestedSeconds}
              maxSeconds={Math.min(90, topic.suggestedSeconds + 15)}
              hint={`Habla unos ${topic.suggestedSeconds} segundos (intento ${Math.min(attemptsUsed + 1, MAX_SPEAKING_ATTEMPTS)} de ${MAX_SPEAKING_ATTEMPTS})`}
              onResult={(out) => {
                const attempt = ++attemptRef.current;
                setRecording(out);
                setTranscript(out.transcript);
                // Califica automáticamente al terminar de hablar si dijo al menos 3 palabras (sin paso extra obligatorio).
                if (out.transcript.trim().split(/\s+/).filter(Boolean).length >= 3) {
                  void analyzeWith(out, out.transcript);
                }
                if (!out.review) return;
                // La revisión de IA llega después: afina la pronunciación y trae la transcripción literal.
                setReviewing(true);
                out.review.then((review) => {
                  if (attempt !== attemptRef.current) return;
                  setReviewing(false);
                  if (!review) return;
                  setRecording((prev) => {
                    if (!prev) return prev;
                    const pronunciation = applyReview(prev.pronunciation, review);
                    return {
                      ...prev,
                      pronunciation,
                      metrics: { ...prev.metrics, assessedPronunciation: pronunciation?.pronScore ?? prev.metrics.assessedPronunciation },
                    };
                  });
                  // Solo se reemplaza el texto si el usuario no lo editó mientras tanto.
                  if (review.transcript) setTranscript((t) => (t === out.transcript ? review.transcript : t));
                });
              }}
            />
          </Card>
        </Reveal>
      ) : (
        <Reveal index={0}>
          <Card>
            <View style={ui.rowBetween}>
              <Eyebrow icon="headset">Tu respuesta</Eyebrow>
              {recording.audioUrl ? (
                <Button label="Reproducir" icon="play" small variant="secondary" onPress={() => playAudioUrl(recording.audioUrl!)} />
              ) : null}
            </View>
            <Text style={TYPE.footnote}>
              {recording.typed
                ? 'Texto escrito (sin micrófono disponible en este dispositivo).'
                : transcript
                  ? 'Transcripción exacta de lo que dijiste en tu grabación (solo lectura).'
                  : 'No se pudo transcribir el audio. Intenta hablar un poco más cerca del micrófono.'}
            </Text>
            <View style={[ui.input, { minHeight: 74, justifyContent: 'center', backgroundColor: THEME.fill }]}>
              <Text style={[TYPE.body, { color: transcript ? THEME.ink : THEME.ink3 }]}>
                {transcript || 'Sin transcripción detectada…'}
              </Text>
            </View>

            {fluency ? (
              <View style={styles.metrics}>
                <Metric icon="time-outline" label="Duración" value={`${Math.round(recording.metrics.durationMs / 1000)} s`} />
                <Metric icon="speedometer-outline" label="Palabras/min" value={transcript ? String(fluency.wpm) : '—'} />
                <Metric icon="pause-circle-outline" label="Pausas" value={String(fluency.pauseCount)} />
                <Metric icon="mic-outline" label="Con voz" value={`${Math.round(recording.metrics.voicedMs / 1000)} s`} />
                <Metric icon="chatbubble-ellipses-outline" label="Muletillas" value={transcript ? String(fluency.fillers.total) : '—'} />
                <Metric
                  icon="sparkles-outline"
                  label="Claridad"
                  value={fluency.pronunciationScore !== null ? `${fluency.pronunciationScore}%` : '—'}
                />
              </View>
            ) : null}

            {recording.pronunciation ? (
              <PronunciationReportView report={recording.pronunciation} locale={locale} reviewing={reviewing} />
            ) : null}

            {!feedback && !loading ? (
              <View style={{ gap: 8 }}>
                {transcript.trim().split(/\s+/).filter(Boolean).length < 3 ? (
                  <Text style={[TYPE.footnote, { color: THEME.red, fontWeight: '700' }]}>
                    Di al menos 3 palabras en inglés para poder calificarte y mostrarte errores.
                  </Text>
                ) : null}
                <View style={ui.row}>
                  <Button
                    label="Analizar respuesta"
                    icon="sparkles"
                    onPress={analyze}
                    disabled={loading || transcript.trim().split(/\s+/).filter(Boolean).length < 3}
                    style={{ flex: 1 }}
                  />
                  <Button label="Repetir" icon="refresh" variant="secondary" onPress={reset} disabled={loading} />
                </View>
              </View>
            ) : null}
            {loading ? <AiThinking label="Analizando con IA" /> : null}
          </Card>
        </Reveal>
      )}

      {feedback ? (
        <>
          <FeedbackView feedback={feedback} onSpeak={say} />
          {bestScore !== null ? (
            <Card tone="green" style={{ paddingVertical: 12 }}>
              <View style={ui.rowBetween}>
                <Text style={[TYPE.callout, { fontWeight: '700', color: THEME.ink }]}>
                  Mejor puntaje guardado: {bestScore}%
                </Text>
                <Badge
                  label={`${attemptsUsed}/${MAX_SPEAKING_ATTEMPTS} intentos`}
                  color={canTryAgain ? THEME.violet : THEME.green}
                  bg="#FFFFFF"
                />
              </View>
              {!canTryAgain ? (
                <Text style={TYPE.footnote}>
                  Completaste tus {MAX_SPEAKING_ATTEMPTS} intentos en este tema y guardamos tu puntaje más alto.
                </Text>
              ) : null}
            </Card>
          ) : null}
          <View style={ui.row}>
            {canTryAgain ? (
              <Button
                label={`Intentar mejorar (${MAX_SPEAKING_ATTEMPTS - attemptsUsed} rest.)`}
                variant="secondary"
                icon="refresh"
                onPress={reset}
                style={{ flex: 1 }}
              />
            ) : !embedded && countDoneToday('speaking:') < MAX_DAILY_SPEAKING_TOPICS ? (
              <Button label="Probar otro tema" variant="secondary" icon="shuffle" onPress={nextTopic} style={{ flex: 1 }} />
            ) : null}
            {feedback.followUpQuestion && canTryAgain ? (
              <Button
                label="Siguiente pregunta"
                icon="chatbubble-ellipses"
                onPress={() => {
                  setQuestion(feedback.followUpQuestion);
                  reset();
                  say(feedback.followUpQuestion);
                }}
                style={{ flex: 1 }}
              />
            ) : null}
          </View>
        </>
      ) : null}
    </View>
  );
}

function Metric({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <FlatIcon name={resolveFlatIcon(icon)} size={16} color={THEME.ink2} />
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function ReadAloudPractice() {
  const { locale } = useAppState();
  const { todayKey, completeActivity, progress, markDoneToday, countDoneToday } = useGame();
  const sentences = useMemo(() => {
    const drop = getDailyDrop(todayKey, progress.level);
    return [...drop.items.map((i) => i.examples[0]!).filter(Boolean), ...LISTENING_TRACKS.filter((t) => t.level === progress.level).flatMap((t) => t.dictation)];
  }, [todayKey, progress.level]);
  const [idx, setIdx] = useState(0);
  const [result, setResult] = useState<AlignmentResult | null>(null);
  const [pron, setPron] = useState<PronunciationReport | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const attemptRef = useRef(0);
  const [noTranscript, setNoTranscript] = useState(false);
  const [attempts, setAttempts] = useState<number[]>([]);
  const [phraseTries, setPhraseTries] = useState(0);
  const [phraseBest, setPhraseBest] = useState<number | null>(null);
  const [rewarded, setRewarded] = useState(false);
  const sentence = sentences.length ? sentences[idx % sentences.length]! : 'I practise English a little every day.';

  useEffect(() => () => stopAllAudio(), []);

  const onResult = (out: RecorderOutput) => {
    const attempt = ++attemptRef.current;
    setPron(out.pronunciation);
    setReviewing(!!out.review);
    out.review?.then((review) => {
      if (attempt !== attemptRef.current) return;
      setReviewing(false);
      setPron((prev) => applyReview(prev, review));
    });
    if (!out.transcript && !out.pronunciation) {
      setNoTranscript(true);
      setResult(null);
      return;
    }
    setNoTranscript(false);
    const r = alignWords(sentence, out.transcript);
    setResult(r);
    const currentScore = out.pronunciation ? out.pronunciation.pronScore : r.accuracy;
    const bestForPhrase = phraseBest === null ? currentScore : Math.max(phraseBest, currentScore);
    const nextTries = phraseTries + 1;
    setPhraseBest(bestForPhrase);
    setPhraseTries(nextTries);
    if (bestForPhrase >= 60 || nextTries >= MAX_SPEAKING_ATTEMPTS) {
      markDoneToday(`readaloud:${idx % Math.max(1, sentences.length)}`);
    }
    const next = [...attempts, bestForPhrase];
    setAttempts(next);
    if (next.length >= 3 && !rewarded) {
      setRewarded(true);
      completeActivity({
        kind: 'speaking',
        title: 'Pronunciación: lectura en voz alta',
        score: Math.max(...next),
        speakingSec: next.length * 4,
      });
    }
  };

  const readAloudDoneCount = countDoneToday('readaloud:');
  if (readAloudDoneCount >= MAX_DAILY_READALOUD_PHRASES && phraseTries === 0) {
    return (
      <DailyDoneCard
        title="Pronunciación diaria completada"
        subtitle={`Ya practicaste tus ${MAX_DAILY_READALOUD_PHRASES} frases de pronunciación con IA hoy. Mañana se desbloquean frases nuevas.`}
        badge={`${MAX_DAILY_READALOUD_PHRASES}/${MAX_DAILY_READALOUD_PHRASES} hoy`}
      />
    );
  }

  return (
    <View style={{ gap: 14 }}>
      <Reveal index={0} key={idx}>
        <Card>
          <Eyebrow icon="pulse">
            Frase {(idx % sentences.length) + 1} de {sentences.length}
          </Eyebrow>
          <Text style={styles.sentence}>{sentence}</Text>
          <View style={ui.row}>
            <Button label="Escuchar" icon="volume-high" small variant="blue" onPress={() => sayEnglish(sentence, locale)} />
            <Button
              label="Lento"
              icon="speedometer-outline"
              small
              variant="secondary"
              onPress={() => sayEnglish(sentence, locale, { slow: true })}
            />
          </View>
          <Text style={TYPE.footnote}>Escucha el modelo y léela en voz alta. Comparo palabra por palabra lo que se entendió.</Text>
        </Card>
      </Reveal>
      <Card>
        {phraseTries < MAX_SPEAKING_ATTEMPTS ? (
          <RecorderPanel
            key={`${idx}-${phraseTries}`}
            locale={locale}
            maxSeconds={25}
            hint={`Lee la frase en voz alta (intento ${phraseTries + 1} de ${MAX_SPEAKING_ATTEMPTS})`}
            onResult={onResult}
            referenceText={sentence}
          />
        ) : (
          <View style={{ gap: 10, alignItems: 'center', paddingVertical: 8 }}>
            <Badge label={`Mejor puntaje en esta frase: ${phraseBest ?? 0}%`} color={THEME.green} bg="#EAF8EF" icon="trophy" />
            <Text style={[TYPE.footnote, { textAlign: 'center' }]}>
              Ya usaste tus {MAX_SPEAKING_ATTEMPTS} intentos en esta frase. Continúa con la siguiente para seguir sumando.
            </Text>
          </View>
        )}
        {noTranscript ? (
          <Text style={TYPE.footnote}>
            Tu audio se grabó, pero el servicio de evaluación está temporalmente ocupado. Inténtalo de nuevo en unos segundos.
          </Text>
        ) : null}
      </Card>
      {result ? (
        <Reveal index={0}>
          <Card>
            <View style={ui.rowBetween}>
              {pron ? (
                <Text style={TYPE.headline}>Tu pronunciación</Text>
              ) : (
                <ScoreRing score={result.accuracy} size={72} stroke={8} label="precisión" />
              )}
              <Button
                label="Siguiente"
                small
                icon="arrow-forward"
                onPress={() => {
                  stopAllAudio();
                  setIdx((i) => i + 1);
                  setResult(null);
                  setPron(null);
                  setPhraseTries(0);
                  setPhraseBest(null);
                  setReviewing(false);
                  attemptRef.current += 1;
                }}
              />
            </View>
            {pron ? <PronunciationReportView report={pron} locale={locale} reviewing={reviewing} /> : <AlignmentView result={result} />}
            <Text style={TYPE.footnote}>
              Intentos: {attempts.map((a) => `${a}%`).join(' · ')}
              {attempts.length < 3 ? ` · ${3 - attempts.length} más para completar la actividad` : ' · actividad completada'}
            </Text>
          </Card>
        </Reveal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bulletRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: THEME.red },
  bullet: { flex: 1, fontSize: 15, lineHeight: 21, color: THEME.ink },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: {
    flexGrow: 1,
    width: '30%',
    backgroundColor: THEME.fill,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 3,
  },
  metricValue: { fontSize: 19, fontWeight: '600', color: THEME.ink, fontVariant: ['tabular-nums'] },
  metricLabel: { fontSize: 11, fontWeight: '500', color: THEME.ink2 },
  sentence: { fontSize: 24, lineHeight: 32, fontWeight: '600', color: THEME.ink, letterSpacing: -0.4 },
});
