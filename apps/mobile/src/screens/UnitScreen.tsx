import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { FlatIcon, resolveFlatIcon } from '../components/FlatIcons';
import {
  buildUnitQuiz,
  getUnit,
  isStepUnlocked,
  LISTENING_PROFILES,
  QUIZ_PASS,
  seededShuffle,
  unitActivityId,
  unitQuestionBank,
  unitsForLevel,
  unitStars,
  UNIT_STEPS,
  type Unit,
  type UnitLesson,
  type UnitQuestion,
  type UnitStep,
} from '@lingopulse/shared';
import { Text } from '../i18n';
import { useAppState } from '../context/AppStateContext';
import { useGame, type UnitQuizResult } from '../context/GameContext';
import { OptionButton } from '../components/MultipleChoice';
import { QuizRunner, type QuizItem } from '../components/QuizRunner';
import { AnimatedBar, PressableScale, Reveal } from '../components/motion';
import { RecorderPanel, type RecorderOutput } from '../components/RecorderPanel';
import { Badge, Body, Button, Card, Eyebrow, Muted, ProgressBar, ScreenHeader, Title, ui } from '../components/ui';
import { playSfx } from '../services/sfx';
import { BakiBuddy } from '../components/BakiBuddy';
import { SCENE_META, unitSceneTheme } from '../game/unitScenes';
import { speakSequence, stopSpeaking } from '../services/speech';
import { sayEnglish } from '../services/neuralTts';
import { FONTS, PASTEL, RADIUS, THEME, TYPE } from '../theme/colors';
import { ListeningScreen } from './ListeningScreen';
import { ReadingScreen } from './ReadingScreen';
import { SpeakingScreen } from './SpeakingScreen';
import { WritingScreen } from './WritingScreen';

const STEP_META: Record<UnitStep, { label: string; icon: string; color: string }> = {
  vocab: { label: 'Vocabulario', icon: 'book', color: '#007AFF' },
  grammar: { label: 'Gramática', icon: 'construct', color: '#7B5CFF' },
  functions: { label: 'Situaciones', icon: 'chatbubbles', color: '#0EA5A0' },
  reading: { label: 'Reading', icon: 'newspaper', color: '#18A86B' },
  listening: { label: 'Listening', icon: 'headset', color: '#6A4DFF' },
  speaking: { label: 'Speaking', icon: 'mic', color: '#FF375F' },
  writing: { label: 'Writing', icon: 'create', color: '#FF851B' },
  quiz: { label: 'Quiz final', icon: 'trophy', color: '#D99B26' },
};

const spanishSupport = (u: Unit) => u.level === 'A1' || u.level === 'A2';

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

/** Pregunta de opción múltiple con explicación al responder. */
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
  const answered = picked !== undefined;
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

/* ------------------------------ Vocabulario ------------------------------ */

/** Tarjetas de vocabulario de una en una: palabra, sonido, significado y ejemplo, sin scroll infinito. */
function WordCards({ unit, onSeenAll }: { unit: Unit; onSeenAll: () => void }) {
  const showEs = spanishSupport(unit);
  const [i, setI] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [seenAll, setSeenAll] = useState(false);
  const total = unit.vocab.length;
  const v = unit.vocab[Math.min(i, total - 1)];
  if (!v) return null;
  const go = (n: number) => {
    const target = Math.max(0, Math.min(total - 1, n));
    setI(target);
    setRevealed(false);
    if (target === total - 1 && !seenAll) {
      setSeenAll(true);
      onSeenAll();
    }
  };
  return (
    <View style={{ gap: 12 }}>
      {/* Flashcard visual limpia de vocabulario */}
      <View style={styles.flashcard}>
        <View style={ui.rowBetween}>
          <Badge label={`Palabra ${i + 1} de ${total}`} color="#1B6EF3" bg="#FFFFFF" icon="book" />
          <Text style={styles.meta}>{showEs ? 'Escucha y repite' : 'Listen and repeat'}</Text>
        </View>
        <ProgressBar value={(i + 1) / total} color="#1B6EF3" height={7} />

        <View style={styles.wordCenter}>
          <Text style={styles.termBig}>{v.term}</Text>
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

        <View style={styles.exampleBubble}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.exampleLabel}>En una frase</Text>
            <Text style={styles.exampleText}>“{v.ex}”</Text>
          </View>
          <Speaker text={v.ex} />
        </View>

        <View style={ui.row}>
          <Button label="Anterior" icon="chevron-back" small variant="secondary" disabled={i === 0} onPress={() => go(i - 1)} />
          <View style={{ flex: 1 }}>
            <Button
              label={i === total - 1 ? 'Practicar' : 'Siguiente'}
              icon={i === total - 1 ? 'flash' : 'chevron-forward'}
              small
              onPress={() => (i === total - 1 ? onSeenAll() : go(i + 1))}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

function VocabStep({ unit, onDone, done }: { unit: Unit; onDone: () => void; done: boolean }) {
  // Una pregunta de significado por palabra, de 4 palabras distintas.
  const check = useMemo(
    () => seededShuffle(unitQuestionBank(unit).filter((q) => /^(¿Qué significa|Which word matches)/.test(q.q)), unit.id).slice(0, 4),
    [unit]
  );
  const [reviewOpen, setReviewOpen] = useState(done);
  const [finished, setFinished] = useState(false);
  return (
    <View style={{ gap: 12 }}>
      <WordCards unit={unit} onSeenAll={() => setReviewOpen(true)} />
      {reviewOpen ? <QuizRunner title="Repaso rápido" items={check} onComplete={() => setFinished(true)} /> : null}
      <Button
        label={done ? 'Ir a la gramática' : 'Continuar → Gramática'}
        icon="arrow-forward"
        disabled={!finished && !done}
        onPress={onDone}
      />
    </View>
  );
}

/* ------------------------------- Gramática ------------------------------- */

/** Divide una fórmula gramatical en fichas visuales por bloques (`+`, `→`, `=`, `/`). */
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
  const items = useMemo<QuizItem[]>(
    () =>
      g.practice.slice(0, 4).map((it) => ({
        q: it.q,
        opts: it.opts,
        a: Math.max(0, it.opts.indexOf(it.a)),
        why: it.why,
      })),
    [g]
  );
  const [finished, setFinished] = useState(false);
  const [showMore, setShowMore] = useState(false);
  return (
    <View style={{ gap: 14 }}>
      {/* Bloque visual didáctico de la regla */}
      <View style={styles.grammarHero}>
        <Text style={styles.grammarTitle}>{g.title}</Text>
        <Text style={styles.grammarExplain}>{g.explain[0]}</Text>

        {/* Fichas visuales de estructura (cómo se arma la frase) */}
        <View style={styles.formulaCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <FlatIcon name="sparkle" size={14} color="#6D4AFF" />
            <Text style={styles.formulaTitle}>Cómo se arma</Text>
          </View>
          <View style={{ gap: 8 }}>
            {g.form.map((row) => (
              <FormulaBlocks key={row} row={row} />
            ))}
          </View>
        </View>

        {/* Ejemplos vivos tocables */}
        <View style={{ gap: 8 }}>
          <Text style={styles.formulaTitle}>Escúchalo en acción</Text>
          {g.examples.slice(0, showMore ? undefined : 3).map((ex) => (
            <View key={ex} style={styles.grammarExampleRow}>
              <View style={styles.grammarAccentBar} />
              <Text style={styles.exampleText}>{ex}</Text>
              <Speaker text={ex} />
            </View>
          ))}
        </View>

        {/* Tip visual "Ojo con esto" siempre claro y escaneable */}
        {g.watchOut ? (
          <View style={styles.watchOut}>
            <View style={styles.watchOutIcon}>
              <FlatIcon name="alert" size={16} color={THEME.red} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.watchOutTitle}>Ojo con esto</Text>
              <Text style={styles.watchOutText}>{g.watchOut}</Text>
            </View>
          </View>
        ) : null}

        {showMore ? (
          <View style={{ gap: 8 }}>
            {g.explain.slice(1).map((p, i) => (
              <View key={i} style={styles.extraNoteBox}>
                <FlatIcon name="bulb" size={15} color={THEME.goldBright} />
                <Text style={[TYPE.callout, { flex: 1 }]}>{p}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {g.explain.length > 1 || g.examples.length > 3 ? (
          <Pressable onPress={() => setShowMore((m) => !m)} style={{ alignSelf: 'flex-start' }}>
            <Text style={styles.link}>{showMore ? 'Ver menos detalles' : 'Ver explicación completa'}</Text>
          </Pressable>
        ) : null}
      </View>

      <QuizRunner title="Practica la regla" icon="pencil" color="#6D4AFF" items={items} compactOptions onComplete={() => setFinished(true)} />
      <Button
        label={done ? 'Ir a las situaciones' : 'Continuar → Situaciones'}
        icon="arrow-forward"
        disabled={!finished && !done}
        onPress={onDone}
      />
    </View>
  );
}

/* ----------------------- Funciones comunicativas ----------------------- */

function LessonCard({ unit, lesson, onAnswered }: { unit: Unit; lesson: UnitLesson; onAnswered: () => void }) {
  const { locale } = useAppState();
  const profile = LISTENING_PROFILES[unit.level];
  const [playing, setPlaying] = useState(false);
  const [showScript, setShowScript] = useState(profile.transcript === 'always');
  const [said, setSaid] = useState<RecorderOutput | null>(null);
  const speakers = useMemo(() => [...new Set(lesson.dialogue.map(([who]) => who))], [lesson]);

  const play = () => {
    if (playing) {
      stopSpeaking();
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

  return (
    <View style={{ gap: 12 }}>
      <Card tone="ink" style={{ gap: 6 }}>
        <Eyebrow icon="location" color="#0EA5A0">Situación</Eyebrow>
        <Title>{lesson.title}</Title>
        <Text style={styles.es}>{lesson.titleEs}</Text>
        <Body>{lesson.situation}</Body>
      </Card>

      <Card style={{ gap: 8 }}>
        <Eyebrow icon="sparkles">Expresiones clave</Eyebrow>
        {lesson.phrases.map((ph) => (
          <View key={ph.en} style={styles.phraseRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.phraseEn}>{ph.en}</Text>
              <Text style={styles.phraseEs}>{ph.es}</Text>
              {ph.note ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <FlatIcon name="bulb" size={14} color={THEME.goldBright} />
          <Muted style={{ flex: 1 }}>{ph.note}</Muted>
        </View>
      ) : null}
            </View>
            <Speaker text={ph.en} />
          </View>
        ))}
      </Card>

      <Card style={{ gap: 10 }}>
        <View style={ui.rowBetween}>
          <Eyebrow icon="people">Diálogo modelo</Eyebrow>
          <Button label={playing ? 'Detener' : 'Escuchar'} icon={playing ? 'stop' : 'play'} small variant="blue" onPress={play} />
        </View>
        {showScript ? (
          lesson.dialogue.map(([who, text], i) => (
            <View key={i} style={[styles.bubble, speakers.indexOf(who) === 1 && styles.bubbleRight]}>
              <Text style={styles.bubbleWho}>{who}</Text>
              <Text style={styles.bubbleText}>{text}</Text>
            </View>
          ))
        ) : (
          <Muted>Escucha primero; el texto aparece al terminar el audio.</Muted>
        )}
      </Card>

      <QuizRunner title="¿Qué dirías?" icon="checkmark-circle" color="#0EA5A0" items={lesson.practice} onComplete={() => onAnswered()} />

      <Card tone="coral" style={{ gap: 8 }}>
        <Eyebrow icon="mic" color={THEME.red}>Ahora tú</Eyebrow>
        <Body>{lesson.task}</Body>
        <RecorderPanel locale={locale} hint="Grábate diciéndolo con las expresiones de arriba" onResult={setSaid} />
        {said?.transcript ? (
          <View style={styles.example}>
            <Text style={styles.exampleText}>“{said.transcript}”</Text>
          </View>
        ) : null}
      </Card>
    </View>
  );
}

function FunctionsStep({ unit, onDone, done }: { unit: Unit; onDone: () => void; done: boolean }) {
  const lessons = unit.lessons ?? [];
  const [idx, setIdx] = useState(0);
  const [answered, setAnswered] = useState<Record<number, boolean>>({});
  const allAnswered = lessons.every((_, i) => answered[i]);
  const lesson = lessons[idx];
  if (!lesson) return null;
  return (
    <View style={{ gap: 12 }}>
      <Card style={{ gap: 8 }}>
        <Eyebrow icon="chatbubbles" color="#0EA5A0">Situaciones de la vida diaria · paso 3</Eyebrow>
        <Muted>Practica {lessons.length} situaciones del tema. Responde cada una para continuar.</Muted>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
          {lessons.map((l, i) => (
            <PressableScale
              key={l.title}
              hapticKind="select"
              onPress={() => setIdx(i)}
              style={[styles.railItem, i === idx && { borderColor: '#0EA5A0', backgroundColor: '#FFFFFF' }]}
            >
              <View style={[styles.railIcon, { backgroundColor: answered[i] ? THEME.green : '#0EA5A0' }]}>
                {answered[i] ? <FlatIcon name="check" size={14} color="#FFFFFF" /> : <Text style={styles.railNum}>{i + 1}</Text>}
              </View>
              <Text style={[styles.railLabel, i === idx && { color: THEME.ink }]} numberOfLines={1}>
                {l.titleEs}
              </Text>
            </PressableScale>
          ))}
        </ScrollView>
      </Card>
      <LessonCard key={`${unit.id}-${idx}`} unit={unit} lesson={lesson} onAnswered={() => setAnswered((a) => ({ ...a, [idx]: true }))} />
      {idx + 1 < lessons.length ? (
        <Button label="Siguiente situación" icon="arrow-forward" variant="secondary" onPress={() => setIdx(idx + 1)} />
      ) : null}
      <Button
        label={done ? 'Ir al reading' : 'Terminé las situaciones → Reading'}
        icon="arrow-forward"
        disabled={!allAnswered && !done}
        onPress={onDone}
      />
    </View>
  );
}

/* --------------------- Reading / Listening / Speaking / Writing --------------------- */

/** Las habilidades se hacen dentro de la isla: la pantalla de cada una va incrustada aquí. */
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
  const n = UNIT_STEPS.indexOf(step) + 1;
  return (
    <View style={{ gap: 12 }}>
      <Card style={{ gap: 6 }}>
        <View style={ui.rowBetween}>
          <Eyebrow icon={meta.icon} color={meta.color}>
            {meta.label} · paso {n}
          </Eyebrow>
          {done ? <Badge label="Hecho" icon="checkmark-circle" color={THEME.green} bg="#EDFAF3" /> : null}
        </View>
        {step === 'listening' ? (
          <Badge label={LISTENING_PROFILES[unit.level].labelEs} icon="speedometer-outline" color={THEME.violet} bg="#F3EEFF" />
        ) : null}
        {step === 'speaking' || step === 'writing' ? (
          <Muted>Usa el vocabulario, la gramática y las expresiones de la isla para ganar la 3.ª estrella.</Muted>
        ) : null}
      </Card>
      {step === 'reading' ? <ReadingScreen passageId={id} embedded /> : null}
      {step === 'listening' ? <ListeningScreen trackId={id} embedded /> : null}
      {step === 'speaking' ? <SpeakingScreen topicId={id} embedded /> : null}
      {step === 'writing' ? <WritingScreen promptId={id} embedded /> : null}
      {done ? (
        <Reveal index={0}>
          <Button label={`Continuar → ${STEP_META[nextStepOf(step) ?? 'quiz'].label}`} icon="arrow-forward" variant="success" onPress={onNext} />
        </Reveal>
      ) : null}
    </View>
  );
}

/* -------------------------------- Quiz final -------------------------------- */

function QuizStep({ unit }: { unit: Unit }) {
  const { finishUnitQuiz, goBack } = useGame();
  const [attempt, setAttempt] = useState(0);
  const quiz = useMemo(() => buildUnitQuiz(unit, attempt), [unit, attempt]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | undefined>(undefined);
  const [correct, setCorrect] = useState(0);
  const [result, setResult] = useState<(UnitQuizResult & { score: number }) | null>(null);
  const q = quiz[Math.min(idx, quiz.length - 1)];

  const next = () => {
    if (!q) return;
    const nowCorrect = correct + (picked === q.a ? 1 : 0);
    if (idx + 1 < quiz.length) {
      setCorrect(nowCorrect);
      setIdx(idx + 1);
      setPicked(undefined);
      return;
    }
    const score = Math.round((nowCorrect / quiz.length) * 100);
    const r = finishUnitQuiz(unit.id, `Isla: ${unit.title}`, score);
    playSfx(r.passed ? 'fanfare' : 'wrong');
    setCorrect(nowCorrect);
    setResult({ ...r, score });
  };

  if (result) {
    const nextUnit = unitsForLevel(unit.level).find((u) => u.n === unit.n + 1);
    return (
      <Card tone={result.passed ? 'gold' : 'coral'} style={{ gap: 12, alignItems: 'center' }}>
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
            : `Necesitas ${QUIZ_PASS}% para conquistar la isla. Repasa la teoría y vuelve a intentarlo (las preguntas cambian).`}
        </Muted>
        {result.passed && nextUnit ? (
          <View style={styles.tomorrow}>
            <FlatIcon name="moon" size={18} color={THEME.violet} />
            <Text style={[TYPE.callout, { flex: 1 }]}>
              Mañana se abre la isla {nextUnit.n}: “{nextUnit.title}”. Una isla por día para que lo aprendido se quede contigo.
            </Text>
          </View>
        ) : null}
        <View style={[ui.rowWrap, { justifyContent: 'center' }]}>
          <Button
            label="Intentar otra vez"
            icon="refresh"
            variant="secondary"
            onPress={() => {
              setAttempt((a) => a + 1);
              setIdx(0);
              setPicked(undefined);
              setCorrect(0);
              setResult(null);
            }}
          />
          <Button label="Volver al mapa" icon="map" onPress={goBack} />
        </View>
      </Card>
    );
  }

  if (!q) return <Muted>Este quiz aún no tiene preguntas.</Muted>;

  return (
    <Card style={{ gap: 14 }}>
      <View style={ui.rowBetween}>
        <Eyebrow icon="trophy" color={THEME.gold}>
          Pregunta {idx + 1} de {quiz.length}
        </Eyebrow>
        <Text style={styles.meta}>Aprobado con {QUIZ_PASS}%</Text>
      </View>
      <ProgressBar value={idx / quiz.length} color={THEME.goldBright} />
      <Question key={`${attempt}-${idx}`} q={q} picked={picked} onPick={setPicked} />
      <Button label={idx + 1 < quiz.length ? 'Siguiente' : 'Ver resultado'} icon="arrow-forward" disabled={picked === undefined} onPress={next} />
    </Card>
  );
}

/* ------------------------------ Pantalla ------------------------------ */

export function UnitScreen({ unitId }: { unitId: string }) {
  const { progress, goBack, markUnitStep, pet, petStage, petThePet } = useGame();
  const unit = getUnit(unitId);
  const up = progress.units?.[unitId];
  const done = up?.done ?? [];
  const firstPending = UNIT_STEPS.find((s) => !done.includes(s) && isStepUnlocked(s, up)) ?? 'quiz';
  const [step, setStep] = useState<UnitStep>(firstPending);

  if (!unit) {
    return (
      <View style={ui.screen}>
        <ScreenHeader title="Isla no encontrada" onBack={goBack} icon="map" gradient="lesson" />
      </View>
    );
  }

  const sceneTheme = unitSceneTheme(unit.id);
  const sceneMeta = SCENE_META[sceneTheme];
  const stars = unitStars(up);
  const progressRatio = done.filter((s) => s !== 'quiz').length / (UNIT_STEPS.length - 1);
  const complete = (s: UnitStep, nextStep: UnitStep) => {
    markUnitStep(unit.id, s);
    playSfx('correct');
    setStep(nextStep);
  };

  const stepIdx = Math.max(0, UNIT_STEPS.indexOf(step));
  const stepProgress = (stepIdx + (done.includes(step) ? 1 : 0.35)) / UNIT_STEPS.length;

  return (
    <View style={ui.screen}>
      {/* Cabecera de enfoque a pantalla completa estilo Duolingo (Cerrar + Barra de progreso + Paso) */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <PressableScale
          onPress={goBack}
          accessibilityLabel="Salir de la isla"
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: THEME.surface,
            borderWidth: 1,
            borderColor: THEME.hairline,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <FlatIcon name="close" size={18} color={THEME.ink} />
        </PressableScale>
        <View style={{ flex: 1 }}>
          <AnimatedBar value={stepProgress} colors={['#22B07D', '#22B07D']} height={11} track="#E7E5EE" />
        </View>
        <Text style={{ fontSize: 13, fontWeight: '800', color: THEME.ink2 }}>
          {stepIdx + 1}/{UNIT_STEPS.length}
        </Text>
      </View>

      {/* Cabecera flat con Baki acompañando la unidad (cero 3D, cero emojis) */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          backgroundColor: '#EFE8FF',
          borderRadius: 26,
          padding: 16,
        }}
      >
        <BakiBuddy
          config={pet}
          mood={sceneMeta.action === 'eat' ? 'eating' : sceneMeta.action === 'hug' ? 'love' : 'happy'}
          stage={petStage.stage}
          state="idle"
          size={84}
          showVoiceDots={false}
          onTap={petThePet}
        />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={TYPE.title2}>{unit.title}</Text>
          <Text style={TYPE.footnote}>
            Isla {unit.n} · {unit.level} · {unit.titleEs}
          </Text>
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6, alignSelf: 'flex-start', marginTop: 2 }}>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: THEME.ink }}>{sceneMeta.bubbleEn}</Text>
          </View>
        </View>
      </View>

      <Card style={{ gap: 10 }}>
        <View style={ui.rowBetween}>
          <Eyebrow icon="flag">En esta isla aprenderás a…</Eyebrow>
          <View style={ui.row}>
            {[1, 2, 3].map((s) => (
              <FlatIcon key={s} name="star" size={18} color={s <= stars ? THEME.goldBright : THEME.border} />
            ))}
          </View>
        </View>
        {unit.goals.map((g) => (
          <View key={g} style={styles.goalRow}>
            <FlatIcon name="check-circle" size={16} color={THEME.green} />
            <Text style={[TYPE.callout, { flex: 1 }]}>{g}</Text>
          </View>
        ))}
        <ProgressBar value={progressRatio} color="#0EA5A0" />
        {done.length === 0 ? (
          <View style={styles.warmUp}>
            <Text style={styles.warmUpLabel}>Para entrar en calor</Text>
            <Body>{unit.warmUp}</Body>
          </View>
        ) : null}
      </Card>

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
                <FlatIcon name={isDone ? 'check' : unlocked ? resolveFlatIcon(STEP_META[s].icon) : 'lock'} size={14} color="#FFFFFF" />
              </View>
              <Text style={[styles.railLabel, active && { color: THEME.ink }]} numberOfLines={1}>
                {STEP_META[s].label}
              </Text>
            </PressableScale>
          );
        })}
      </ScrollView>

      {step === 'vocab' ? <VocabStep unit={unit} done={done.includes('vocab')} onDone={() => complete('vocab', 'grammar')} /> : null}
      {step === 'grammar' ? <GrammarStep unit={unit} done={done.includes('grammar')} onDone={() => complete('grammar', 'functions')} /> : null}
      {step === 'functions' ? <FunctionsStep unit={unit} done={done.includes('functions')} onDone={() => complete('functions', 'reading')} /> : null}
      {step === 'reading' || step === 'listening' || step === 'speaking' || step === 'writing' ? (
        <SkillStep key={step} unit={unit} step={step} done={done.includes(step)} onNext={() => setStep(nextStepOf(step) ?? 'quiz')} />
      ) : null}
      {step === 'quiz' ? <QuizStep unit={unit} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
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
    borderRadius: 20,
    padding: 14,
  },
  exampleLabel: {
    fontFamily: FONTS.extraBold,
    fontSize: 11,
    color: THEME.ink3,
  },
  grammarHero: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 18,
    gap: 14,
    borderWidth: 1,
    borderColor: THEME.hairline,
  },
  grammarTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 22,
    fontWeight: '700',
    color: THEME.ink,
  },
  grammarExplain: {
    fontFamily: FONTS.semi,
    fontSize: 15,
    lineHeight: 22,
    color: THEME.ink2,
  },
  formulaCard: {
    backgroundColor: THEME.bg,
    borderRadius: 22,
    padding: 14,
    gap: 10,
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
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 12,
  },
  formulaChipText: {
    fontFamily: FONTS.extraBold,
    fontSize: 13.5,
    color: THEME.ink,
  },
  formulaOp: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  formulaOpText: {
    fontFamily: FONTS.extraBold,
    fontSize: 13,
    color: '#6D4AFF',
  },
  grammarExampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: THEME.bg,
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  grammarAccentBar: {
    width: 4,
    height: 24,
    borderRadius: 2,
    backgroundColor: '#6D4AFF',
  },
  watchOut: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    backgroundColor: PASTEL.peach,
    borderRadius: 18,
    padding: 13,
  },
  watchOutIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  watchOutTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 12.5,
    color: THEME.red,
  },
  watchOutText: {
    fontFamily: FONTS.semi,
    fontSize: 14,
    lineHeight: 20,
    color: THEME.ink,
  },
  extraNoteBox: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    backgroundColor: PASTEL.butter,
    borderRadius: 16,
    padding: 12,
  },
  speaker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: PASTEL.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  q: { fontFamily: FONTS.bold, fontSize: 16, fontWeight: '700', color: THEME.ink, lineHeight: 22 },
  term: { fontFamily: FONTS.displayBold, fontSize: 22, fontWeight: '700', color: THEME.ink },
  termBig: { fontFamily: FONTS.displayBold, fontSize: 32, fontWeight: '700', color: THEME.ink, textAlign: 'center' },
  meta: { fontFamily: FONTS.bold, fontSize: 12, fontWeight: '700', color: THEME.ink3 },
  es: { fontFamily: FONTS.extraBold, fontSize: 15, fontWeight: '800', color: '#6D4AFF' },
  link: { fontFamily: FONTS.extraBold, fontSize: 13.5, fontWeight: '800', color: '#6D4AFF' },
  example: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: THEME.fill,
    borderRadius: 12,
    padding: 10,
  },
  exampleText: { flex: 1, fontSize: 15, fontStyle: 'italic', color: THEME.ink, lineHeight: 21 },
  formRow: { backgroundColor: '#F5F2FF', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12 },
  formText: { fontSize: 15, fontWeight: '700', color: '#4B32C3' },
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  islandStage: {
    alignItems: 'center',
    backgroundColor: '#DDF3FF',
    borderRadius: 26,
    overflow: 'hidden',
  },
  islandBubble: {
    position: 'absolute',
    top: 12,
    left: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 2,
    borderColor: '#1E2436',
  },
  islandBubbleText: { fontSize: 13, fontWeight: '800', color: '#1E2436' },
  warmUp: { backgroundColor: '#FFF8EC', borderRadius: 12, padding: 12, gap: 4 },
  warmUpLabel: { fontSize: 12, fontWeight: '800', color: THEME.orange, textTransform: 'uppercase', letterSpacing: 0.6 },
  rail: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
  railItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: THEME.fill,
  },
  railIcon: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  railNum: { fontSize: 12, fontWeight: '900', color: '#FFFFFF' },
  railLabel: { fontSize: 12, fontWeight: '800', color: THEME.ink2, maxWidth: 160 },
  bigScore: { fontSize: 48, fontWeight: '900', color: THEME.ink, letterSpacing: -1 },
  phraseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: THEME.hairline,
  },
  phraseEn: { fontSize: 16, fontWeight: '800', color: THEME.ink },
  phraseEs: { fontSize: 14, color: THEME.ink2 },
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
  bubbleWho: { fontSize: 11, fontWeight: '900', color: '#0B7470', textTransform: 'uppercase', letterSpacing: 0.5 },
  bubbleText: { fontSize: 15, lineHeight: 21, color: THEME.ink },
  tomorrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F3EEFF',
    borderRadius: 12,
    padding: 12,
    alignSelf: 'stretch',
  },
});
