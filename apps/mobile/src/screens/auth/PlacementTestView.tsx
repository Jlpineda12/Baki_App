import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  CEFR_LEVEL_META,
  CEFR_LEVELS,
  PLACEMENT_QUESTIONS,
  scorePlacementTest,
  type PlacementResult,
  type PracticeLevel,
} from '@lingopulse/shared';
import { Text } from '../../i18n';
import { BakiBuddy } from '../../components/BakiBuddy';
import { FlatIcon } from '../../components/FlatIcons';
import { LEVEL_DIFFICULTY_ES } from '../../components/GameIslands';
import { OptionButton } from '../../components/MultipleChoice';
import { AnimatedBar, haptic, PressableScale, Reveal } from '../../components/motion';
import { Badge, Button, Chip, ui } from '../../components/ui';
import type { PetConfig } from '../../game/pet';
import { playSfx } from '../../services/sfx';
import { FONTS, PASTEL, RADIUS, THEME, TYPE } from '../../theme/colors';

/**
 * Paso 2 de 2 (contraste AAA sobre lienzo limpio + examen a pantalla completa con barra de progreso + BakiBuddy flat).
 */
export function PlacementTestView({
  pet,
  level,
  onChangeLevel,
  onBack,
  onFinish,
  error,
  speak,
}: {
  pet: PetConfig;
  level: PracticeLevel;
  onChangeLevel: (l: PracticeLevel) => void;
  onBack: () => void;
  onFinish: (level: PracticeLevel) => void;
  error: string | null;
  speak: (text: string) => void;
}) {
  const [mode, setMode] = useState<'choose' | 'exam' | 'result'>('choose');
  const [examIdx, setExamIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [picked, setPicked] = useState<number | null>(null);
  const [result, setResult] = useState<PlacementResult | null>(null);
  const [celebrating, setCelebrating] = useState(false);

  const startExam = () => {
    haptic('select');
    setExamIdx(0);
    setAnswers({});
    setPicked(null);
    setResult(null);
    setMode('exam');
  };

  const next = (finishEarly = false) => {
    if (examIdx >= PLACEMENT_QUESTIONS.length - 1 || finishEarly) {
      const r = scorePlacementTest(answers);
      setResult(r);
      onChangeLevel(r.deducedLevel);
      setMode('result');
      playSfx('fanfare');
      return;
    }
    setExamIdx((i) => i + 1);
    setPicked(null);
  };

  if (mode === 'choose') {
    const meta = CEFR_LEVEL_META[level];
    return (
      <View style={local.root}>
        {/* Barra superior estilo Duolingo con progreso completo */}
        <View style={local.topBar}>
          <PressableScale onPress={onBack} style={local.roundBtn} accessibilityLabel="Volver">
            <FlatIcon name="arrow-left" size={19} color={THEME.ink} />
          </PressableScale>
          <View style={{ flex: 1 }}>
            <AnimatedBar value={1} colors={['#6D4AFF', '#6D4AFF']} height={10} track="#E9E5F5" />
          </View>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={local.container} showsVerticalScrollIndicator={false}>
          <Reveal index={0} style={local.heroCard}>
            <BakiBuddy
              config={pet}
              stage="egg"
              mood={celebrating ? 'celebrate' : 'happy'}
              state={celebrating ? 'celebrate' : 'idle'}
              size={146}
              onTap={() => {
                setCelebrating(true);
                setTimeout(() => setCelebrating(false), 900);
              }}
            />
          </Reveal>

          <Reveal index={1} style={local.contentBlock}>
            <Text style={local.title}>¿Cuánto inglés sabes?</Text>
            {error ? <Text style={local.errorText}>{error}</Text> : null}

            {/* Acción principal clara con contraste impecable */}
            <PressableScale
              onPress={() => {
                haptic('success');
                onChangeLevel('A1');
                onFinish('A1');
              }}
              scaleTo={0.97}
              style={local.primaryCta}
            >
              <Text style={local.primaryCtaText}>Empiezo desde cero (A1)</Text>
              <View style={local.ctaIconCircle}>
                <FlatIcon name="play" size={16} color="#6D4AFF" />
              </View>
            </PressableScale>

            <PressableScale onPress={startExam} scaleTo={0.97} style={local.secondaryCta}>
              <FlatIcon name="compass" size={18} color="#6D4AFF" />
              <Text style={local.secondaryCtaText}>Hacer test rápido de 2 min</Text>
              <FlatIcon name="chevron-right" size={16} color="#6D4AFF" />
            </PressableScale>

            <View style={local.levelSection}>
              <Text style={local.sectionLabel}>O elige tu nivel manualmente</Text>
              <View style={local.levelGrid}>
                {CEFR_LEVELS.map((lvlId) => {
                  const active = level === lvlId;
                  return (
                    <PressableScale
                      key={lvlId}
                      onPress={() => {
                        haptic('select');
                        onChangeLevel(lvlId);
                        setCelebrating(true);
                        setTimeout(() => setCelebrating(false), 750);
                      }}
                      scaleTo={0.93}
                      style={[local.levelPill, active && local.levelPillActive]}
                    >
                      <Text style={[local.levelCode, active && local.levelCodeActive]}>{lvlId}</Text>
                      <Text style={[local.levelSub, active && local.levelSubActive]} numberOfLines={1}>
                        {LEVEL_DIFFICULTY_ES[lvlId].split(' ')[0]}
                      </Text>
                    </PressableScale>
                  );
                })}
              </View>
              <Text style={local.levelSummary}>{meta.summaryEs}</Text>
              {level !== 'A1' ? (
                <PressableScale onPress={() => onFinish(level)} scaleTo={0.97} style={[local.primaryCta, { backgroundColor: THEME.green }]}>
                  <Text style={local.primaryCtaText}>Empezar en nivel {level}</Text>
                  <FlatIcon name="arrow-right" size={18} color="#FFFFFF" />
                </PressableScale>
              ) : null}
            </View>
          </Reveal>
        </ScrollView>
      </View>
    );
  }

  const q = PLACEMENT_QUESTIONS[examIdx]!;
  return (
    <View style={local.root}>
      {/* Cabecera de examen a pantalla completa estilo Duolingo */}
      <View style={local.topBar}>
        <PressableScale onPress={() => setMode('choose')} style={local.roundBtn} accessibilityLabel="Cerrar test">
          <FlatIcon name="close" size={18} color={THEME.ink} />
        </PressableScale>
        <View style={{ flex: 1 }}>
          <AnimatedBar
            value={mode === 'result' ? 1 : (examIdx + (picked !== null ? 1 : 0)) / PLACEMENT_QUESTIONS.length}
            colors={['#22B07D', '#22B07D']}
            height={11}
            track="#E7E5EE"
          />
        </View>
        <Text style={local.counter}>
          {mode === 'result' ? 'Listo' : `${examIdx + 1}/${PLACEMENT_QUESTIONS.length}`}
        </Text>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={local.container} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {mode === 'exam' ? (
          <Reveal index={0} key={q.id} style={local.examWrap}>
            <View style={[ui.rowBetween, { width: '100%' }]}>
              <Badge label={`${q.level} · ${q.skillLabelEs}`} bg={PASTEL.violet} color="#6D4AFF" icon="compass" />
              {examIdx >= 3 ? (
                <PressableScale onPress={() => next(true)}>
                  <Text style={local.skipEarly}>Ver resultado ya</Text>
                </PressableScale>
              ) : null}
            </View>

            <Text style={local.examQuestion}>{q.questionEn}</Text>
            <Text style={local.examPrompt}>{q.promptEs}</Text>

            {q.audioTextEn ? (
              <PressableScale onPress={() => speak(q.audioTextEn!)} style={local.audioPill}>
                <FlatIcon name="volume" size={18} color="#FFFFFF" />
                <Text style={local.audioPillText}>Escuchar pista de voz</Text>
              </PressableScale>
            ) : null}

            <View style={{ width: '100%', gap: 10 }}>
              {q.options.map((opt, idx) => {
                const isAnswer = idx === q.answerIndex;
                const state =
                  picked === null
                    ? 'idle'
                    : picked === idx
                      ? isAnswer
                        ? 'right'
                        : 'wrong'
                      : isAnswer
                        ? 'reveal'
                        : 'idle';
                return (
                  <OptionButton
                    key={opt}
                    label={opt}
                    state={state}
                    disabled={picked !== null}
                    onPress={() => {
                      if (picked !== null) return;
                      setPicked(idx);
                      setAnswers((prev) => ({ ...prev, [q.id]: idx }));
                    }}
                  />
                );
              })}
            </View>

            {picked !== null ? (
              <View style={local.feedbackBox}>
                <Text style={TYPE.footnote}>{q.explanationEs}</Text>
                <Button
                  label={examIdx >= PLACEMENT_QUESTIONS.length - 1 ? 'Ver mi nivel' : 'Siguiente'}
                  icon="arrow-right"
                  onPress={() => next(false)}
                />
              </View>
            ) : null}
          </Reveal>
        ) : (
          <Reveal index={0} style={local.examWrap}>
            <View style={local.heroCard}>
              <BakiBuddy config={pet} stage="egg" mood="celebrate" state="celebrate" size={154} />
            </View>
            <Badge
              label={result ? `Nivel sugerido · ${result.scorePercent}%` : `Nivel ${level}`}
              bg={PASTEL.butter}
              color={THEME.gold}
              icon="trophy"
            />
            <Text style={local.title}>
              {CEFR_LEVEL_META[level].titleEs} ({level})
            </Text>
            <Text style={local.levelSummary}>
              Preparamos tu ruta de nivel {level} junto a {pet.name}.
            </Text>
            <View style={[ui.rowWrap, { justifyContent: 'center' }]}>
              {CEFR_LEVELS.map((l) => (
                <Chip key={l} label={`${l} · ${LEVEL_DIFFICULTY_ES[l]}`} active={level === l} onPress={() => onChangeLevel(l)} />
              ))}
            </View>
            {error ? <Text style={local.errorText}>{error}</Text> : null}
            <PressableScale onPress={() => onFinish(level)} scaleTo={0.97} style={local.primaryCta}>
              <Text style={local.primaryCtaText}>Comenzar mi ruta {level}</Text>
              <FlatIcon name="arrow-right" size={18} color="#FFFFFF" />
            </PressableScale>
          </Reveal>
        )}
      </ScrollView>
    </View>
  );
}

const local = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 10,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  roundBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counter: {
    fontFamily: FONTS.extraBold,
    fontSize: 13,
    fontWeight: '800',
    color: THEME.ink2,
    minWidth: 40,
    textAlign: 'right',
  },
  container: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 36,
    gap: 18,
  },
  heroCard: {
    width: '100%',
    backgroundColor: PASTEL.mint,
    borderRadius: 30,
    paddingVertical: 18,
    alignItems: 'center',
  },
  contentBlock: {
    gap: 12,
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 26,
    fontWeight: '700',
    color: THEME.ink,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  errorText: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    color: THEME.red,
    textAlign: 'center',
  },
  primaryCta: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#6D4AFF',
    borderRadius: RADIUS.pill,
    paddingVertical: 16,
    paddingHorizontal: 22,
  },
  primaryCtaText: {
    fontFamily: FONTS.extraBold,
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  ctaIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryCta: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: PASTEL.violet,
    borderRadius: RADIUS.pill,
    paddingVertical: 15,
    paddingHorizontal: 20,
  },
  secondaryCtaText: {
    fontFamily: FONTS.extraBold,
    fontSize: 15,
    fontWeight: '800',
    color: '#6D4AFF',
  },
  levelSection: {
    marginTop: 8,
    backgroundColor: THEME.surface,
    borderRadius: 26,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: THEME.hairline,
  },
  sectionLabel: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    fontWeight: '700',
    color: THEME.ink2,
    textAlign: 'center',
  },
  levelGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  levelPill: {
    width: '30%',
    minWidth: 88,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 18,
    backgroundColor: THEME.fill,
    alignItems: 'center',
    gap: 2,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  levelPillActive: {
    backgroundColor: PASTEL.violet,
    borderColor: '#6D4AFF',
  },
  levelCode: {
    fontFamily: FONTS.displayBold,
    fontSize: 18,
    fontWeight: '700',
    color: THEME.ink,
  },
  levelCodeActive: {
    color: '#6D4AFF',
  },
  levelSub: {
    fontFamily: FONTS.semi,
    fontSize: 11.5,
    color: THEME.ink2,
  },
  levelSubActive: {
    color: '#6D4AFF',
    fontWeight: '700',
  },
  levelSummary: {
    fontFamily: FONTS.semi,
    fontSize: 14,
    color: THEME.ink2,
    textAlign: 'center',
    lineHeight: 20,
  },
  examWrap: {
    alignItems: 'center',
    gap: 14,
    width: '100%',
  },
  skipEarly: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    fontWeight: '700',
    color: '#6D4AFF',
  },
  examQuestion: {
    fontFamily: FONTS.displayBold,
    fontSize: 24,
    fontWeight: '700',
    color: THEME.ink,
    textAlign: 'center',
    lineHeight: 30,
  },
  examPrompt: {
    fontFamily: FONTS.semi,
    fontSize: 14.5,
    color: THEME.ink2,
    textAlign: 'center',
  },
  audioPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#6D4AFF',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: RADIUS.pill,
  },
  audioPillText: {
    fontFamily: FONTS.extraBold,
    fontSize: 14.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  feedbackBox: {
    width: '100%',
    gap: 10,
    backgroundColor: THEME.surface,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.hairline,
  },
});
