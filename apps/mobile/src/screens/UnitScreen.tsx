import { PersonaAvatar } from '../components/vocab/SceneArt';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { VocabIcon } from '../components/vocab/VocabIcon';
import { FlatIcon, resolveFlatIcon } from '../components/FlatIcons';
import {
  buildGrammarPractice,
  buildLessonPractice,
  buildUnitQuiz,
  buildVocabPractice,
  getUnit,
  isStepUnlocked,
  LISTENING_PROFILES,
  QUIZ_PASS,
  uiLanguageFor,
  unitActivityId,
  unitLockState,
  sceneForUnit,
  unitsForLevel,
  unitStars,
  UNIT_STEPS,
  type CoachFeedback,
  type PronunciationReport,
  type Unit,
  type UnitLesson,
  questionKey,
  type UnitQuestion,
  type UnitStep,
} from '@lingopulse/shared';
import { Text } from '../i18n';
import { useAppState } from '../context/AppStateContext';
import { useGame, type UnitQuizResult } from '../context/GameContext';
import { AiThinking } from '../components/AiThinking';
import { DailyDoneCard } from '../components/DailyDoneCard';
import { FeedbackView } from '../components/FeedbackView';
import { OptionButton } from '../components/MultipleChoice';
import { PronunciationReportView } from '../components/PronunciationReportView';
import { QuizRunner, type QuizItem } from '../components/QuizRunner';
import { AnimatedBar, PressableScale, Reveal, ScoreRing } from '../components/motion';
import { RecorderPanel, type RecorderOutput } from '../components/RecorderPanel';
import { Badge, Body, Button, Card, Eyebrow, Muted, ProgressBar, ScreenHeader, Title, ui } from '../components/ui';
import { getCoachFeedback } from '../services/coach';
import { applyReview } from '../services/transcribe';
import { playSfx } from '../services/sfx';
import { BakiBuddy } from '../components/BakiBuddy';
import { InteractiveSentence } from '../components/InteractiveSentence';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { SCENE_META, unitSceneTheme } from '../game/unitScenes';
import { speakSequence } from '../services/speech';
import { sayEnglish, stopAllAudio } from '../services/neuralTts';
import { FONTS, PASTEL, RADIUS, THEME, TYPE } from '../theme/colors';
import { ListeningScreen } from './ListeningScreen';
import { ReadingScreen } from './ReadingScreen';
import { SpeakingScreen } from './SpeakingScreen';
import { WritingScreen } from './WritingScreen';

const STEP_META: Record<UnitStep, { label: string; icon: string; color: string }> = {
  vocab: { label: 'Vocabulario', icon: 'book', color: '#1B6EF3' },
  grammar: { label: 'Gramática', icon: 'construct', color: '#6D4AFF' },
  functions: { label: 'Situaciones', icon: 'chatbubbles', color: '#0EA5A0' },
  reading: { label: 'Reading', icon: 'newspaper', color: '#18A86B' },
  listening: { label: 'Listening', icon: 'headset', color: '#6A4DFF' },
  speaking: { label: 'Speaking', icon: 'mic', color: '#FF375F' },
  writing: { label: 'Writing', icon: 'create', color: '#FF851B' },
  quiz: { label: 'Quiz final', icon: 'trophy', color: '#D99B26' },
};

const spanishSupport = (u: Unit) => uiLanguageFor(u.level) === 'es';

function nextStepOf(step: UnitStep): UnitStep | null {
  const i = UNIT_STEPS.indexOf(step);
  return i >= 0 && i < UNIT_STEPS.length - 1 ? UNIT_STEPS[i + 1]! : null;
}

function Speaker({ text }: { text: string }) {
  const { locale } = useAppState();
  return (
    <PressableScale onPress={() => sayEnglish(text, locale)} hapticKind="light" style={styles.speaker}>
      <FlatIcon name="volume" size={16} color={THEME.violet} />
    </PressableScale>
  );
}

/** Pregunta de opción múltiple o de construir la oración con bloques (en Quiz Final de isla). */
function Question({
  q,
  index,
  picked,
  onPick,
}: {
  q: UnitQuestion;
  index?: number;
  picked: number | undefined;
  onPick: (i: number) => void;
}) {
  const { locale } = useAppState();
  const isAudioBlocks = q.kind === 'audio-blocks' && Boolean(q.blocks?.length);
  const isBlocks = (q.kind === 'blocks' || isAudioBlocks) && Boolean(q.blocks?.length);
  const [placed, setPlaced] = useState<number[]>([]);
  const answered = picked !== undefined;

  if (isBlocks && q.blocks) {
    const right = picked === q.a;
    const check = () => {
      const built = placed.map((i) => q.opts[i] ?? '').join(' ').trim();
      const expected = q.blocks!.join(' ').trim();
      const ok = built.toLowerCase() === expected.toLowerCase();
      playSfx(ok ? 'correct' : 'wrong');
      onPick(ok ? q.a : -1);
    };
    return (
      <View style={{ gap: 10 }}>
        <Text style={styles.q}>
          {index !== undefined ? <Text style={{ color: THEME.ink3 }}>{index + 1}  </Text> : null}
          {q.q}
        </Text>
        {isAudioBlocks && q.speak ? (
          <View style={ui.row}>
            <Button label="Escuchar frase" icon="volume-high" small onPress={() => sayEnglish(q.speak!, locale)} />
            <Button label="Lento" icon="speedometer-outline" small variant="secondary" onPress={() => sayEnglish(q.speak!, locale, { slow: true })} />
          </View>
        ) : null}
        <View
          style={[
            styles.blockTray,
            answered && (right ? { borderColor: THEME.green, backgroundColor: '#EDFBF3' } : { borderColor: THEME.red, backgroundColor: '#FFF3F5' }),
          ]}
        >
          {placed.length === 0 ? (
            <Muted style={{ textAlign: 'center' }}>Toca los bloques en orden para armar la oración…</Muted>
          ) : (
            <View style={ui.rowWrap}>
              {placed.map((optIdx) => (
                <PressableScale
                  key={`qp-${optIdx}`}
                  disabled={answered}
                  hapticKind="light"
                  onPress={() => setPlaced((prev) => prev.filter((x) => x !== optIdx))}
                  style={[
                    styles.blockChipPlaced,
                    answered && { backgroundColor: right ? THEME.green : THEME.red },
                  ]}
                >
                  <Text style={styles.blockChipPlacedText}>{q.opts[optIdx]}</Text>
                </PressableScale>
              ))}
            </View>
          )}
        </View>
        <View style={ui.rowWrap}>
          {q.opts.map((tok, optIdx) => {
            const used = placed.includes(optIdx);
            return (
              <PressableScale
                key={`qb-${optIdx}`}
                disabled={used || answered}
                hapticKind="light"
                onPress={() => setPlaced((prev) => [...prev, optIdx])}
                style={[styles.blockChipBank, used && { backgroundColor: '#F0EEF6', borderColor: '#EAE7F2' }]}
              >
                <Text style={[styles.blockChipBankText, used && { opacity: 0 }]}>{tok}</Text>
              </PressableScale>
            );
          })}
        </View>
        {!answered ? (
          <View style={ui.row}>
            <Button label="Limpiar" small variant="secondary" disabled={placed.length === 0} onPress={() => setPlaced([])} />
            <View style={{ flex: 1 }}>
              <Button label="Comprobar" icon="checkmark-circle" disabled={placed.length < q.blocks.length} onPress={check} />
            </View>
          </View>
        ) : !right ? (
          <View style={styles.blockCorrectBox}>
            <Text style={{ fontSize: 12, fontWeight: '800', color: THEME.green }}>Orden correcto:</Text>
            <Text style={{ fontSize: 14.5, fontWeight: '700', color: THEME.ink }}>{q.blocks.join(' ')}</Text>
          </View>
        ) : null}
        {answered && q.why ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <FlatIcon name="bulb" size={15} color={THEME.goldBright} />
            <Muted style={{ flex: 1 }}>{q.why}</Muted>
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.q}>
        {index !== undefined ? <Text style={{ color: THEME.ink3 }}>{index + 1}  </Text> : null}
        {q.q}
      </Text>
      {q.opts.map((opt, i) => (
        <OptionButton
          key={`${opt}-${i}`}
          label={opt}
          disabled={answered}
          state={!answered ? 'idle' : i === q.a ? (i === picked ? 'right' : 'reveal') : i === picked ? 'wrong' : 'idle'}
          onPress={() => onPick(i)}
        />
      ))}
      {answered && q.why ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <FlatIcon name="bulb" size={15} color={THEME.goldBright} />
          <Muted style={{ flex: 1 }}>{q.why}</Muted>
        </View>
      ) : null}
    </View>
  );
}

/**
 * Preguntas que el estudiante ya vio en esta isla. Se toma una foto al empezar cada intento
 * (no se recalcula al anotar las nuevas, así las preguntas no cambian a mitad de la práctica)
 * y se anotan como vistas las que se le muestran.
 */
function useSeenQuestions(unitId: string, attempt: number) {
  const { progress, markQuestionsSeen } = useGame();
  const seen = useMemo(
    () => new Set(progress.seenQuestions?.[unitId] ?? []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [unitId, attempt]
  );
  const remember = useCallback((qs: UnitQuestion[]) => markQuestionsSeen(unitId, qs.map(questionKey)), [unitId, markQuestionsSeen]);
  return { seen, remember };
}

/* ------------------------------ 1. Vocabulario (1 tarjeta por pantalla -> Repaso) ------------------------------ */

function VocabStep({ unit, onDone, done }: { unit: Unit; onDone: () => void; done: boolean }) {
  const { locale } = useAppState();
  const showEs = spanishSupport(unit);
  const { height } = useWindowDimensions();
  const compact = height < 720;
  const [attempt, setAttempt] = useState(() => Math.floor(Date.now() / 60000) % 97);
  const seenQ = useSeenQuestions(unit.id, attempt);
  const check = useMemo(() => buildVocabPractice(unit, attempt, 6, seenQ.seen), [unit, attempt, seenQ.seen]);
  useEffect(() => seenQ.remember(check), [check]); // eslint-disable-line react-hooks/exhaustive-deps

  const [phase, setPhase] = useState<'cards' | 'quiz'>('cards');
  const [i, setI] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [quizDone, setQuizDone] = useState(done);

  useEffect(() => {
    stopAllAudio();
  }, [i, phase]);

  const total = unit.vocab.length;
  const v = unit.vocab[Math.min(i, total - 1)];

  if (phase === 'quiz') {
    return (
      <View style={styles.fullPane}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.centeredScroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.phaseTopRow}>
            <PressableScale onPress={() => setPhase('cards')} style={styles.backChip} hapticKind="select">
              <FlatIcon name="arrow-left" size={14} color={THEME.ink2} />
              <Text style={styles.backChipText}>Ver palabras</Text>
            </PressableScale>
            <Badge label="Desbloquea Gramática" color="#6D4AFF" bg={PASTEL.violet} icon="sparkle" />
          </View>
          <QuizRunner
            key={`${unit.id}-v-${attempt}`}
            title="Repaso de vocabulario"
            items={check}
            onComplete={() => setQuizDone(true)}
            onRetryFresh={() => {
              stopAllAudio();
              setAttempt((a) => a + 1);
            }}
          />
          {quizDone ? (
            <View style={{ alignItems: 'center' }}>
              <PressableScale
                onPress={() => {
                  stopAllAudio();
                  setAttempt((a) => a + 1);
                  setQuizDone(false);
                }}
                style={styles.backChip}
                hapticKind="select"
              >
                <FlatIcon name="sparkle" size={14} color="#6D4AFF" />
                <Text style={[styles.backChipText, { color: '#6D4AFF' }]}>Practicar con otras preguntas</Text>
              </PressableScale>
            </View>
          ) : null}
        </ScrollView>
        {quizDone || done ? (
          <View style={styles.stickyFooter}>
            <Button
              label={done ? 'Ir a Gramática' : 'Desbloquear Gramática →'}
              icon="arrow-forward"
              variant="success"
              onPress={onDone}
            />
          </View>
        ) : null}
      </View>
    );
  }

  if (!v) return null;

  return (
    <View style={styles.fullPane}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.centeredScroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.flashcard, compact && { padding: 14, gap: 10 }]}>
          <View style={ui.rowBetween}>
            <Badge label={`Palabra ${i + 1} de ${total}`} color="#1B6EF3" bg="#FFFFFF" icon="book" />
            <Text style={styles.meta}>{showEs ? 'Escucha y repite' : 'Listen & repeat'}</Text>
          </View>
          <ProgressBar value={(i + 1) / total} color="#1B6EF3" height={7} />

          <View style={[styles.wordCenter, compact && { paddingVertical: 4 }]}>
            <VocabIcon key={v.term} term={v.term} kind={v.pos} size={compact ? 92 : 124} idle />
            <Text style={[styles.termBig, compact && { fontSize: 27 }]}>{v.term}</Text>
            <View style={styles.posRow}>
              <View style={styles.posChip}>
                <Text style={styles.posChipText}>{v.pos}</Text>
              </View>
              {v.ipa ? <Text style={styles.ipaText}>{v.ipa}</Text> : null}
              <Speaker text={v.term} />
            </View>
          </View>

          <View style={styles.defCard}>
            <Text style={styles.defText}>{v.def}</Text>
            {showEs || revealed ? (
              <View style={styles.esPill}>
                <Text style={styles.esPillLabel}>Significado</Text>
                <Text style={styles.esPillValue}>{v.es}</Text>
              </View>
            ) : (
              <Pressable onPress={() => setRevealed(true)} style={styles.revealBtn}>
                <FlatIcon name="eye" size={14} color="#6D4AFF" />
                <Text style={styles.link}>Ver significado en español</Text>
              </Pressable>
            )}
          </View>

          <InteractiveSentence
            sentence={v.ex}
            targetTerm={v.term}
            meaningHint={showEs ? `${v.term} (${v.pos}) = ${v.es}` : `${v.term} (${v.pos}) — ${v.def}`}
            usageHint={showEs ? v.def : undefined}
            locale={locale}
          />
        </View>
      </ScrollView>

      <View style={styles.stickyFooter}>
        <View style={ui.row}>
          <Button
            label="Anterior"
            icon="chevron-back"
            small
            variant="secondary"
            disabled={i === 0}
            onPress={() => {
              setI((n) => Math.max(0, n - 1));
              setRevealed(false);
            }}
          />
          <View style={{ flex: 1 }}>
            <Button
              label={i === total - 1 ? 'Ir al repaso →' : 'Siguiente palabra'}
              icon={i === total - 1 ? 'flash' : 'chevron-forward'}
              onPress={() => {
                if (i === total - 1) {
                  setPhase('quiz');
                } else {
                  setI((n) => Math.min(total - 1, n + 1));
                  setRevealed(false);
                }
              }}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

/* ------------------------------- 2. Gramática (Regla en 1 pantalla -> Práctica) ------------------------------- */

function FormulaBlocks({ row }: { row: string }) {
  const parts = row.split(/(\s+\+\s+|\s+→\s+|\s+=\s+)/).filter(Boolean);
  const BLOCK_TONES = [PASTEL.violet, PASTEL.mint, PASTEL.peach, PASTEL.sky, PASTEL.butter];
  let chipIdx = 0;

  return (
    <View style={styles.formulaWrap}>
      {parts.map((part, i) => {
        const trimmed = part.trim();
        const isOp = trimmed === '+' || trimmed === '→' || trimmed === '=';
        if (isOp) {
          return (
            <View key={i} style={styles.formulaOp}>
              <Text style={styles.formulaOpText}>{trimmed}</Text>
            </View>
          );
        }
        const bg = BLOCK_TONES[chipIdx++ % BLOCK_TONES.length]!;
        return (
          <View key={i} style={[styles.formulaChip, { backgroundColor: bg }]}>
            <Text style={styles.formulaChipText}>{trimmed}</Text>
          </View>
        );
      })}
    </View>
  );
}

function GrammarStep({ unit, onDone, done }: { unit: Unit; onDone: () => void; done: boolean }) {
  const g = unit.grammar;
  const [attempt, setAttempt] = useState(() => Math.floor(Date.now() / 60000) % 97);
  const seenQ = useSeenQuestions(unit.id, attempt);
  const items = useMemo<QuizItem[]>(() => buildGrammarPractice(unit, attempt, 6, seenQ.seen), [unit, attempt, seenQ.seen]);
  useEffect(() => seenQ.remember(items as UnitQuestion[]), [items]); // eslint-disable-line react-hooks/exhaustive-deps

  const [phase, setPhase] = useState<'rule' | 'quiz'>('rule');
  const [finished, setFinished] = useState(done);

  useEffect(() => {
    stopAllAudio();
  }, [phase]);

  if (phase === 'quiz') {
    return (
      <View style={styles.fullPane}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.centeredScroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.phaseTopRow}>
            <PressableScale onPress={() => setPhase('rule')} style={styles.backChip} hapticKind="select">
              <FlatIcon name="arrow-left" size={14} color={THEME.ink2} />
              <Text style={styles.backChipText}>Ver regla</Text>
            </PressableScale>
            <Badge label="Desbloquea Situaciones" color="#0EA5A0" bg={PASTEL.mint} icon="sparkle" />
          </View>
          <QuizRunner
            key={`${unit.id}-g-${attempt}`}
            title="Practica la regla"
            icon="pencil"
            color="#6D4AFF"
            items={items}
            compactOptions
            onComplete={() => setFinished(true)}
            onRetryFresh={() => {
              stopAllAudio();
              setAttempt((a) => a + 1);
            }}
          />
          {finished ? (
            <View style={{ alignItems: 'center' }}>
              <PressableScale
                onPress={() => {
                  stopAllAudio();
                  setAttempt((a) => a + 1);
                  setFinished(false);
                }}
                style={styles.backChip}
                hapticKind="select"
              >
                <FlatIcon name="sparkle" size={14} color="#6D4AFF" />
                <Text style={[styles.backChipText, { color: '#6D4AFF' }]}>Practicar con otras preguntas</Text>
              </PressableScale>
            </View>
          ) : null}
        </ScrollView>
        {finished || done ? (
          <View style={styles.stickyFooter}>
            <Button
              label={done ? 'Ir a Situaciones' : 'Desbloquear Situaciones →'}
              icon="arrow-forward"
              variant="success"
              onPress={onDone}
            />
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.fullPane}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.centeredScroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.grammarHero}>
          <Text style={styles.grammarTitle}>{g.title}</Text>
          <Text style={styles.grammarExplain}>{g.explain[0]}</Text>

          <View style={styles.formulaCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <FlatIcon name="sparkle" size={14} color="#6D4AFF" />
              <Text style={styles.formulaTitle}>Cómo se arma</Text>
            </View>
            <View style={{ gap: 6 }}>
              {g.form.slice(0, 3).map((row) => (
                <FormulaBlocks key={row} row={row} />
              ))}
            </View>
          </View>

          <View style={{ gap: 6 }}>
            <Text style={styles.formulaTitle}>Escúchalo en acción</Text>
            {g.examples.slice(0, 2).map((ex) => (
              <View key={ex} style={styles.grammarExampleRow}>
                <View style={styles.grammarAccentBar} />
                <Text style={styles.exampleText}>{ex}</Text>
                <Speaker text={ex} />
              </View>
            ))}
          </View>

          {g.watchOut ? (
            <View style={styles.watchOut}>
              <View style={styles.watchOutIcon}>
                <FlatIcon name="alert" size={15} color={THEME.red} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.watchOutTitle}>Ojo con esto</Text>
                <Text style={styles.watchOutText}>{g.watchOut}</Text>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={styles.stickyFooter}>
        <Button label="Practicar la regla →" icon="flash" onPress={() => setPhase('quiz')} />
      </View>
    </View>
  );
}

/* ----------------------- 3. Situaciones (3 sub-pantallas por situación, sin scroll largo) ----------------------- */

type SituationSub = 'phrases' | 'dialogue' | 'quiz';

const MAX_SITUATION_SPEAK_TRIES = 2;

function FunctionsStep({ unit, onDone, done }: { unit: Unit; onDone: () => void; done: boolean }) {
  const { locale } = useAppState();
  const showEs = uiLanguageFor(unit.level) === 'es';
  const profile = LISTENING_PROFILES[unit.level];
  const lessons = unit.lessons ?? [];
  const [idx, setIdx] = useState(0);
  const [sub, setSub] = useState<SituationSub>('phrases');
  const [answered, setAnswered] = useState<Record<number, boolean>>({});
  const [playing, setPlaying] = useState(false);
  const [showScript, setShowScript] = useState(profile.transcript === 'always');
  const [said, setSaid] = useState<RecorderOutput | null>(null);
  const [sayPron, setSayPron] = useState<PronunciationReport | null>(null);
  const [sayReviewing, setSayReviewing] = useState(false);
  const [sayLoading, setSayLoading] = useState(false);
  const [sayFeedback, setSayFeedback] = useState<CoachFeedback | null>(null);
  const [sayError, setSayError] = useState<string | null>(null);
  const [sayTries, setSayTries] = useState(0);
  const [sayBest, setSayBest] = useState<number | null>(null);
  const [sayRecKey, setSayRecKey] = useState(0);
  const sayAttemptRef = useRef(0);

  const [attempt] = useState(() => Math.floor(Date.now() / 60000) % 97);
  const lesson: UnitLesson | undefined = lessons[idx];
  const lessonQuiz = useMemo(() => buildLessonPractice(unit, idx, attempt), [unit, idx, attempt]);
  const speakers = useMemo(() => (lesson ? [...new Set(lesson.dialogue.map(([who]) => who))] : []), [lesson]);
  const allAnswered = lessons.every((_, k) => answered[k]);

  useEffect(() => {
    stopAllAudio();
    setPlaying(false);
  }, [sub, idx]);

  if (!lesson) return null;

  const resetSayState = () => {
    sayAttemptRef.current += 1;
    setSaid(null);
    setSayPron(null);
    setSayReviewing(false);
    setSayLoading(false);
    setSayFeedback(null);
    setSayError(null);
    setSayRecKey((k) => k + 1);
  };

  const switchLesson = (nextIdx: number) => {
    stopAllAudio();
    setPlaying(false);
    setIdx(nextIdx);
    setSub('phrases');
    setShowScript(profile.transcript === 'always');
    setSayTries(0);
    setSayBest(null);
    resetSayState();
  };

  const handleSituationSpeak = async (out: RecorderOutput) => {
    const attemptId = ++sayAttemptRef.current;
    setSaid(out);
    setSayError(null);
    setSayFeedback(null);
    setSayPron(out.pronunciation);

    const text = out.transcript.trim();
    if (!text && !out.pronunciation) {
      setSayError('No pudimos escuchar tu voz con claridad. Acércate al micrófono e intenta de nuevo.');
      playSfx('wrong');
      return;
    }

    if (out.review) {
      setSayReviewing(true);
      out.review.then((review) => {
        if (attemptId !== sayAttemptRef.current) return;
        setSayReviewing(false);
        if (review) setSayPron((prev) => applyReview(prev, review));
      });
    }

    setSayLoading(true);
    try {
      const fb = await getCoachFeedback({
        skill: 'speaking',
        level: unit.level,
        promptEn: lesson.task,
        text,
        targetWords: lesson.phrases.map((p) => p.en),
        minWords: 4,
        audio: out.typed ? undefined : out.metrics,
        pronunciation: out.typed ? null : out.pronunciation,
      });
      if (attemptId !== sayAttemptRef.current) return;
      setSayFeedback(fb);
      setSayTries((n) => n + 1);
      setSayBest((prev) => (prev === null ? fb.overallScore : Math.max(prev, fb.overallScore)));
      playSfx(fb.overallScore >= 65 ? 'correct' : 'wrong');
    } catch {
      if (attemptId !== sayAttemptRef.current) return;
      setSayError('No pudimos calificar tu respuesta en este momento. Intenta otra vez.');
      playSfx('wrong');
    } finally {
      if (attemptId === sayAttemptRef.current) setSayLoading(false);
    }
  };

  const play = () => {
    if (playing) {
      stopAllAudio();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    speakSequence(
      lesson.dialogue.map(([who, text]) => ({ text, voice: speakers.indexOf(who) === 1 ? 1 : 0 })),
      locale,
      {
        rate: profile.rate,
        gapMs: profile.gapMs,
        mixAccents: profile.mixAccents,
        onDone: () => {
          setPlaying(false);
          setShowScript(true);
        },
      }
    );
  };

  const isLastLesson = idx + 1 >= lessons.length;

  return (
    <View style={styles.fullPane}>
      {/* Selector compacto de situación + sub-etapa */}
      <View style={styles.subHeaderRow}>
        {lessons.map((l, k) => {
          const isCurrent = k === idx;
          const isDone = Boolean(answered[k]);
          return (
            <PressableScale
              key={l.title}
              hapticKind="select"
              onPress={() => switchLesson(k)}
              style={[styles.sitPill, isCurrent && styles.sitPillActive]}
            >
              <View style={[styles.sitDot, { backgroundColor: isDone ? THEME.green : isCurrent ? '#0EA5A0' : THEME.ink3 }]}>
                {isDone ? <FlatIcon name="check" size={10} color="#FFFFFF" /> : <Text style={styles.sitDotNum}>{k + 1}</Text>}
              </View>
              <Text style={[styles.sitPillText, isCurrent && { color: THEME.ink }]} numberOfLines={1}>
                {showEs ? l.titleEs : l.title}
              </Text>
            </PressableScale>
          );
        })}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.centeredScroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {sub === 'phrases' ? (
          <View style={styles.sitCard}>
            <View style={{ gap: 4 }}>
              <Badge label={`Situación ${idx + 1} de ${lessons.length}`} color="#0EA5A0" bg={PASTEL.mint} icon="chatbubbles" />
              <Text style={styles.grammarTitle}>{lesson.title}</Text>
              <Text style={styles.grammarExplain}>{lesson.situation}</Text>
            </View>
            <View style={{ gap: 6 }}>
              <Text style={[styles.formulaTitle, { color: '#0EA5A0' }]}>Expresiones clave</Text>
              {lesson.phrases.map((ph) => (
                <View key={ph.en} style={styles.phraseRow}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.phraseEn}>{ph.en}</Text>
                    {showEs ? <Text style={styles.phraseEs}>{ph.es}</Text> : null}
                  </View>
                  <Speaker text={ph.en} />
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {sub === 'dialogue' ? (
          <View style={styles.sitCard}>
            <View style={ui.rowBetween}>
              <Eyebrow icon="people">Diálogo modelo</Eyebrow>
              <Button label={playing ? 'Detener' : 'Escuchar'} icon={playing ? 'stop' : 'play'} small variant="blue" onPress={play} />
            </View>
            {showScript ? (
              <View style={{ gap: 8 }}>
                {lesson.dialogue.map(([who, text], k) => (
                  <View key={k} style={[styles.bubble, speakers.indexOf(who) === 1 && styles.bubbleRight]}>
                    <Text style={styles.bubbleWho}>{who}</Text>
                    <Text style={styles.bubbleText}>{text}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Muted>Escucha primero el diálogo; el texto aparecerá al terminar.</Muted>
            )}
            <View style={styles.sayBox}>
              <View style={ui.rowBetween}>
                <Text style={styles.sayLabel}>Ahora dilo tú</Text>
                <Badge
                  label={
                    sayBest !== null
                      ? `Mejor: ${sayBest}% · ${sayTries}/${MAX_SITUATION_SPEAK_TRIES}`
                      : `${sayTries}/${MAX_SITUATION_SPEAK_TRIES} intentos`
                  }
                  color={sayBest !== null ? THEME.green : '#0EA5A0'}
                  bg="#FFFFFF"
                />
              </View>
              <Text style={styles.sayTask}>{lesson.task}</Text>
              <View style={ui.rowWrap}>
                {lesson.phrases.slice(0, 4).map((ph) => {
                  const used = Boolean(sayFeedback?.targetWordsUsed.includes(ph.en));
                  return (
                    <Badge
                      key={ph.en}
                      label={ph.en}
                      icon={used ? 'check' : undefined}
                      color={used ? THEME.green : '#0EA5A0'}
                      bg={used ? '#EAF8EF' : '#FFFFFF'}
                    />
                  );
                })}
              </View>

              {!sayFeedback && sayTries < MAX_SITUATION_SPEAK_TRIES ? (
                <RecorderPanel
                  key={`sit-rec-${idx}-${sayRecKey}`}
                  locale={locale}
                  maxSeconds={25}
                  hint="Grábate usando una expresión clave"
                  onResult={(out) => void handleSituationSpeak(out)}
                />
              ) : null}

              {sayLoading ? <AiThinking label="Calificando tu voz y buscando errores" /> : null}
              {sayError ? (
                <Text style={[TYPE.footnote, { color: THEME.red, fontWeight: '700' }]}>{sayError}</Text>
              ) : null}

              {said?.transcript ? (
                <View style={{ gap: 4 }}>
                  <Text style={[TYPE.caption, { color: THEME.ink3 }]}>Lo que escuchamos:</Text>
                  <Text style={styles.exampleText}>“{said.transcript}”</Text>
                </View>
              ) : null}

              {sayPron ? (
                <PronunciationReportView report={sayPron} locale={locale} reviewing={sayReviewing} />
              ) : null}

              {sayFeedback ? (
                <View style={{ gap: 10 }}>
                  <View style={[ui.row, { gap: 12 }]}>
                    <ScoreRing score={sayFeedback.overallScore} size={58} stroke={6} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[TYPE.headline, { color: sayFeedback.overallScore >= 65 ? THEME.green : THEME.ink }]}>
                        {sayFeedback.overallScore >= 80
                          ? '¡Excelente respuesta hablada!'
                          : sayFeedback.overallScore >= 65
                            ? '¡Bien dicho! Revisa los ajustes abajo'
                            : 'Buen intento · Revisa tus errores abajo'}
                      </Text>
                      <Text style={TYPE.footnote}>{sayFeedback.summaryEs}</Text>
                    </View>
                  </View>
                  <FeedbackView feedback={sayFeedback} onSpeak={(t) => sayEnglish(t, locale)} />
                  {sayTries < MAX_SITUATION_SPEAK_TRIES ? (
                    <Button
                      label={`Intentar mejorar (${MAX_SITUATION_SPEAK_TRIES - sayTries} rest.)`}
                      icon="refresh"
                      small
                      variant="secondary"
                      onPress={resetSayState}
                    />
                  ) : null}
                </View>
              ) : null}
            </View>
          </View>
        ) : null}

        {sub === 'quiz' ? (
          <QuizRunner
            key={`${unit.id}-${idx}-${attempt}`}
            title="¿Qué dirías?"
            icon="checkmark-circle"
            color="#0EA5A0"
            items={lessonQuiz}
            onComplete={() => setAnswered((a) => ({ ...a, [idx]: true }))}
          />
        ) : null}
      </ScrollView>

      {sub !== 'quiz' || answered[idx] || done ? (
      <View style={styles.stickyFooter}>
        {sub === 'phrases' ? (
          <Button label="Escuchar diálogo →" icon="arrow-forward" onPress={() => setSub('dialogue')} />
        ) : sub === 'dialogue' ? (
          <View style={ui.row}>
            <Button label="Frases" icon="chevron-back" small variant="secondary" onPress={() => setSub('phrases')} />
            <View style={{ flex: 1 }}>
              <Button label="Responder reto →" icon="flash" onPress={() => setSub('quiz')} />
            </View>
          </View>
        ) : (
          <View style={ui.row}>
            <Button label="Diálogo" icon="chevron-back" small variant="secondary" onPress={() => setSub('dialogue')} />
            <View style={{ flex: 1 }}>
              {!isLastLesson ? (
                <Button
                  label="Siguiente situación →"
                  icon="arrow-forward"
                  disabled={!answered[idx] && !done}
                  onPress={() => switchLesson(idx + 1)}
                />
              ) : (
                <Button
                  label={done ? 'Ir a Reading' : 'Desbloquear Reading →'}
                  icon="arrow-forward"
                  disabled={!allAnswered && !done}
                  onPress={onDone}
                />
              )}
            </View>
          </View>
        )}
      </View>
      ) : null}
    </View>
  );
}

/* --------------------- 4-7. Reading / Listening / Speaking / Writing --------------------- */

function SkillStep({
  unit,
  step,
  done,
  onNext,
}: {
  unit: Unit;
  step: 'reading' | 'listening' | 'speaking' | 'writing';
  done: boolean;
  onNext: () => void;
}) {
  const id = unitActivityId(unit.id, step);
  const meta = STEP_META[step];
  return (
    <View style={styles.fullPane}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: 12, paddingBottom: 16 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.skillPillBar}>
          <Badge label={meta.label} icon={meta.icon} color={meta.color} bg="#FFFFFF" />
          {done ? <Badge label="Completado" icon="checkmark-circle" color={THEME.green} bg="#EDFAF3" /> : null}
        </View>
        {step === 'reading' ? <ReadingScreen passageId={id} embedded /> : null}
        {step === 'listening' ? <ListeningScreen trackId={id} embedded /> : null}
        {step === 'speaking' ? <IslandSceneCard unitId={unit.id} /> : null}
        {step === 'speaking' ? <SpeakingScreen topicId={id} embedded /> : null}
        {step === 'writing' ? <WritingScreen promptId={id} embedded /> : null}
      </ScrollView>
      {done ? (
        <View style={styles.stickyFooter}>
          <Reveal index={0}>
            <Button
              label={`Continuar → ${STEP_META[nextStepOf(step) ?? 'quiz'].label}`}
              icon="arrow-forward"
              variant="success"
              onPress={onNext}
            />
          </Reveal>
        </View>
      ) : null}
    </View>
  );
}

/** Escena de roleplay de esta isla: conversación guionada con un personaje (sin IA). */
function IslandSceneCard({ unitId }: { unitId: string }) {
  const { progress, openScreen } = useGame();
  const scene = sceneForUnit(unitId);
  if (!scene) return null;
  const stars = progress.scenePassport?.[scene.id]?.stars ?? 0;
  return (
    <PressableScale
      onPress={() => openScreen({ name: 'roleplay', sceneId: scene.id })}
      hapticKind="medium"
      scaleTo={0.98}
      style={styles.sceneCard}
    >
      <PersonaAvatar scene={scene} size={60} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.sceneKicker}>ESCENA DE LA ISLA · ROLEPLAY</Text>
        <Text style={styles.sceneTitle} numberOfLines={2}>
          {scene.titleEs}
        </Text>
        <View style={{ flexDirection: 'row', gap: 2, alignItems: 'center' }}>
          {[0, 1, 2].map((k) => (
            <FlatIcon key={k} name="star" size={13} color={k < stars ? THEME.goldBright : 'rgba(255,255,255,0.45)'} />
          ))}
          <Text style={styles.sceneMeta}> {stars > 0 ? 'Mejora tu sello' : `Habla con ${scene.persona.name}`}</Text>
        </View>
      </View>
      <View style={styles.sceneGo}>
        <FlatIcon name="play" size={15} color="#5E35E8" />
      </View>
    </PressableScale>
  );
}

/* -------------------------------- 8. Quiz final (Modo Enfoque limpio Duolingo × Kahoot) -------------------------------- */

function QuizStep({ unit }: { unit: Unit }) {
  const { finishUnitQuiz, goBack } = useGame();
  const [attempt, setAttempt] = useState(() => Math.floor(Date.now() / 60000) % 97);
  const seenQ = useSeenQuestions(unit.id, attempt);
  const quiz = useMemo(() => buildUnitQuiz(unit, attempt, 10, seenQ.seen), [unit, attempt, seenQ.seen]);
  useEffect(() => seenQ.remember(quiz), [quiz]); // eslint-disable-line react-hooks/exhaustive-deps
  const [result, setResult] = useState<(UnitQuizResult & { score: number }) | null>(null);

  if (result) {
    const nextUnit = unitsForLevel(unit.level).find((u) => u.n === unit.n + 1);
    return (
      <View style={styles.fullPane}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.centeredScroll} showsVerticalScrollIndicator={false}>
          <Card tone={result.passed ? 'gold' : 'coral'} style={{ gap: 12, alignItems: 'center', overflow: 'visible' }}>
            <ConfettiBurst trigger={result.passed ? 1 : 0} count={24} />
            <View style={{ width: 64, height: 64, borderRadius: 24, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
              <FlatIcon name={result.passed ? 'island' : 'compass'} size={34} color={result.passed ? THEME.green : THEME.red} />
            </View>
            <Title>{result.passed ? (result.conquered ? '¡Isla conquistada!' : '¡Quiz aprobado!') : 'Casi lo logras'}</Title>
            <Text style={styles.bigScore}>{result.score}%</Text>
            <View style={ui.row}>
              {[1, 2, 3].map((s) => (
                <FlatIcon key={s} name="star" size={32} color={s <= result.stars ? THEME.goldBright : THEME.border} />
              ))}
            </View>
            {result.bonusCoins ? <Badge label={`+${result.bonusCoins} monedas de bonificación`} icon="cash" color={THEME.gold} bg="#FFFFFF" /> : null}
            <Muted style={{ textAlign: 'center' }}>
              {result.passed
                ? result.stars < 3
                  ? 'Saca 90% o más y completa Speaking y Writing para ganar las 3 estrellas.'
                  : '¡Perfecto! Tienes las 3 estrellas de esta isla.'
                : `Necesitas ${QUIZ_PASS}% para conquistar la isla. Repasa y vuelve a intentarlo.`}
            </Muted>
            {result.passed && nextUnit ? (
              <View style={styles.tomorrow}>
                <FlatIcon name="moon" size={18} color={THEME.violet} />
                <Text style={[TYPE.callout, { flex: 1 }]}>
                  Mañana se abre la isla {nextUnit.n}: “{nextUnit.title}”.
                </Text>
              </View>
            ) : null}
          </Card>
        </ScrollView>
        <View style={styles.stickyFooter}>
          <View style={ui.row}>
            <Button
              label="Reintentar"
              icon="refresh"
              small
              variant="secondary"
              onPress={() => {
                setAttempt((a) => a + 1);
                setResult(null);
              }}
            />
            <View style={{ flex: 1 }}>
              <Button label="Volver al mapa" icon="map" onPress={goBack} />
            </View>
          </View>
        </View>
      </View>
    );
  }

  if (!quiz.length) return <Muted>Este quiz aún no tiene preguntas.</Muted>;

  return (
    <View style={styles.fullPane}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.centeredScroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <QuizRunner
          key={`unit-final-${unit.id}-${attempt}`}
          title={`Quiz final · ${unit.title}`}
          icon="trophy"
          color="#D99B26"
          items={quiz}
          minPassRatio={QUIZ_PASS / 100}
          onComplete={(correctCount, totalCount) => {
            const score = Math.round((correctCount / Math.max(1, totalCount)) * 100);
            const r = finishUnitQuiz(unit.id, `Isla: ${unit.title}`, score);
            setResult({ ...r, score });
          }}
          onRetryFresh={() => {
            stopAllAudio();
            setAttempt((a) => a + 1);
          }}
        />
      </ScrollView>
    </View>
  );
}

/* ------------------------------ Pantalla principal de Isla a pantalla completa ------------------------------ */

export function UnitScreen({ unitId }: { unitId: string }) {
  const { progress, todayKey, goBack, markUnitStep, pet, petStage, petThePet } = useGame();
  const unit = getUnit(unitId);
  const up = progress.units?.[unitId];
  const done = up?.done ?? [];
  const firstPending = UNIT_STEPS.find((s) => !done.includes(s) && isStepUnlocked(s, up)) ?? 'quiz';
  const [step, setStep] = useState<UnitStep>(firstPending);
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    stopAllAudio();
  }, [step]);

  useEffect(() => () => stopAllAudio(), []);

  if (!unit) {
    return (
      <View style={styles.viewport}>
        <ScreenHeader title="Isla no encontrada" onBack={goBack} icon="map" gradient="lesson" />
      </View>
    );
  }

  const lockState = unitLockState(unitsForLevel(unit.level), unit.id, progress.units ?? {}, todayKey);
  if (lockState !== 'open') {
    return (
      <View style={[styles.viewport, { padding: 18, gap: 14 }]}>
        <ScreenHeader title={`Isla ${unit.n} · ${unit.title}`} subtitle={`Nivel ${unit.level}`} onBack={goBack} icon="lock" gradient="lesson" />
        <DailyDoneCard
          title={lockState === 'tomorrow' ? '¡Isla del día completada!' : 'Isla bloqueada todavía'}
          subtitle={
            lockState === 'tomorrow'
              ? `Ya conquistaste una isla hoy. “${unit.title}” se desbloquea mañana para consolidar lo que aprendiste.`
              : `Completa y aprueba la Isla ${Math.max(1, unit.n - 1)} primero para desbloquear esta parada.`
          }
          badge={lockState === 'tomorrow' ? '1/1 isla hoy' : `Isla ${unit.n}`}
          onBack={goBack}
          backLabel="Volver al mapa de islas"
        />
      </View>
    );
  }

  const sceneTheme = unitSceneTheme(unit.id);
  const sceneMeta = SCENE_META[sceneTheme];
  const stars = unitStars(up);
  const complete = (s: UnitStep, nextStep: UnitStep) => {
    markUnitStep(unit.id, s);
    playSfx('correct');
    setStep(nextStep);
  };

  const stepIdx = Math.max(0, UNIT_STEPS.indexOf(step));
  const stepProgress = (stepIdx + (done.includes(step) ? 1 : 0.35)) / UNIT_STEPS.length;

  return (
    <View style={styles.viewport}>
      {/* Cabecera compacta fija (Salir + Progreso + Info de la isla) */}
      <View style={styles.topHeader}>
        <PressableScale onPress={goBack} accessibilityLabel="Salir de la isla" style={styles.circleBtn}>
          <FlatIcon name="close" size={18} color={THEME.ink} />
        </PressableScale>
        <View style={{ flex: 1, gap: 3 }}>
          <View style={ui.rowBetween}>
            <Text style={styles.unitShortTitle} numberOfLines={1}>
              Isla {unit.n} · {unit.title}
            </Text>
            <Text style={styles.stepCounter}>
              {stepIdx + 1}/{UNIT_STEPS.length}
            </Text>
          </View>
          <AnimatedBar value={stepProgress} colors={[STEP_META[step].color, STEP_META[step].color]} height={9} track="#E7E5EE" />
        </View>
        <PressableScale onPress={() => setShowInfo(true)} accessibilityLabel="Metas de la isla" style={styles.circleBtn}>
          <FlatIcon name="bulb" size={17} color="#6D4AFF" />
        </PressableScale>
      </View>

      {/* Carril compacto de etapas secuenciales (muestra candado hasta completar la anterior) */}
      <View style={styles.railWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
          {UNIT_STEPS.map((s) => {
            const unlocked = isStepUnlocked(s, up);
            const isDone = done.includes(s);
            const active = s === step;
            return (
              <PressableScale
                key={s}
                disabled={!unlocked}
                onPress={() => setStep(s)}
                hapticKind="select"
                style={[
                  styles.railItem,
                  active && { borderColor: STEP_META[s].color, backgroundColor: '#FFFFFF' },
                  !unlocked && { opacity: 0.45 },
                ]}
              >
                <View style={[styles.railIcon, { backgroundColor: isDone ? THEME.green : unlocked ? STEP_META[s].color : THEME.ink3 }]}>
                  <FlatIcon name={isDone ? 'check' : unlocked ? resolveFlatIcon(STEP_META[s].icon) : 'lock'} size={12} color="#FFFFFF" />
                </View>
                <Text style={[styles.railLabel, active && { color: THEME.ink }]} numberOfLines={1}>
                  {STEP_META[s].label}
                </Text>
              </PressableScale>
            );
          })}
        </ScrollView>
      </View>

      {/* Actividad activa ocupando toda la pantalla */}
      <View style={{ flex: 1 }}>
        {step === 'vocab' ? <VocabStep key="vocab" unit={unit} done={done.includes('vocab')} onDone={() => complete('vocab', 'grammar')} /> : null}
        {step === 'grammar' ? <GrammarStep key="grammar" unit={unit} done={done.includes('grammar')} onDone={() => complete('grammar', 'functions')} /> : null}
        {step === 'functions' ? <FunctionsStep key="functions" unit={unit} done={done.includes('functions')} onDone={() => complete('functions', 'reading')} /> : null}
        {step === 'reading' || step === 'listening' || step === 'speaking' || step === 'writing' ? (
          <SkillStep key={step} unit={unit} step={step} done={done.includes(step)} onNext={() => setStep(nextStepOf(step) ?? 'quiz')} />
        ) : null}
        {step === 'quiz' ? <QuizStep key="quiz" unit={unit} /> : null}
      </View>

      {/* Modal liviano con el resumen y metas de la isla (no estorba ni genera scroll en la lección) */}
      <Modal transparent visible={showInfo} animationType="fade" onRequestClose={() => setShowInfo(false)}>
        <Pressable style={styles.infoBackdrop} onPress={() => setShowInfo(false)}>
          <Pressable style={styles.infoCard} onPress={() => undefined}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <BakiBuddy
                config={pet}
                mood={sceneMeta.action === 'eat' ? 'eating' : sceneMeta.action === 'hug' ? 'love' : 'happy'}
                stage={petStage.stage}
                state="idle"
                size={68}
                showVoiceDots={false}
                onTap={petThePet}
              />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={TYPE.title2}>{unit.title}</Text>
                <Text style={TYPE.footnote}>
                  {spanishSupport(unit) ? `Isla ${unit.n} · ${unit.level} · ${unit.titleEs}` : `Island ${unit.n} · ${unit.level}`}
                </Text>
                <View style={[ui.row, { marginTop: 2 }]}>
                  {[1, 2, 3].map((s) => (
                    <FlatIcon key={s} name="star" size={16} color={s <= stars ? THEME.goldBright : THEME.border} />
                  ))}
                </View>
              </View>
            </View>
            <View style={{ gap: 8 }}>
              <Eyebrow icon="flag">En esta isla aprenderás a…</Eyebrow>
              {unit.goals.map((g) => (
                <View key={g} style={styles.goalRow}>
                  <FlatIcon name="check-circle" size={15} color={THEME.green} />
                  <Text style={[TYPE.callout, { flex: 1 }]}>{g}</Text>
                </View>
              ))}
            </View>
            {unit.warmUp ? (
              <View style={styles.warmUp}>
                <Text style={styles.warmUpLabel}>Para entrar en calor</Text>
                <Body>{unit.warmUp}</Body>
              </View>
            ) : null}
            <Button label="Seguir con mi lección" onPress={() => setShowInfo(false)} />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  sceneCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, padding: 14, backgroundColor: '#6D4AFF' },
  sceneKicker: { color: '#FFFFFF', opacity: 0.85, fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
  sceneTitle: { color: '#FFFFFF', fontSize: 16.5, fontWeight: '900' },
  sceneMeta: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700', opacity: 0.9 },
  sceneGo: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFCA3A', alignItems: 'center', justifyContent: 'center' },
  viewport: {
    flex: 1,
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 10,
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E5E2EE',
    borderBottomWidth: 3,
    borderBottomColor: '#D5D1E3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitShortTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 13.5,
    fontWeight: '800',
    color: THEME.ink,
    flex: 1,
  },
  stepCounter: {
    fontFamily: FONTS.extraBold,
    fontSize: 12.5,
    fontWeight: '800',
    color: THEME.ink3,
  },
  railWrap: {
    paddingBottom: 8,
  },
  fullPane: {
    flex: 1,
  },
  centeredScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  stickyFooter: {
    paddingTop: 12,
    paddingBottom: 16,
    borderTopWidth: 1.5,
    borderTopColor: '#ECEAF3',
    backgroundColor: '#FFFFFF',
  },
  phaseTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  backChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.hairline,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  backChipText: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.ink2,
  },
  subHeaderRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 8,
  },
  sitPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: THEME.fill,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  sitPillActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#0EA5A0',
  },
  sitDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sitDotNum: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  sitPillText: {
    flex: 1,
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '700',
    color: THEME.ink2,
  },
  sitCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: THEME.hairline,
  },
  sayBox: {
    backgroundColor: PASTEL.peach,
    borderRadius: 18,
    padding: 12,
    gap: 6,
  },
  sayLabel: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
    color: THEME.red,
  },
  sayTask: {
    fontFamily: FONTS.semi,
    fontSize: 13.5,
    color: THEME.ink,
    lineHeight: 19,
  },
  skillPillBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  flashcard: {
    backgroundColor: PASTEL.sky,
    borderRadius: 28,
    padding: 18,
    gap: 14,
  },
  wordCenter: {
    alignItems: 'center',
    paddingVertical: 10,
    gap: 8,
  },
  posRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  posChip: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  posChipText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: '#1B6EF3',
  },
  ipaText: {
    fontFamily: FONTS.semi,
    fontSize: 13.5,
    color: THEME.ink2,
  },
  defCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 14,
    gap: 10,
  },
  defText: {
    fontFamily: FONTS.semi,
    fontSize: 15.5,
    lineHeight: 22,
    color: THEME.ink,
  },
  esPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: PASTEL.violet,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  esPillLabel: {
    fontFamily: FONTS.extraBold,
    fontSize: 11.5,
    color: '#6D4AFF',
  },
  esPillValue: {
    flex: 1,
    fontFamily: FONTS.extraBold,
    fontSize: 15,
    color: THEME.ink,
  },
  revealBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  exampleBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
  },
  exampleLabel: {
    fontFamily: FONTS.extraBold,
    fontSize: 11,
    color: THEME.ink3,
  },
  grammarHero: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: THEME.hairline,
  },
  grammarTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 21,
    fontWeight: '700',
    color: THEME.ink,
  },
  grammarExplain: {
    fontFamily: FONTS.semi,
    fontSize: 14.5,
    lineHeight: 21,
    color: THEME.ink2,
  },
  formulaCard: {
    backgroundColor: THEME.bg,
    borderRadius: 20,
    padding: 12,
    gap: 8,
  },
  formulaTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 12.5,
    color: '#6D4AFF',
  },
  formulaWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  formulaChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  formulaChipText: {
    fontFamily: FONTS.extraBold,
    fontSize: 13,
    color: THEME.ink,
  },
  formulaOp: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  formulaOpText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12.5,
    color: '#6D4AFF',
  },
  grammarExampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: THEME.bg,
    borderRadius: 16,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  grammarAccentBar: {
    width: 4,
    height: 22,
    borderRadius: 2,
    backgroundColor: '#6D4AFF',
  },
  watchOut: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    backgroundColor: PASTEL.peach,
    borderRadius: 16,
    padding: 12,
  },
  watchOutIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  watchOutTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
    color: THEME.red,
  },
  watchOutText: {
    fontFamily: FONTS.semi,
    fontSize: 13.5,
    lineHeight: 19,
    color: THEME.ink,
  },
  speaker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: PASTEL.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  q: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    fontWeight: '700',
    color: THEME.ink,
    lineHeight: 22,
  },
  termBig: {
    fontFamily: FONTS.displayBold,
    fontSize: 32,
    fontWeight: '700',
    color: THEME.ink,
    textAlign: 'center',
  },
  meta: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '700',
    color: THEME.ink3,
  },
  link: {
    fontFamily: FONTS.extraBold,
    fontSize: 13.5,
    fontWeight: '800',
    color: '#6D4AFF',
  },
  exampleText: {
    flex: 1,
    fontSize: 14.5,
    fontStyle: 'italic',
    color: THEME.ink,
    lineHeight: 20,
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  warmUp: {
    backgroundColor: '#FFF8EC',
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  warmUpLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: THEME.orange,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  rail: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 2,
  },
  railItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: THEME.fill,
  },
  railIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: THEME.ink2,
    maxWidth: 130,
  },
  bigScore: {
    fontSize: 48,
    fontWeight: '900',
    color: THEME.ink,
    letterSpacing: -1,
  },
  phraseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: THEME.hairline,
  },
  phraseEn: {
    fontSize: 15.5,
    fontWeight: '800',
    color: THEME.ink,
  },
  phraseEs: {
    fontSize: 13.5,
    color: THEME.ink2,
  },
  bubble: {
    alignSelf: 'flex-start',
    maxWidth: '88%',
    backgroundColor: THEME.fill,
    borderRadius: 16,
    borderTopLeftRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 2,
  },
  bubbleRight: {
    alignSelf: 'flex-end',
    backgroundColor: '#E6F7F6',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 4,
  },
  bubbleWho: {
    fontSize: 11,
    fontWeight: '900',
    color: '#0B7470',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  bubbleText: {
    fontSize: 14.5,
    lineHeight: 20,
    color: THEME.ink,
  },
  tomorrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F3EEFF',
    borderRadius: 12,
    padding: 12,
    alignSelf: 'stretch',
  },
  infoBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(24,25,32,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  infoCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 20,
    gap: 14,
  },
  blockTray: {
    minHeight: 54,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: THEME.border,
    backgroundColor: '#FAF9FE',
    padding: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  blockChipPlaced: {
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: 12,
    backgroundColor: '#6D4AFF',
  },
  blockChipPlacedText: {
    fontFamily: FONTS.bold,
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  blockChipBank: {
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: THEME.border,
  },
  blockChipBankText: {
    fontFamily: FONTS.bold,
    fontSize: 14.5,
    fontWeight: '700',
    color: THEME.ink,
  },
  blockCorrectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F3EEFF',
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
});
