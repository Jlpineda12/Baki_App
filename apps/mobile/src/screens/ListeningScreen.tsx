import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../i18n';
import {
  alignWords,
  LISTENING_PROFILES,
  LISTENING_TRACKS,
  seededShuffle,
  type AlignmentResult,
  type ListeningTrack,
} from '@lingopulse/shared';
import { useAppState } from '../context/AppStateContext';
import { useGame } from '../context/GameContext';
import { AlignmentView } from '../components/FeedbackView';
import { BakiReactionStage } from '../components/BakiReactionStage';
import { DailyDoneCard } from '../components/DailyDoneCard';
import { FlatIcon } from '../components/FlatIcons';
import { FocusBakiPrompt, FocusBottomBar, KahootChoiceGrid } from '../components/FocusStage';
import { AnimatedBar, PressableScale } from '../components/motion';
import { Badge, Body, Button, Card, Chip, Eyebrow, Muted, ScreenHeader, ui } from '../components/ui';
import { stopAllAudio } from '../services/neuralTts';
import { speakSequence } from '../services/speech';
import { COLORS, FONTS, PASTEL, RADIUS, THEME } from '../theme/colors';

const MAX_DAILY_LISTENING = 2;
const WAVE_WEIGHTS = [0.42, 0.78, 0.55, 1, 0.68, 0.92, 0.48, 0.85, 0.6, 0.95, 0.52, 0.75];

/** Ecualizador compacto animado mientras se reproduce el audio de Listening. */
function AudioWaveBars({ active }: { active: boolean }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) {
      anim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 520, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(anim, { toValue: 0, duration: 520, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, anim]);

  return (
    <View style={styles.waveBox} accessibilityLabel={active ? 'Reproduciendo audio' : 'Audio en pausa'}>
      {WAVE_WEIGHTS.map((w, idx) => {
        const minScale = 0.25 + (idx % 3) * 0.1;
        const maxScale = w;
        const scaleY = active
          ? anim.interpolate({
              inputRange: [0, 1],
              outputRange: idx % 2 === 0 ? [minScale, maxScale] : [maxScale, minScale],
            })
          : 0.28 + (idx % 3) * 0.08;
        return (
          <Animated.View
            key={idx}
            style={[
              styles.waveBar,
              {
                backgroundColor: active ? '#6D4AFF' : '#D3CAE8',
                transform: [{ scaleY }],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

export function ListeningScreen({ trackId, embedded = false }: { trackId?: string; embedded?: boolean }) {
  const { goBack, completeActivity, progress, isDoneToday, countDoneToday, pet, petStage } = useGame();
  const { locale } = useAppState();
  const [track, setTrack] = useState<ListeningTrack>(
    () =>
      LISTENING_TRACKS.find((t) => t.id === trackId) ??
      LISTENING_TRACKS.find((t) => t.level === progress.level) ??
      LISTENING_TRACKS[0]!
  );
  // La dificultad depende del nivel del audio: velocidad, escuchas, pausas, acentos y transcripción.
  const profile = LISTENING_PROFILES[track.level];
  const [slow, setSlow] = useState(false);
  const rate = slow && profile.allowSlow ? profile.slowRate : profile.rate;
  const [playing, setPlaying] = useState(false);
  const [plays, setPlays] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [qIdx, setQIdx] = useState(0);
  const [dictIdx, setDictIdx] = useState(0);
  const [dictText, setDictText] = useState('');
  const [dictResults, setDictResults] = useState<AlignmentResult[]>([]);
  const [finished, setFinished] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => () => stopAllAudio(), []);

  // Mezcla determinista de opciones en cada intento (evita patrones de posición fija)
  const shuffledQuestions = useMemo(
    () =>
      track.questions.map((q, qi) => {
        const indexed = q.options.map((text, idx) => ({ text, isAnswer: idx === q.answerIndex }));
        const mixed = seededShuffle(indexed, `${track.id}-${qi}-${attempt}`);
        return {
          ...q,
          options: mixed.map((m) => m.text),
          answerIndex: mixed.findIndex((m) => m.isAnswer),
        };
      }),
    [track, attempt],
  );

  const playsLeft = profile.maxPlays === null ? null : Math.max(0, profile.maxPlays - plays);
  const play = () => {
    if (playsLeft === 0) return;
    setPlaying(true);
    setPlays((p) => p + 1);
    speakSequence(
      track.segments.map((s) => ({ text: s.text, voice: s.speaker === 'B' ? 1 : 0 })),
      locale,
      { rate, gapMs: profile.gapMs, mixAccents: profile.mixAccents, onDone: () => setPlaying(false) }
    );
  };

  const correct = shuffledQuestions.filter((q, i) => answers[i] === q.answerIndex).length;
  const allAnswered = Object.keys(answers).length === shuffledQuestions.length;
  const passedListening = shuffledQuestions.length === 0 || correct / shuffledQuestions.length >= 0.5;
  const transcriptAllowed =
    profile.transcript === 'always' ||
    (profile.transcript === 'after_first_play' && plays > 0) ||
    (profile.transcript === 'after_answers' && allAnswered);
  const dictationSentence = track.dictation[dictIdx];
  const dictAvg = dictResults.length
    ? Math.round(dictResults.reduce((a, r) => a + r.accuracy, 0) / dictResults.length)
    : 0;

  const finish = () => {
    const qScore = (correct / track.questions.length) * 100;
    const score = dictResults.length ? Math.round(qScore * 0.6 + dictAvg * 0.4) : Math.round(qScore);
    completeActivity({ kind: 'listening', title: track.title, score, refId: track.id });
    setFinished(true);
  };

  const switchTrack = (t: ListeningTrack) => {
    stopAllAudio();
    setTrack(t);
    setPlays(0);
    setSlow(false);
    setShowTranscript(false);
    setAnswers({});
    setQIdx(0);
    setDictIdx(0);
    setDictText('');
    setDictResults([]);
    setFinished(false);
    setAttempt(0);
  };

  const listeningDoneCount = countDoneToday('listening:');
  const alreadyDoneToday = !embedded && !finished && isDoneToday(`listening:${track.id}`);
  const dailyCapReached = !embedded && !finished && listeningDoneCount >= MAX_DAILY_LISTENING;

  if (alreadyDoneToday || dailyCapReached) {
    return (
      <View style={ui.screen}>
        <ScreenHeader title={track.title} subtitle={`Listening · ${track.level}`} onBack={goBack} icon="headset" gradient="listening" />
        <DailyDoneCard
          title={alreadyDoneToday ? '¡Escucha completada hoy!' : 'Cupo diario de Listening completado'}
          subtitle={
            alreadyDoneToday
              ? 'Ya completaste este audio hoy. Tu progreso quedó guardado; mañana vuelve una nueva práctica.'
              : `Ya completaste tus ${MAX_DAILY_LISTENING} prácticas diarias de Listening hoy. Mañana se desbloquean nuevos audios.`
          }
          badge={`${Math.min(MAX_DAILY_LISTENING, listeningDoneCount)}/${MAX_DAILY_LISTENING} hoy`}
        />
      </View>
    );
  }

  return (
    <View style={ui.screen}>
      {embedded ? null : (
        <ScreenHeader title={track.title} subtitle={`Listening · ${track.level}`} onBack={goBack} icon="headset" gradient="listening" />
      )}

      {/* Progreso visual compacto de la sesión de Listening */}
      <View style={styles.progressWrap}>
        <View style={ui.rowBetween}>
          <Badge
            label={`Preguntas ${Object.keys(answers).length}/${shuffledQuestions.length}`}
            color={COLORS.purple}
            bg={PASTEL.violet}
            icon="help-circle"
          />
          <Badge
            label={`Dictado ${Math.min(dictResults.length, track.dictation.length)}/${track.dictation.length}`}
            color={THEME.blue}
            bg={PASTEL.sky}
            icon="keypad"
          />
        </View>
        <AnimatedBar
          value={
            (Object.keys(answers).length + Math.min(dictResults.length, track.dictation.length)) /
            Math.max(1, shuffledQuestions.length + track.dictation.length)
          }
          colors={['#6D4AFF', '#1B6EF3']}
          height={7}
          track="#ECEAF3"
        />
      </View>

      <Card tone="purple">
        <Eyebrow color={COLORS.purple} icon="information-circle">Contexto</Eyebrow>
        <Body>{track.contextEs}</Body>
        <Badge label={`Dificultad ${track.level}: ${profile.labelEs}`} icon="speedometer-outline" color={COLORS.purple} bg="#F3EEFF" />
        <AudioWaveBars active={playing} />
        {profile.allowSlow ? (
          <View style={ui.rowWrap}>
            <Chip label="Velocidad del nivel" icon="speedometer-outline" active={!slow} onPress={() => setSlow(false)} />
            <Chip label="Más lento" icon="speedometer-outline" active={slow} onPress={() => setSlow(true)} />
          </View>
        ) : null}
        <View style={ui.row}>
          <Button
            label={
              playing
                ? 'Detener'
                : playsLeft === 0
                  ? 'Sin escuchas restantes'
                  : plays
                    ? 'Escuchar otra vez'
                    : 'Reproducir audio'
            }
            icon={playing ? 'stop' : 'play'}
            disabled={!playing && playsLeft === 0}
            onPress={() => {
              if (playing) {
                stopAllAudio();
                setPlaying(false);
              } else play();
            }}
            style={{ flex: 1 }}
          />
        </View>
        <Muted>
          {playsLeft === null
            ? `Reproducciones: ${plays} · Consejo: escucha la primera vez sin leer.`
            : `Te quedan ${playsLeft} de ${profile.maxPlays} escuchas. Concéntrate en la idea general y luego en los detalles.`}
        </Muted>
        {transcriptAllowed ? (
          <PressableScale onPress={() => setShowTranscript((v) => !v)} hapticKind="select" style={styles.transcriptToggle}>
            <FlatIcon name="book" size={14} color="#6D4AFF" />
            <Text style={styles.link}>{showTranscript ? 'Ocultar transcripción' : 'Mostrar transcripción'}</Text>
          </PressableScale>
        ) : (
          <Muted>
            {profile.transcript === 'after_first_play'
              ? 'La transcripción se abre después de la primera escucha.'
              : 'La transcripción se abre cuando respondas todas las preguntas.'}
          </Muted>
        )}
        {showTranscript && transcriptAllowed ? (
          <View style={styles.transcript}>
            {track.segments.map((s, i) => (
              <Text key={i} style={styles.transcriptLine}>
                {s.speaker !== 'Narrator' ? <Text style={styles.speaker}>{s.speaker}: </Text> : null}
                {s.text}
              </Text>
            ))}
          </View>
        ) : null}
      </Card>

      <View style={{ gap: 18 }}>
        {plays === 0 ? (
          <Card>
            <Eyebrow icon="help-circle">Comprensión</Eyebrow>
            <Muted>Reproduce el audio al menos una vez arriba para desbloquear las preguntas de comprensión.</Muted>
          </Card>
        ) : shuffledQuestions[qIdx] ? (
          <View style={{ gap: 18 }}>
            <View style={ui.rowBetween}>
              <View style={{ flex: 1, marginRight: 12 }}>
                <AnimatedBar
                  value={(Object.keys(answers).length || 0.15) / Math.max(1, shuffledQuestions.length)}
                  colors={['#6D4AFF', '#18A86B']}
                  height={12}
                  track="#EAE7F2"
                />
              </View>
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#6E6B7B' }}>
                {qIdx + 1} / {shuffledQuestions.length}
              </Text>
            </View>

            <FocusBakiPrompt
              eyebrow="Listening · Comprensión"
              instruction="Responde según lo que escuchaste"
              prompt={shuffledQuestions[qIdx]!.question}
              reactionKind={
                answers[qIdx] === undefined
                  ? null
                  : answers[qIdx] === shuffledQuestions[qIdx]!.answerIndex
                    ? 'passed'
                    : 'mistake'
              }
              reactionKey={qIdx * 10 + (answers[qIdx] ?? 0)}
              onSpeak={playsLeft !== 0 && !playing ? play : undefined}
            />

            <KahootChoiceGrid
              options={shuffledQuestions[qIdx]!.options}
              picked={answers[qIdx]}
              answerIndex={shuffledQuestions[qIdx]!.answerIndex}
              onPick={(opt) => setAnswers((a) => ({ ...a, [qIdx]: opt }))}
            />

            {answers[qIdx] !== undefined ? (
              <FocusBottomBar
                status={answers[qIdx] === shuffledQuestions[qIdx]!.answerIndex ? 'right' : 'wrong'}
                title={
                  answers[qIdx] === shuffledQuestions[qIdx]!.answerIndex
                    ? '¡Excelente oído!'
                    : 'Detalle clave del audio'
                }
                detail={shuffledQuestions[qIdx]!.explanationEn}
                actionLabel={
                  qIdx < shuffledQuestions.length - 1
                    ? `Siguiente (${qIdx + 2}/${shuffledQuestions.length})`
                    : `${correct}/${shuffledQuestions.length} listas ✓`
                }
                actionDisabled={qIdx >= shuffledQuestions.length - 1}
                onAction={() => setQIdx((i) => Math.min(shuffledQuestions.length - 1, i + 1))}
              />
            ) : (
              <FocusBottomBar
                status="idle"
                title="Elige la opción correcta"
                actionLabel="Comprobar"
                actionDisabled
                onAction={() => undefined}
              />
            )}
          </View>
        ) : null}
      </View>

      <Card>
        <Eyebrow icon="keypad">Dictado {Math.min(dictIdx + 1, track.dictation.length)}/{track.dictation.length}</Eyebrow>
        {dictationSentence ? (
          <>
            <Muted>Escucha la frase y escríbela exactamente.</Muted>
            <View style={ui.row}>
              <Button label="Escuchar frase" icon="volume-high" small variant="blue" onPress={() => speakSequence([{ text: dictationSentence }], locale, { rate: profile.rate })} />
              <Button label="Lento" icon="speedometer-outline" small variant="secondary" onPress={() => speakSequence([{ text: dictationSentence }], locale, { rate: profile.slowRate })} />
            </View>
            <TextInput
              value={dictText}
              onChangeText={(next) => {
                if (next.length - dictText.length > 18) return;
                setDictText(next);
              }}
              placeholder="Type what you hear…"
              placeholderTextColor={COLORS.inkMuted}
              style={[ui.input, { minHeight: 60 }]}
              autoCapitalize="none"
              autoCorrect={false}
              contextMenuHidden
            />
            {dictResults[dictIdx] ? (
              <>
                <Text style={styles.accuracy}>{dictResults[dictIdx]!.accuracy}% correcto</Text>
                <AlignmentView result={dictResults[dictIdx]!} />
                <Button
                  label={dictIdx + 1 < track.dictation.length ? 'Siguiente frase' : 'Terminar dictado'}
                  small
                  onPress={() => {
                    setDictIdx((d) => d + 1);
                    setDictText('');
                  }}
                />
              </>
            ) : (
              <Button
                label="Comprobar"
                disabled={!dictText.trim()}
                onPress={() =>
                  setDictResults((r) => {
                    const copy = [...r];
                    copy[dictIdx] = alignWords(dictationSentence, dictText);
                    return copy;
                  })
                }
              />
            )}
          </>
        ) : (
          <Text style={styles.accuracy}>Promedio de dictado: {dictAvg}% ✓</Text>
        )}
      </Card>

      {!finished ? (
        allAnswered && !passedListening ? (
          <View style={{ gap: 8 }}>
            <Muted>Escucha con atención y acierta al menos la mitad de las preguntas para completar Listening.</Muted>
            <Button
              label="Reintentar preguntas"
              variant="secondary"
              icon="refresh"
              onPress={() => {
                setAnswers({});
                setQIdx(0);
                setAttempt((a) => a + 1);
              }}
            />
          </View>
        ) : (
          <Button
            label={plays === 0 ? 'Escucha primero el audio' : 'Terminar y guardar progreso'}
            variant="success"
            icon="flag"
            disabled={!allAnswered || plays === 0}
            onPress={finish}
          />
        )
      ) : embedded ? (
        <Card tone="green" style={{ alignItems: 'center', gap: 10 }}>
          <BakiReactionStage
            kind={correct === shuffledQuestions.length ? 'perfect' : 'passed'}
            pet={pet}
            stage={petStage.stage}
            variant="hero"
          />
          <Text style={styles.done}>Listening completado</Text>
        </Card>
      ) : (
        <Card tone="green" style={{ alignItems: 'center', gap: 10 }}>
          <BakiReactionStage
            kind={correct === shuffledQuestions.length ? 'perfect' : 'passed'}
            pet={pet}
            stage={petStage.stage}
            variant="hero"
          />
          <Text style={styles.done}>Listening completado</Text>
          {countDoneToday('listening:') < MAX_DAILY_LISTENING ? (
            <>
              <Muted>Prueba otro audio:</Muted>
              <View style={ui.rowWrap}>
                {LISTENING_TRACKS.filter(
                  (t) => t.id !== track.id && t.level === track.level && !isDoneToday(`listening:${t.id}`)
                )
                  .slice(0, 8)
                  .map((t) => (
                    <Chip key={t.id} label={t.title} icon="headset" onPress={() => switchTrack(t)} />
                  ))}
              </View>
            </>
          ) : (
            <Muted>Completaste tus {MAX_DAILY_LISTENING} audios diarios de hoy. ¡Vuelve mañana por más!</Muted>
          )}
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  progressWrap: { gap: 8 },
  waveBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 36,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderRadius: 16,
    paddingHorizontal: 14,
  },
  waveBar: {
    width: 5,
    height: 26,
    borderRadius: 999,
  },
  transcriptToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#E3DCF7',
  },
  link: { fontFamily: FONTS.extraBold, fontSize: 13, fontWeight: '800', color: '#6D4AFF' },
  transcript: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, gap: 7 },
  transcriptLine: { fontSize: 15, lineHeight: 22, color: COLORS.inkPrimary },
  speaker: { fontWeight: '900', color: COLORS.purple },
  accuracy: { fontSize: 18, fontWeight: '900', color: COLORS.inkPrimary },
  done: { fontSize: 17, fontWeight: '900', color: '#047857' },
});
