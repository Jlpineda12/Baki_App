import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../i18n';
import { FlatIcon } from '../components/FlatIcons';
import { READING_PASSAGES, seededShuffle, type ReadingPassage } from '@lingopulse/shared';
import { useAppState } from '../context/AppStateContext';
import { useGame } from '../context/GameContext';
import { FocusBakiPrompt, FocusBottomBar, KahootChoiceGrid } from '../components/FocusStage';
import { BakiReactionStage } from '../components/BakiReactionStage';
import { DailyDoneCard } from '../components/DailyDoneCard';
import { AnimatedBar, PressableScale, Reveal } from '../components/motion';
import { Badge, Body, Button, Card, Chip, Eyebrow, Muted, ScreenHeader, ui } from '../components/ui';
import { sayEnglish, stopAllAudio } from '../services/neuralTts';
import { playSfx } from '../services/sfx';
import { COLORS, FONTS, PASTEL, RADIUS, THEME } from '../theme/colors';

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

/**
 * Divide párrafos muy largos (> 260 caracteres) en bloques cortos y respirables
 * para evitar el "blocote de texto" tanto en celular como en computador.
 */
function buildReadableBlocks(paragraphs: string[]): string[] {
  const blocks: string[] = [];
  for (const raw of paragraphs) {
    const clean = raw.trim();
    if (!clean) continue;
    if (clean.length <= 260) {
      blocks.push(clean);
      continue;
    }
    const sentences = clean.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) ?? [clean];
    let current = '';
    for (const s of sentences) {
      const next = current ? `${current} ${s.trim()}` : s.trim();
      if (current && next.length > 240) {
        blocks.push(current);
        current = s.trim();
      } else {
        current = next;
      }
    }
    if (current) blocks.push(current);
  }
  return blocks.length > 0 ? blocks : paragraphs;
}

export function ReadingScreen({ passageId, embedded = false }: { passageId?: string; embedded?: boolean }) {
  const { goBack, completeActivity, openScreen, progress, isDoneToday, countDoneToday, pet, petStage } = useGame();
  const { locale } = useAppState();
  const [passage, setPassage] = useState<ReadingPassage>(
    () =>
      READING_PASSAGES.find((p) => p.id === passageId) ??
      READING_PASSAGES.find((p) => p.level === progress.level) ??
      READING_PASSAGES[0]!
  );
  const [viewMode, setViewMode] = useState<'blocks' | 'full'>('blocks');
  const [stage, setStage] = useState<'read' | 'quiz'>('read');
  const [blockIdx, setBlockIdx] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [showRefText, setShowRefText] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [readSeconds, setReadSeconds] = useState<number | null>(null);
  const [elapsedRead, setElapsedRead] = useState(0);
  const [finished, setFinished] = useState(false);
  const [retrySeed, setRetrySeed] = useState(0);
  const startedAt = useRef(Date.now());

  useEffect(() => () => stopAllAudio(), []);
  useEffect(() => {
    stopAllAudio();
  }, [blockIdx, stage, passage.id]);

  const blocks = useMemo(() => buildReadableBlocks(passage.paragraphs), [passage.paragraphs]);
  const terms = Object.keys(passage.glossary);
  const wordCount = useMemo(() => passage.paragraphs.join(' ').split(/\s+/).length, [passage]);
  const estMinutes = Math.max(1, Math.round(wordCount / 110));
  const minReadSec = Math.max(6, Math.min(16, Math.round(wordCount / 10)));

  useEffect(() => {
    if (readSeconds !== null) return;
    const id = setInterval(() => {
      setElapsedRead(Math.floor((Date.now() - startedAt.current) / 1000));
    }, 500);
    return () => clearInterval(id);
  }, [readSeconds, passage.id]);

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
    setBlockIdx(0);
    setQIdx(0);
    setStage('read');
    setShowRefText(false);
    setSelected(null);
    setAnswers({});
    setReadSeconds(null);
    setElapsedRead(0);
    setFinished(false);
    setRetrySeed((s) => s + 1);
    startedAt.current = Date.now();
  };

  const enterQuizStage = () => {
    stopAllAudio();
    setReadSeconds((prev) => prev ?? Math.max(minReadSec, (Date.now() - startedAt.current) / 1000));
    setStage('quiz');
    setQIdx(0);
    playSfx('tap');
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

  const renderRichParagraph = (text: string) => (
    <Text style={styles.paragraph}>
      {splitByGlossary(text, terms).map((piece, i) =>
        piece.term ? (
          <Text
            key={i}
            onPress={() => {
              setSelected(piece.term!);
              playSfx('tap');
            }}
            style={[styles.term, selected === piece.term && styles.termActive]}
          >
            {piece.text}
          </Text>
        ) : (
          <Text key={i}>{piece.text}</Text>
        )
      )}
    </Text>
  );

  const currentBlock = blocks[Math.min(blockIdx, blocks.length - 1)] ?? '';
  const isLastBlock = blockIdx >= blocks.length - 1;
  const currentQ = shuffledQuestions[Math.min(qIdx, shuffledQuestions.length - 1)];

  return (
    <View style={ui.screen}>
      {embedded ? null : (
        <ScreenHeader
          title={passage.title}
          subtitle={`Reading · ${passage.level} · ~${estMinutes} min (${wordCount} palabras)`}
          onBack={goBack}
          icon="reader"
          gradient="reading"
        />
      )}

      {/* Cabecera editorial limpia con progreso y selector de vista */}
      <View style={styles.topStrip}>
        <View style={ui.row}>
          <Badge
            label={stage === 'read' ? `Lectura · ${blockIdx + 1}/${blocks.length}` : `Preguntas · ${qIdx + 1}/${shuffledQuestions.length}`}
            color={COLORS.emerald}
            bg={PASTEL.mint}
            icon={stage === 'read' ? 'book' : 'help-circle'}
          />
          <Badge label={`~${estMinutes} min`} color={THEME.ink2} bg="#F1EFF6" icon="clock" />
        </View>
        {stage === 'read' ? (
          <View style={styles.modeSwitch}>
            <PressableScale
              onPress={() => setViewMode('blocks')}
              hapticKind="select"
              style={[styles.modeBtn, viewMode === 'blocks' && styles.modeBtnActive]}
            >
              <Text style={[styles.modeBtnText, viewMode === 'blocks' && styles.modeBtnTextActive]}>Por bloques</Text>
            </PressableScale>
            <PressableScale
              onPress={() => setViewMode('full')}
              hapticKind="select"
              style={[styles.modeBtn, viewMode === 'full' && styles.modeBtnActive]}
            >
              <Text style={[styles.modeBtnText, viewMode === 'full' && styles.modeBtnTextActive]}>Completo</Text>
            </PressableScale>
          </View>
        ) : null}
      </View>

      {/* Palabras clave del texto (toca cualquiera para ver significado + audio) */}
      {terms.length > 0 && stage === 'read' ? (
        <View style={{ gap: 6 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.glossStrip}>
            {terms.map((t) => {
              const active = selected === t;
              return (
                <PressableScale
                  key={t}
                  onPress={() => {
                    setSelected(active ? null : t);
                    if (!active) sayEnglish(t, locale);
                  }}
                  hapticKind="light"
                  style={[styles.glossChip, active && styles.glossChipActive]}
                >
                  <FlatIcon name="sparkle" size={12} color={active ? '#FFFFFF' : '#0F766E'} />
                  <Text style={[styles.glossChipText, active && { color: '#FFFFFF' }]}>{t}</Text>
                </PressableScale>
              );
            })}
          </ScrollView>
          {selected ? (
            <Reveal key={selected} index={0}>
              <View style={styles.gloss}>
                <View style={ui.rowBetween}>
                  <Pressable onPress={() => sayEnglish(selected, locale)} style={styles.glossSpeakRow}>
                    <Text style={styles.glossTerm}>{selected}</Text>
                    <View style={styles.glossAudioPill}>
                      <FlatIcon name="volume" size={14} color="#065F46" />
                    </View>
                  </Pressable>
                  <Pressable onPress={() => setSelected(null)}>
                    <FlatIcon name="close" size={15} color="#065F46" />
                  </Pressable>
                </View>
                <Text style={styles.glossDef}>{passage.glossary[selected]}</Text>
              </View>
            </Reveal>
          ) : null}
        </View>
      ) : null}

      {/* ETAPA 1: LECTURA POR BLOQUES RESPIRABLES (o vista completa opcional) */}
      {stage === 'read' ? (
        <Reveal key={`read-${viewMode}-${blockIdx}`} index={0}>
          <Card style={styles.readerCard}>
            <View style={{ gap: 6 }}>
              <Text style={styles.title}>{passage.title}</Text>
              <AnimatedBar
                value={viewMode === 'full' ? 1 : (blockIdx + 1) / blocks.length}
                colors={['#22B07D', '#22B07D']}
                height={6}
                track="#E6F5EE"
              />
            </View>

            {viewMode === 'blocks' ? (
              <View style={styles.blockSheet}>
                <View style={ui.rowBetween}>
                  <Text style={styles.blockKicker}>BLOQUE {blockIdx + 1} DE {blocks.length}</Text>
                  <View style={styles.audioActions}>
                    <PressableScale onPress={() => sayEnglish(currentBlock, locale)} hapticKind="light" style={styles.audioPill}>
                      <FlatIcon name="volume" size={14} color="#6D4AFF" />
                      <Text style={styles.audioPillText}>Escuchar</Text>
                    </PressableScale>
                    <PressableScale onPress={() => sayEnglish(currentBlock, locale, { slow: true })} hapticKind="light" style={styles.audioPillGhost}>
                      <FlatIcon name="speed" size={13} color={THEME.ink2} />
                      <Text style={styles.audioPillGhostText}>Lento</Text>
                    </PressableScale>
                  </View>
                </View>

                {renderRichParagraph(currentBlock)}

                <View style={styles.dotRow}>
                  {blocks.map((_, i) => (
                    <Pressable
                      key={i}
                      onPress={() => setBlockIdx(i)}
                      style={[styles.dot, i === blockIdx && styles.dotActive, i < blockIdx && styles.dotDone]}
                    />
                  ))}
                </View>
              </View>
            ) : (
              <View style={{ gap: 14 }}>
                {blocks.map((b, bi) => (
                  <View key={bi} style={styles.fullBlockItem}>
                    <View style={ui.rowBetween}>
                      <Text style={styles.blockKicker}>PARTE {bi + 1}</Text>
                      <PressableScale onPress={() => sayEnglish(b, locale)} hapticKind="light" style={styles.audioPill}>
                        <FlatIcon name="volume" size={13} color="#6D4AFF" />
                        <Text style={styles.audioPillText}>Escuchar</Text>
                      </PressableScale>
                    </View>
                    {renderRichParagraph(b)}
                  </View>
                ))}
              </View>
            )}

            {/* Navegación limpia de bloques -> Comprensión */}
            {viewMode === 'blocks' && !isLastBlock ? (
              <View style={ui.row}>
                <Button
                  label="Anterior"
                  icon="chevron-back"
                  small
                  variant="secondary"
                  disabled={blockIdx === 0}
                  onPress={() => setBlockIdx((i) => Math.max(0, i - 1))}
                />
                <View style={{ flex: 1 }}>
                  <Button
                    label={`Siguiente bloque (${blockIdx + 2}/${blocks.length}) →`}
                    icon="chevron-forward"
                    onPress={() => setBlockIdx((i) => Math.min(blocks.length - 1, i + 1))}
                  />
                </View>
              </View>
            ) : (
              <View style={ui.row}>
                {viewMode === 'blocks' && blocks.length > 1 ? (
                  <Button
                    label="Anterior"
                    icon="chevron-back"
                    small
                    variant="secondary"
                    onPress={() => setBlockIdx((i) => Math.max(0, i - 1))}
                  />
                ) : null}
                <View style={{ flex: 1 }}>
                  <Button
                    label={
                      readSeconds === null && elapsedRead < minReadSec
                        ? `Lee con calma (${minReadSec - elapsedRead} s)…`
                        : `Ir a preguntas (${shuffledQuestions.length}) →`
                    }
                    icon="checkmark"
                    variant="success"
                    disabled={readSeconds === null && elapsedRead < minReadSec}
                    onPress={enterQuizStage}
                  />
                </View>
              </View>
            )}
          </Card>
        </Reveal>
      ) : null}

      {/* ETAPA 2: COMPRENSIÓN EN MODO ENFOQUE LIMPIO (Duolingo × Kahoot) */}
      {stage === 'quiz' && currentQ ? (
        <Reveal key={`quiz-${qIdx}-${retrySeed}`} index={0}>
          <View style={{ gap: 20, paddingVertical: 4 }}>
            <View style={ui.rowBetween}>
              <View style={{ flex: 1, marginRight: 12 }}>
                <AnimatedBar
                  value={(Object.keys(answers).length || 0.15) / Math.max(1, shuffledQuestions.length)}
                  colors={['#18A86B', '#18A86B']}
                  height={12}
                  track="#EAE7F2"
                />
              </View>
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#6E6B7B', marginRight: 8 }}>
                {qIdx + 1} / {shuffledQuestions.length}
              </Text>
              <PressableScale
                onPress={() => setShowRefText((v) => !v)}
                hapticKind="light"
                style={styles.refToggle}
              >
                <FlatIcon name={showRefText ? 'eye' : 'book'} size={13} color="#6D4AFF" />
                <Text style={styles.refToggleText}>{showRefText ? 'Ocultar texto' : 'Ver texto'}</Text>
              </PressableScale>
            </View>

            {showRefText ? (
              <View style={styles.refDrawer}>
                <ScrollView style={{ maxHeight: 190 }} nestedScrollEnabled showsVerticalScrollIndicator={false}>
                  <View style={{ gap: 10 }}>
                    {blocks.map((b, i) => (
                      <Text key={i} style={styles.refDrawerText}>{b}</Text>
                    ))}
                  </View>
                </ScrollView>
              </View>
            ) : null}

            <FocusBakiPrompt
              eyebrow={`Reading · ${passage.title}`}
              instruction="Comprensión de lectura"
              prompt={currentQ.question}
              reactionKind={
                answers[qIdx] === undefined
                  ? null
                  : answers[qIdx] === currentQ.answerIndex
                    ? 'passed'
                    : 'mistake'
              }
              reactionKey={qIdx * 10 + (answers[qIdx] ?? 0)}
            />

            <KahootChoiceGrid
              options={currentQ.options}
              picked={answers[qIdx]}
              answerIndex={currentQ.answerIndex}
              onPick={(opt) => setAnswers((a) => ({ ...a, [qIdx]: opt }))}
            />

            {answers[qIdx] !== undefined ? (
              qIdx < shuffledQuestions.length - 1 ? (
                <FocusBottomBar
                  status={answers[qIdx] === currentQ.answerIndex ? 'right' : 'wrong'}
                  title={answers[qIdx] === currentQ.answerIndex ? '¡Exacto!' : 'Revisa este detalle'}
                  detail={currentQ.explanationEn}
                  actionLabel={`Siguiente (${qIdx + 2}/${shuffledQuestions.length})`}
                  onAction={() => setQIdx((i) => Math.min(shuffledQuestions.length - 1, i + 1))}
                />
              ) : allAnswered && !finished ? (
                passedReading ? (
                  <FocusBottomBar
                    status={answers[qIdx] === currentQ.answerIndex ? 'right' : 'wrong'}
                    title={
                      wpm
                        ? `${correct}/${shuffledQuestions.length} · ${wpm} palabras/min`
                        : `${correct}/${shuffledQuestions.length} correctas`
                    }
                    detail={currentQ.explanationEn}
                    actionLabel="Guardar resultado"
                    onAction={() => {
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
                  <FocusBottomBar
                    status="wrong"
                    title={`Respondiste ${correct}/${shuffledQuestions.length}`}
                    detail="Necesitas al menos 50% para aprobar. Puedes releer los bloques o reintentar."
                    secondaryLabel="Releer texto"
                    onSecondary={() => {
                      setStage('read');
                      setBlockIdx(0);
                    }}
                    actionLabel="Reintentar preguntas"
                    onAction={() => {
                      setAnswers({});
                      setQIdx(0);
                      setRetrySeed((s) => s + 1);
                    }}
                  />
                )
              ) : null
            ) : (
              <FocusBottomBar
                status="idle"
                title="Elige la respuesta según el texto"
                actionLabel="Comprobar"
                actionDisabled
                onAction={() => undefined}
              />
            )}
          </View>
        </Reveal>
      ) : null}

      {finished ? (
        <Reveal index={0}>
          <Card tone="green" style={{ alignItems: 'center', gap: 10 }}>
            <BakiReactionStage
              kind={correct === shuffledQuestions.length ? 'perfect' : 'passed'}
              pet={pet}
              stage={petStage.stage}
              variant="hero"
            />
            <Text style={{ fontFamily: FONTS.displayBold, fontSize: 22, fontWeight: '700', color: THEME.ink, textAlign: 'center' }}>
              {correct === shuffledQuestions.length ? '¡Lectura impecable!' : '¡Lectura completada!'}
            </Text>
            <Badge
              label={`${correct}/${shuffledQuestions.length} correctas${wpm ? ` · ${wpm} pal/min` : ''}`}
              color={THEME.green}
              bg="#FFFFFF"
              icon="trophy"
            />
          </Card>
        </Reveal>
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
                  .slice(0, 6)
                  .map((p) => (
                    <Chip key={p.id} label={p.title} onPress={() => switchPassage(p)} />
                  ))}
              </View>
            </Card>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  topStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: '#ECEAF3',
    borderRadius: 999,
    padding: 3,
    gap: 2,
  },
  modeBtn: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  modeBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  modeBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    fontWeight: '700',
    color: THEME.ink3,
  },
  modeBtnTextActive: {
    color: THEME.ink,
  },
  glossStrip: {
    gap: 7,
    paddingVertical: 2,
  },
  glossChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EBF9F3',
    borderWidth: 1,
    borderColor: '#C5EEDB',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  glossChipActive: {
    backgroundColor: '#18A86B',
    borderColor: '#18A86B',
  },
  glossChipText: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    fontWeight: '700',
    color: '#065F46',
  },
  readerCard: {
    gap: 14,
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 21,
    fontWeight: '700',
    color: THEME.ink,
    lineHeight: 27,
  },
  blockSheet: {
    backgroundColor: '#FAFBF9',
    borderWidth: 1.5,
    borderColor: '#E2F2EA',
    borderRadius: 22,
    padding: 18,
    gap: 14,
  },
  fullBlockItem: {
    backgroundColor: '#FAFBF9',
    borderWidth: 1,
    borderColor: '#EAECE9',
    borderRadius: 18,
    padding: 14,
    gap: 8,
  },
  blockKicker: {
    fontFamily: FONTS.extraBold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    color: '#18A86B',
  },
  paragraph: {
    fontFamily: FONTS.regular,
    fontSize: 17.5,
    lineHeight: 29,
    color: THEME.ink,
  },
  term: {
    color: '#047857',
    fontWeight: '800',
    textDecorationLine: 'underline',
    backgroundColor: '#E6F9F0',
  },
  termActive: {
    backgroundColor: '#A7F3D0',
  },
  audioActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  audioPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: PASTEL.violet,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  audioPillText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
    fontWeight: '800',
    color: '#6D4AFF',
  },
  audioPillGhost: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1EFF6',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  audioPillGhostText: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    fontWeight: '700',
    color: THEME.ink2,
  },
  dotRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 2,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D9E8E0',
  },
  dotDone: {
    backgroundColor: '#86DFB9',
  },
  dotActive: {
    width: 24,
    backgroundColor: '#22B07D',
  },
  gloss: {
    backgroundColor: '#ECFDF5',
    borderRadius: 16,
    padding: 13,
    gap: 4,
    borderWidth: 1.5,
    borderColor: '#A7F3D0',
  },
  glossSpeakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  glossAudioPill: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glossTerm: { fontFamily: FONTS.displayBold, fontSize: 16, fontWeight: '700', color: '#065F46' },
  glossDef: { fontFamily: FONTS.semi, fontSize: 14, color: '#064E3B', lineHeight: 20 },
  refToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: PASTEL.violet,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  refToggleText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
    fontWeight: '800',
    color: '#6D4AFF',
  },
  refDrawer: {
    backgroundColor: '#FAF9F6',
    borderWidth: 1.5,
    borderColor: '#E8E5F0',
    borderRadius: 16,
    padding: 13,
  },
  refDrawerText: {
    fontFamily: FONTS.regular,
    fontSize: 14.5,
    lineHeight: 22,
    color: THEME.ink,
  },
});
