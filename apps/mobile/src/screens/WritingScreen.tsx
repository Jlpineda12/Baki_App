import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../i18n';
import { AiThinking } from '../components/AiThinking';
import {
  countWords,
  findTargetWordsUsed,
  WRITING_PROMPTS,
  type CoachFeedback,
  type WritingPrompt,
} from '@lingopulse/shared';
import { useAppState } from '../context/AppStateContext';
import { useGame } from '../context/GameContext';
import { FeedbackView } from '../components/FeedbackView';
import { DailyDoneCard } from '../components/DailyDoneCard';
import { Badge, Body, Button, Card, Chip, Eyebrow, Muted, ProgressBar, ScreenHeader, ui } from '../components/ui';
import { getCoachFeedback } from '../services/coach';
import { sayEnglish, stopAllAudio } from '../services/neuralTts';
import { COLORS, THEME } from '../theme/colors';

const MAX_WRITING_ATTEMPTS = 3;
const MAX_DAILY_WRITING = 2;

export function WritingScreen({
  promptId,
  custom,
  embedded = false,
}: {
  promptId?: string;
  custom?: { title: string; promptEn: string };
  /** Dentro de una isla: sin cabecera y sin cambiar de consigna. */
  embedded?: boolean;
}) {
  const { goBack, completeActivity, progress, isDoneToday, countDoneToday } = useGame();
  const { locale } = useAppState();
  const initial: WritingPrompt = custom
    ? {
        id: 'custom',
        level: progress.level,
        emoji: '',
        type: 'opinion',
        title: custom.title,
        promptEn: custom.promptEn,
        instructionsEs: 'Da tu opinión con al menos una razón y un ejemplo.',
        minWords: 50,
        targetWords: ['in my opinion', 'however', 'for example'],
        checklist: ['Opinión clara', 'Una razón', 'Un ejemplo', 'Conclusión'],
      }
    : WRITING_PROMPTS.find((p) => p.id === promptId) ??
      WRITING_PROMPTS.find((p) => p.level === progress.level) ??
      WRITING_PROMPTS[0]!;
  const [prompt, setPrompt] = useState<WritingPrompt>(initial);
  const [text, setText] = useState('');
  const [pasteBlocked, setPasteBlocked] = useState(false);
  const [feedback, setFeedback] = useState<CoachFeedback | null>(null);
  const [loading, setLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [bestScore, setBestScore] = useState<number | null>(null);

  useEffect(() => () => stopAllAudio(), []);

  const words = countWords(text);
  const minRequired = Math.max(12, Math.round(prompt.minWords * 0.55));
  const usedTargets = findTargetWordsUsed(text, prompt.targetWords);
  const canSubmitMore = attempt < MAX_WRITING_ATTEMPTS;

  // Anti-trampa: bloquea pegar bloques largos copiados de traductores o IA.
  const handleChangeText = (next: string) => {
    const added = next.length - text.length;
    if (added > 22) {
      setPasteBlocked(true);
      return;
    }
    if (pasteBlocked) setPasteBlocked(false);
    setText(next);
  };

  const submit = async () => {
    if (loading || !text.trim() || !canSubmitMore) return;
    stopAllAudio();
    setLoading(true);
    let fb: CoachFeedback;
    try {
      fb = await getCoachFeedback({
        skill: 'writing',
        level: prompt.level,
        promptEn: prompt.promptEn,
        text,
        targetWords: prompt.targetWords,
        minWords: prompt.minWords,
      });
    } catch {
      setLoading(false);
      return;
    }
    const top = bestScore === null ? fb.overallScore : Math.max(bestScore, fb.overallScore);
    setBestScore(top);
    setFeedback(fb);
    setLoading(false);
    completeActivity({ kind: 'writing', title: prompt.title, score: top, refId: prompt.id });
    setAttempt((a) => a + 1);
  };

  const writingDoneCount = countDoneToday('writing:');
  const alreadyDoneToday = !embedded && attempt === 0 && isDoneToday(`writing:${prompt.id}`);
  const dailyCapReached = !embedded && attempt === 0 && writingDoneCount >= MAX_DAILY_WRITING;

  if (alreadyDoneToday || dailyCapReached) {
    return (
      <View style={ui.screen}>
        <ScreenHeader title={prompt.title} subtitle={`Writing · ${prompt.level}`} onBack={goBack} icon="create" gradient="writing" />
        <DailyDoneCard
          title={alreadyDoneToday ? '¡Redacción completada hoy!' : 'Cupo diario de Writing completado'}
          subtitle={
            alreadyDoneToday
              ? 'Ya enviaste y corregiste esta redacción hoy. Tu puntaje quedó guardado; mañana puedes practicar de nuevo.'
              : `Ya completaste tus ${MAX_DAILY_WRITING} redacciones diarias con corrección IA hoy. Mañana se desbloquean nuevas consignas.`
          }
          badge={`${Math.min(MAX_DAILY_WRITING, writingDoneCount)}/${MAX_DAILY_WRITING} hoy`}
        />
      </View>
    );
  }

  return (
    <View style={ui.screen}>
      {embedded ? null : (
        <ScreenHeader title={prompt.title} subtitle={`Writing · ${prompt.type} · ${prompt.level}`} onBack={goBack} icon="create" gradient="writing" />
      )}

      <Card tone="amber">
        <View style={ui.rowBetween}>
          <Eyebrow color={COLORS.amber} icon="document-text">Consigna</Eyebrow>
          <Badge
            label={bestScore !== null ? `Mejor: ${bestScore}% · ${attempt}/${MAX_WRITING_ATTEMPTS}` : `${attempt}/${MAX_WRITING_ATTEMPTS} intentos`}
            color={bestScore !== null ? THEME.green : COLORS.amber}
            bg="#FFFFFF"
          />
        </View>
        <Body style={{ fontWeight: '800' }}>{prompt.promptEn}</Body>
        <Muted>{prompt.instructionsEs}</Muted>
        <View style={ui.rowWrap}>
          {prompt.checklist.map((c) => (
            <Badge key={c} label={c} icon="check-circle" color={COLORS.inkSecondary} bg="#FFFFFF" />
          ))}
        </View>
        <Text style={styles.label}>Vocabulario sugerido (escríbelo tú en tu texto)</Text>
        <View style={ui.rowWrap}>
          {prompt.targetWords.map((w) => {
            const used = usedTargets.includes(w);
            return (
              <Badge
                key={w}
                label={w}
                icon={used ? 'check' : undefined}
                color={used ? COLORS.emerald : THEME.violet}
                bg={used ? '#EAF8EF' : '#FFFFFF'}
              />
            );
          })}
        </View>
      </Card>

      <Card>
        <TextInput
          value={text}
          onChangeText={handleChangeText}
          editable={canSubmitMore && !loading}
          multiline
          placeholder="Escribe tu respuesta en inglés con tus propias palabras…"
          placeholderTextColor={COLORS.inkMuted}
          style={[ui.input, { minHeight: 170 }]}
          autoCorrect={false}
          spellCheck={false}
          contextMenuHidden
        />
        {pasteBlocked ? (
          <Text style={styles.pasteWarn}>
            Pegar textos largos está desactivado: escribe con tus propias palabras para practicar de verdad.
          </Text>
        ) : null}
        <View style={ui.rowBetween}>
          <Muted>
            {words} / {prompt.minWords} palabras (mín. {minRequired})
          </Muted>
          <Muted>{usedTargets.length}/{prompt.targetWords.length} objetivo</Muted>
        </View>
        <ProgressBar value={words / prompt.minWords} color={words >= minRequired ? COLORS.emerald : COLORS.amber} />
        {canSubmitMore ? (
          <Button
            label={loading ? 'Corrigiendo…' : feedback ? `Volver a corregir (${MAX_WRITING_ATTEMPTS - attempt} rest.)` : 'Corregir mi texto'}
            icon="sparkles"
            onPress={submit}
            disabled={loading || words < minRequired}
          />
        ) : (
          <Badge
            label={`Completaste tus ${MAX_WRITING_ATTEMPTS} envíos · Mejor puntaje guardado: ${bestScore ?? 0}%`}
            color={THEME.green}
            bg="#EAF8EF"
            icon="trophy"
          />
        )}
        {loading ? <AiThinking /> : null}
        {words > 0 && words < minRequired ? (
          <Muted>Escribe al menos {minRequired} palabras para recibir correcciones.</Muted>
        ) : null}
      </Card>

      {feedback ? (
        <>
          <FeedbackView feedback={feedback} onSpeak={(t) => sayEnglish(t, locale)} />
          <View style={ui.row}>
            {canSubmitMore ? (
              <Button
                label="Editar mi texto"
                variant="secondary"
                icon="pencil"
                onPress={() => setFeedback(null)}
                style={{ flex: 1 }}
              />
            ) : null}
            {embedded || countDoneToday('writing:') >= MAX_DAILY_WRITING ? null : (
              <Button
                label="Otra consigna"
                icon="shuffle"
                onPress={() => {
                  stopAllAudio();
                  const sameLevel = WRITING_PROMPTS.filter(
                    (p) => p.id !== prompt.id && p.level === prompt.level && !isDoneToday(`writing:${p.id}`)
                  );
                  const pool = sameLevel.length
                    ? sameLevel
                    : WRITING_PROMPTS.filter((p) => p.id !== prompt.id && !isDoneToday(`writing:${p.id}`));
                  if (!pool.length) return;
                  setPrompt(pool[Math.floor(Math.random() * pool.length)]!);
                  setText('');
                  setPasteBlocked(false);
                  setFeedback(null);
                  setAttempt(0);
                  setBestScore(null);
                }}
                style={{ flex: 1 }}
              />
            )}
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 11, fontWeight: '800', color: COLORS.inkMuted, textTransform: 'uppercase' },
  pasteWarn: { fontSize: 12.5, fontWeight: '700', color: THEME.red, lineHeight: 18 },
});
