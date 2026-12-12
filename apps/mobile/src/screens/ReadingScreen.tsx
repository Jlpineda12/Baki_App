import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../i18n';
import { FlatIcon } from '../components/FlatIcons';
import { READING_PASSAGES, seededShuffle, type ReadingPassage } from '@lingopulse/shared';
import { useAppState } from '../context/AppStateContext';
import { useGame } from '../context/GameContext';
import { MultipleChoice } from '../components/MultipleChoice';
import { DailyDoneCard } from '../components/DailyDoneCard';
import { Badge, Body, Button, Card, Chip, Eyebrow, Muted, ScreenHeader, ui } from '../components/ui';
import { sayEnglish, stopAllAudio } from '../services/neuralTts';
import { COLORS } from '../theme/colors';

const MAX_DAILY_READING = 2;

type Piece = { text: string; term?: string };

/** Divide un párrafo resaltando los términos del glosario (el más largo primero). */
function splitByGlossary(paragraph: string, terms: string[]): Piece[] {
  const sorted = [...terms].sort((a, b) => b.length - a.length);
  const escaped = sorted.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!escaped.length) return [{ text: paragraph }];
  const re = new RegExp(`\\b(${escaped.join('|')})\\b`, 'gi');
  const pieces: Piece[] = [];
  let last = 0;
  for (const m of paragraph.matchAll(re)) {
    const idx = m.index ?? 0;
    if (idx > last) pieces.push({ text: paragraph.slice(last, idx) });
    const term = sorted.find((t) => t.toLowerCase() === m[0].toLowerCase()) ?? m[0];
    pieces.push({ text: m[0], term });
    last = idx + m[0].length;
  }
  if (last < paragraph.length) pieces.push({ text: paragraph.slice(last) });
  return pieces;
}

export function ReadingScreen({ passageId, embedded = false }: { passageId?: string; embedded?: boolean }) {
  const { goBack, completeActivity, openScreen, progress, isDoneToday, countDoneToday } = useGame();
  const { locale } = useAppState();
  const [passage, setPassage] = useState<ReadingPassage>(
    () =>
      READING_PASSAGES.find((p) => p.id === passageId) ??
      READING_PASSAGES.find((p) => p.level === progress.level) ??
      READING_PASSAGES[0]!
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [readSeconds, setReadSeconds] = useState<number | null>(null);
  const [elapsedRead, setElapsedRead] = useState(0);
  const [finished, setFinished] = useState(false);
  const [retrySeed, setRetrySeed] = useState(0);
  const startedAt = useRef(Date.now());

  useEffect(() => () => stopAllAudio(), []);

  const terms = Object.keys(passage.glossary);
  const wordCount = useMemo(() => passage.paragraphs.join(' ').split(/\s+/).length, [passage]);
  // Tiempo mínimo de lectura (anti-trampa para no saltar sin leer)
  const minReadSec = Math.max(6, Math.min(18, Math.round(wordCount / 9)));

  useEffect(() => {
    if (readSeconds !== null) return;
    const id = setInterval(() => {
      setElapsedRead(Math.floor((Date.now() - startedAt.current) / 1000));
    }, 500);
    return () => clearInterval(id);
  }, [readSeconds, passage.id]);

  // Mezcla el orden de opciones en cada intento
  const shuffledQuestions = useMemo(
    () =>
      passage.questions.map((q, qi) => {
        const correctOpt = q.options[q.answerIndex]!;
        const opts = seededShuffle(q.options, `${passage.id}-${qi}-${retrySeed}`);
        return { ...q, options: opts, answerIndex: opts.indexOf(correctOpt) };
      }),
    [passage, retrySeed]
  );

  const wpm = readSeconds ? Math.round(wordCount / (readSeconds / 60)) : null;
  const correct = shuffledQuestions.filter((q, i) => answers[i] === q.answerIndex).length;
  const allAnswered = Object.keys(answers).length === shuffledQuestions.length;
  const passedReading = correct >= Math.ceil(shuffledQuestions.length * 0.5);

  const switchPassage = (p: ReadingPassage) => {
    stopAllAudio();
    setPassage(p);
    setSelected(null);
    setAnswers({});
    setReadSeconds(null);
    setElapsedRead(0);
    setFinished(false);
    setRetrySeed((s) => s + 1);
    startedAt.current = Date.now();
  };

  const readingDoneCount = countDoneToday('reading:');
  const alreadyDoneToday = !embedded && !finished && isDoneToday(`reading:${passage.id}`);
  const dailyCapReached = !embedded && !finished && readingDoneCount >= MAX_DAILY_READING;

  if (alreadyDoneToday || dailyCapReached) {
    return (
      <View style={ui.screen}>
        <ScreenHeader title={passage.title} subtitle={`Reading · ${passage.level}`} onBack={goBack} icon="reader" gradient="reading" />
        <DailyDoneCard
          title={alreadyDoneToday ? '¡Lectura completada hoy!' : 'Cupo diario de Lectura completado'}
          subtitle={
            alreadyDoneToday
              ? 'Ya completaste esta lectura hoy. Tu progreso quedó guardado; mañana se desbloquea una nueva historia.'
              : `Ya completaste tus ${MAX_DAILY_READING} lecturas diarias hoy. Mañana se desbloquean nuevas historias.`
          }
          badge={`${Math.min(MAX_DAILY_READING, readingDoneCount)}/${MAX_DAILY_READING} hoy`}
        />
      </View>
    );
  }

  return (
    <View style={ui.screen}>
      {embedded ? null : (
        <ScreenHeader title={passage.title} subtitle={`Reading · ${passage.level} · ${wordCount} palabras`} onBack={goBack} icon="reader" gradient="reading" />
      )}

      <Card>
        <Eyebrow color={COLORS.emerald} icon="reader">Lectura</Eyebrow>
        <Text style={styles.title}>{passage.title}</Text>
        <Muted>Toca las palabras subrayadas para ver su significado en inglés.</Muted>
        {passage.paragraphs.map((para, pi) => (
          <View key={pi} style={{ gap: 4 }}>
            <Text style={styles.paragraph}>
              {splitByGlossary(para, terms).map((piece, i) =>
                piece.term ? (
                  <Text
                    key={i}
                    onPress={() => setSelected(piece.term!)}
                    style={[styles.term, selected === piece.term && styles.termActive]}
                  >
                    {piece.text}
                  </Text>
                ) : (
                  <Text key={i}>{piece.text}</Text>
                )
              )}
            </Text>
            <Pressable onPress={() => sayEnglish(para, locale)}>
              <View style={ui.row}>
                <FlatIcon name="volume" size={14} color={COLORS.accentBlue} />
                <Text style={styles.listen}>Escuchar párrafo</Text>
              </View>
            </Pressable>
          </View>
        ))}
        {selected ? (
          <View style={styles.gloss}>
            <Pressable onPress={() => sayEnglish(selected, locale)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.glossTerm}>{selected}</Text>
              <FlatIcon name="volume" size={16} color="#065F46" />
            </Pressable>
            <Text style={styles.glossDef}>{passage.glossary[selected]}</Text>
          </View>
        ) : null}
        {readSeconds === null ? (
          <Button
            label={elapsedRead < minReadSec ? `Lee con calma (${minReadSec - elapsedRead} s)…` : 'Terminé de leer'}
            icon="checkmark"
            variant="success"
            disabled={elapsedRead < minReadSec}
            onPress={() => setReadSeconds(Math.max(minReadSec, (Date.now() - startedAt.current) / 1000))}
          />
        ) : (
          <Badge
            icon="timer-outline"
            label={`${Math.round(readSeconds)} s · ${wpm} palabras/min${wpm && wpm >= 200 ? ' — ¡lectura rápida!' : ''}`}
            color={COLORS.emerald}
            bg={COLORS.emeraldSoftBg}
          />
        )}
      </Card>

      {readSeconds !== null ? (
        <Card>
          <Eyebrow icon="help-circle">Comprensión</Eyebrow>
          {shuffledQuestions.map((q, i) => (
            <MultipleChoice
              key={`${passage.id}-${retrySeed}-${i}`}
              index={i}
              question={q}
              picked={answers[i]}
              onPick={(opt) => setAnswers((a) => ({ ...a, [i]: opt }))}
            />
          ))}
          {allAnswered && !finished ? (
            passedReading ? (
              <Button
                label={`Guardar resultado (${correct}/${shuffledQuestions.length})`}
                variant="success"
                icon="flag"
                onPress={() => {
                  completeActivity({
                    kind: 'reading',
                    title: passage.title,
                    refId: passage.id,
                    score: Math.round((correct / shuffledQuestions.length) * 100),
                  });
                  setFinished(true);
                }}
              />
            ) : (
              <View style={{ gap: 8 }}>
                <Muted>
                  Respondiste {correct}/{shuffledQuestions.length}. Relee el texto e intenta de nuevo (mínimo 50% para aprobar).
                </Muted>
                <Button
                  label="Reintentar comprensión"
                  icon="refresh"
                  variant="secondary"
                  onPress={() => {
                    setAnswers({});
                    setRetrySeed((s) => s + 1);
                  }}
                />
              </View>
            )
          ) : null}
        </Card>
      ) : null}

      {finished && !embedded ? (
        <>
          <Card tone="amber">
            <Eyebrow color={COLORS.amber} icon="create">Ahora tu opinión</Eyebrow>
            <Body style={{ fontWeight: '700' }}>{passage.discussionPrompt}</Body>
            <Button
              label="Responder por escrito y recibir correcciones"
              icon="create"
              onPress={() =>
                openScreen({
                  name: 'writing',
                  custom: { title: passage.title, promptEn: passage.discussionPrompt },
                })
              }
            />
          </Card>
          {countDoneToday('reading:') < MAX_DAILY_READING ? (
            <Card>
              <Muted>Otras lecturas:</Muted>
              <View style={ui.rowWrap}>
                {READING_PASSAGES.filter(
                  (p) => p.id !== passage.id && p.level === passage.level && !isDoneToday(`reading:${p.id}`)
                )
                  .slice(0, 8)
                  .map((p) => (
                    <Chip key={p.id} label={p.title} icon="reader" onPress={() => switchPassage(p)} />
                  ))}
              </View>
            </Card>
          ) : (
            <Card tone="green">
              <Muted>Completaste tus {MAX_DAILY_READING} lecturas diarias de hoy. ¡Vuelve mañana por más!</Muted>
            </Card>
          )}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '900', color: COLORS.inkPrimary },
  paragraph: { fontSize: 17, lineHeight: 27, color: COLORS.inkPrimary },
  term: {
    color: '#047857',
    fontWeight: '700',
    textDecorationLine: 'underline',
    textDecorationStyle: 'dotted',
  },
  termActive: { backgroundColor: COLORS.emeraldSoftBg },
  listen: { fontSize: 12, fontWeight: '700', color: COLORS.accentBlue },
  gloss: {
    backgroundColor: COLORS.emeraldSoftBg,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    gap: 4,
  },
  glossTerm: { fontSize: 16, fontWeight: '900', color: '#065F46' },
  glossDef: { fontSize: 14, color: '#065F46' },
});
