import { PersonaAvatar, PropGlyph } from '../components/vocab/SceneArt';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import {
  getUnit,
  missionFromScene,
  sceneById,
  sceneOfTheDay,
  sceneTurn,
  scenesForLevel,
  scoreScene,
  startScene,
  type RoleplayScene,
  type SceneScore,
  type SceneState,
  type VocabPose,
} from '@lingopulse/shared';
import { Text, TextInput, useUiLanguage } from '../i18n';
import { useAppState } from '../context/AppStateContext';
import { useGame, type Reward } from '../context/GameContext';
import { BakiBuddy } from '../components/BakiBuddy';
import { FlatIcon } from '../components/FlatIcons';
import { RecorderPanel } from '../components/RecorderPanel';
import { RoleplayChat } from '../components/RoleplayChat';
import { PressableScale, Reveal, haptic } from '../components/motion';
import { Badge, Button, Card, ScreenHeader, ui } from '../components/ui';
import { sayEnglish, stopNeural } from '../services/neuralTts';
import { playSfx } from '../services/sfx';
import { PASTEL, THEME, TYPE } from '../theme/colors';

/**
 * Escena de roleplay de una isla: conversación guionada con un personaje que entiende lo que
 * dices, recuerda tus datos y vuelve a preguntar si no te entiende. Corre en el dispositivo,
 * sin IA. Al final: estrellas, sello del pasaporte y la frase para llevarte. Opcionalmente,
 * "modo libre": el mismo personaje improvisa con IA.
 */

type Phase = 'intro' | 'play' | 'result' | 'free';

function Avatar({ scene, size = 56, pose }: { scene: RoleplayScene; size?: number; pose?: VocabPose }) {
  return <PersonaAvatar scene={scene} size={size} pose={pose} withProp={size >= 56} />;
}

function Stars({ count, size = 30, animate = false }: { count: number; size?: number; animate?: boolean }) {
  const anims = useRef([0, 1, 2].map(() => new Animated.Value(animate ? 0 : 1))).current;
  useEffect(() => {
    if (!animate) return;
    Animated.stagger(
      260,
      anims.map((a, i) =>
        Animated.spring(a, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true, delay: i === 0 ? 200 : 0 })
      )
    ).start();
  }, [animate, anims]);
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {anims.map((a, i) => (
        <Animated.View key={i} style={{ transform: [{ scale: a }, { rotate: i === 1 ? '0deg' : i === 0 ? '-10deg' : '10deg' }] }}>
          <FlatIcon name="star" size={i === 1 ? size * 1.2 : size} color={i < count ? THEME.goldBright : THEME.fill2} />
        </Animated.View>
      ))}
    </View>
  );
}

export function RoleplayScreen({ sceneId }: { sceneId?: string }) {
  const { locale } = useAppState();
  const lang = useUiLanguage();
  const { progress, pet, petStage, todayKey, goBack, finishScene } = useGame();
  const { width } = useWindowDimensions();
  const wide = width >= 760;

  const scene = useMemo(
    () => sceneById(sceneId) ?? sceneOfTheDay(progress.level, todayKey, progress.scenePassport ?? {}),
    // Se fija al abrir: no cambia a mitad de la escena.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sceneId]
  );
  const unit = getUnit(scene.unitId);
  const islandN = scenesForLevel(scene.level).findIndex((s) => s.id === scene.id) + 1;
  const record = progress.scenePassport?.[scene.id];
  const goal = (i: number) => (lang === 'es' ? scene.beats[i]!.goalEs : scene.beats[i]!.goalEn);

  const [phase, setPhase] = useState<Phase>('intro');
  const [state, setState] = useState<SceneState>(() => startScene(scene).state);
  const [tips, setTips] = useState<Record<number, string>>({});
  const [helpOpen, setHelpOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [recorderKey, setRecorderKey] = useState(0);
  const [npcTyping, setNpcTyping] = useState(false);
  const [result, setResult] = useState<{ score: SceneScore; reward: Reward; firstTime: boolean; newStars: number } | null>(null);
  const speakingSec = useRef(0);
  const mounted = useRef(true);

  useEffect(() => () => {
    mounted.current = false;
    stopNeural();
  }, []);

  const begin = () => {
    const s = startScene(scene);
    setState(s.state);
    setTips({});
    setHelpOpen(false);
    setDraft('');
    setResult(null);
    speakingSec.current = 0;
    setPhase('play');
    haptic('medium');
    sayEnglish(s.npc, locale);
  };

  const send = (raw: string, voicedSec = 0) => {
    const text = raw.trim();
    if (!text || state.done || npcTyping) return;
    speakingSec.current += voicedSec;
    const learnerIndex = state.lines.length;
    const r = sceneTurn(scene, state, text);
    // Muestra primero el mensaje del alumno y luego la respuesta, como en un chat real.
    setState({ ...r.state, lines: r.state.lines.slice(0, -1) });
    setDraft('');
    setHelpOpen(r.showHelp);
    if (r.tip) setTips((t) => ({ ...t, [learnerIndex]: `“${r.tip!.original}” → “${r.tip!.corrected}”. ${r.tip!.explanation}` }));
    playSfx(r.understood ? 'correct' : 'select');
    setNpcTyping(true);
    setTimeout(() => {
      if (!mounted.current) return;
      setNpcTyping(false);
      setState(r.state);
      setRecorderKey((k) => k + 1);
      sayEnglish(r.npc, locale);
      if (r.done) {
        const score = scoreScene(scene, r.state);
        const out = finishScene(scene, { score: score.score, stars: score.stars, speakingSec: speakingSec.current });
        setResult({ score, ...out });
        setTimeout(() => {
          if (!mounted.current) return;
          playSfx('fanfare');
          haptic('success');
          setPhase('result');
        }, 1800);
      }
    }, 650);
  };

  /* ------------------------------ Intro ------------------------------ */
  if (phase === 'intro') {
    return (
      <View style={[ui.screen, { gap: 14 }]}>
        <ScreenHeader title={lang === 'es' ? 'Escena de la isla' : 'Island scene'} onBack={goBack} />
        <Reveal index={0}>
          <Card style={styles.introCard}>
            <View style={styles.introTop}>
              <Badge label={`Isla ${islandN} · ${unit?.title ?? scene.level}`} icon="island" color={THEME.violet} bg={PASTEL.violet} />
              {record ? <Stars count={record.stars} size={16} /> : <Badge label="Nueva" icon="sparkle" color="#8A5E00" bg={PASTEL.butter} />}
            </View>
            <View style={styles.personaRow}>
              <Avatar scene={scene} size={72} />
              <View style={{ flex: 1, gap: 2 }}>
                <View style={styles.titleRow}>
                  <PropGlyph prop={scene.icon} size={22} />
                  <Text style={[styles.sceneTitle, { flex: 1 }]}>{lang === 'es' ? scene.titleEs : scene.title}</Text>
                </View>
                <Text style={styles.personaName}>{scene.persona.name}</Text>
                <Text style={TYPE.footnote}>{lang === 'es' ? scene.persona.roleEs : scene.persona.roleEn}</Text>
              </View>
            </View>
            <Text style={styles.setting}>{lang === 'es' ? scene.settingEs : scene.settingEn}</Text>
            <View style={styles.goalList}>
              <Text style={styles.goalHead}>Tu misión</Text>
              {scene.beats.map((_, i) => (
                <View key={i} style={styles.goalRow}>
                  <View style={styles.goalNum}>
                    <Text style={styles.goalNumText}>{i + 1}</Text>
                  </View>
                  <Text style={styles.goalText}>{goal(i)}</Text>
                </View>
              ))}
            </View>
            <View style={styles.bakiTip}>
              <BakiBuddy config={pet} stage={petStage.stage} size={52} showVoiceDots={false} mood="happy" />
              <Text style={styles.bakiTipText}>
                Habla o escribe en inglés. Si te trabas, toca «¿Qué digo?» y te soplo una idea.
              </Text>
            </View>
            <Button label="Empezar escena" icon="play" onPress={begin} />
          </Card>
        </Reveal>
      </View>
    );
  }

  /* ------------------------------ Modo libre ------------------------------ */
  if (phase === 'free') {
    return (
      <View style={[ui.screen, { gap: 14 }]}>
        <ScreenHeader title={lang === 'es' ? 'Modo libre' : 'Free mode'} subtitle={scene.persona.name} onBack={() => setPhase('result')} />
        <RoleplayChat
          mission={missionFromScene(scene)}
          locale={locale}
          onExit={() => setPhase('result')}
          onFinish={() => {
            playSfx('fanfare');
          }}
        />
      </View>
    );
  }

  /* ------------------------------ Resultado ------------------------------ */
  if (phase === 'result' && result) {
    const { score } = result;
    return (
      <View style={[ui.screen, { gap: 14 }]}>
        <ScreenHeader title={lang === 'es' ? '¡Escena completada!' : 'Scene complete!'} onBack={goBack} />
        <Reveal index={0}>
          <Card style={[styles.resultCard, wide && { flexDirection: 'row', alignItems: 'center' }]}>
            <View style={{ alignItems: 'center', gap: 10, flex: wide ? 1 : undefined }}>
              <BakiBuddy config={pet} stage={petStage.stage} size={96} mood="celebrate" state="celebrate" showVoiceDots={false} />
              <Stars count={score.stars} size={34} animate />
              <Text style={styles.scoreText}>{score.score} / 100</Text>
              <Text style={TYPE.footnote}>
                {score.goalsMet} de {score.goalsTotal} objetivos · +{result.reward.xp} XP · +{result.reward.coins} monedas
              </Text>
            </View>
            <View style={[styles.stamp, wide && { flex: 1 }]}>
              <Avatar scene={scene} size={56} pose="celebrate" />
              <View style={{ flex: 1 }}>
                <Text style={styles.stampLabel}>{result.firstTime ? 'Nuevo sello en tu pasaporte' : result.newStars > 0 ? '¡Mejoraste tu sello!' : 'Sello del pasaporte'}</Text>
                <View style={styles.titleRow}>
                  <PropGlyph prop={scene.icon} size={18} />
                  <Text style={[styles.stampTitle, { flex: 1 }]}>{lang === 'es' ? scene.titleEs : scene.title}</Text>
                </View>
              </View>
            </View>
          </Card>
        </Reveal>

        <Reveal index={1}>
          <Card style={{ gap: 10 }}>
            <Text style={styles.sectionTitle}>Frase para llevarte</Text>
            <PressableScale hapticKind="light" onPress={() => sayEnglish(scene.takeaway.en, locale)} style={styles.takeaway}>
              <FlatIcon name="volume" size={20} color={THEME.violet} />
              <View style={{ flex: 1 }}>
                <Text style={styles.takeawayEn}>{scene.takeaway.en}</Text>
                <Text style={TYPE.footnote}>{scene.takeaway.es}</Text>
              </View>
            </PressableScale>
            {score.usedPhrases.length > 0 ? (
              <View style={{ gap: 6 }}>
                <Text style={TYPE.footnote}>Frases útiles que usaste</Text>
                <View style={styles.chips}>
                  {score.usedPhrases.map((p) => (
                    <Badge key={p} label={p} icon="check" color={THEME.green} bg={PASTEL.mint} />
                  ))}
                </View>
              </View>
            ) : null}
            {score.tips.length > 0 ? (
              <View style={{ gap: 6 }}>
                <Text style={TYPE.footnote}>Para pulir</Text>
                {score.tips.map((t, i) => (
                  <View key={i} style={styles.fixRow}>
                    <Text style={styles.fixWrong}>{t.original}</Text>
                    <FlatIcon name="arrow-right" size={14} color={THEME.ink3} />
                    <Text style={styles.fixRight}>{t.corrected}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={TYPE.footnote}>Sin errores de gramática detectados. ¡Muy bien!</Text>
            )}
          </Card>
        </Reveal>

        <Reveal index={2}>
          <View style={[styles.actions, wide && { flexDirection: 'row' }]}>
            <View style={wide ? { flex: 1 } : undefined}>
              <Button label="Repetir escena" icon="shuffle" variant="secondary" onPress={begin} />
            </View>
            <View style={wide ? { flex: 1 } : undefined}>
              <Button label="Modo libre con IA" icon="sparkle" variant="secondary" onPress={() => setPhase('free')} />
            </View>
            <View style={wide ? { flex: 1 } : undefined}>
              <Button label="Terminar" icon="check" onPress={goBack} />
            </View>
          </View>
        </Reveal>
      </View>
    );
  }

  /* ------------------------------ Conversación ------------------------------ */
  const beat = scene.beats[Math.min(state.beat, scene.beats.length - 1)]!;
  return (
    <View style={[ui.screen, { gap: 12 }]}>
      <View style={styles.playHeader}>
        <PressableScale hapticKind="light" onPress={goBack} accessibilityLabel="Salir" style={styles.closeBtn}>
          <FlatIcon name="close" size={18} color={THEME.ink} />
        </PressableScale>
        <Avatar scene={scene} size={40} />
        <View style={{ flex: 1 }}>
          <Text style={styles.personaName} numberOfLines={1}>{scene.persona.name}</Text>
          <Text style={TYPE.footnote} numberOfLines={1}>{lang === 'es' ? scene.persona.roleEs : scene.persona.roleEn}</Text>
        </View>
        <View style={styles.dots}>
          {scene.beats.map((_, i) => {
            const o = state.outcomes[i];
            const color = o === 'clean' || o === 'retry' ? THEME.green : o === 'skipped' ? THEME.ink4 : i === state.beat ? THEME.violet : THEME.fill2;
            return <View key={i} style={[styles.dot, { backgroundColor: color }]} />;
          })}
        </View>
      </View>

      {!state.done ? (
        <View style={styles.goalBanner}>
          <FlatIcon name="target" size={16} color={THEME.violet} />
          <Text style={styles.goalBannerText}>{goal(state.beat)}</Text>
        </View>
      ) : null}

      <Card style={{ gap: 10 }}>
        {state.lines.map((l, i) => (
          <View key={i} style={{ gap: 4 }}>
            <View style={[styles.bubble, l.role === 'learner' ? styles.learner : styles.npc]}>
              {l.role === 'npc' ? (
                <PressableScale hapticKind="light" onPress={() => sayEnglish(l.text, locale)} accessibilityLabel="Escuchar" style={styles.npcHead}>
                  <Text style={styles.who}>{scene.persona.name}</Text>
                  <FlatIcon name="volume" size={15} color={THEME.violet} />
                </PressableScale>
              ) : null}
              <Text style={[styles.text, l.role === 'learner' && { color: '#FFFFFF' }]}>{l.text}</Text>
            </View>
            {tips[i] ? (
              <View style={styles.tip}>
                <FlatIcon name="bulb" size={14} color={THEME.goldBright} />
                <Text style={styles.tipText}>{tips[i]}</Text>
              </View>
            ) : null}
          </View>
        ))}
        {npcTyping ? (
          <View style={[styles.bubble, styles.npc, { flexDirection: 'row', gap: 4 }]}>
            <Text style={styles.typing}>•••</Text>
          </View>
        ) : null}
      </Card>

      {!state.done ? (
        <>
          <View style={styles.helpRow}>
            <BakiBuddy config={pet} stage={petStage.stage} size={44} showVoiceDots={false} mood={helpOpen ? 'happy' : 'ok'} />
            <PressableScale
              hapticKind="select"
              onPress={() => setHelpOpen((o) => !o)}
              style={[styles.helpBtn, helpOpen && styles.helpBtnOn]}
              accessibilityLabel="¿Qué digo?"
            >
              <FlatIcon name="bulb" size={16} color={helpOpen ? '#FFFFFF' : THEME.violet} />
              <Text style={[styles.helpBtnText, helpOpen && { color: '#FFFFFF' }]}>{helpOpen ? 'Ocultar ideas' : '¿Qué digo?'}</Text>
            </PressableScale>
          </View>
          {helpOpen ? (
            <View style={{ gap: 8 }}>
              {beat.says.map((s) => (
                <View key={s} style={styles.suggestion}>
                  <PressableScale hapticKind="light" onPress={() => sayEnglish(s, locale)} accessibilityLabel="Escuchar" style={styles.suggestIcon}>
                    <FlatIcon name="volume" size={16} color={THEME.violet} />
                  </PressableScale>
                  <Text style={styles.suggestText}>{s}</Text>
                  <PressableScale hapticKind="light" onPress={() => setDraft(s)} style={styles.useBtn}>
                    <Text style={styles.useText}>Usar</Text>
                  </PressableScale>
                </View>
              ))}
              <Text style={TYPE.footnote}>Mejor aún: dilo con tus palabras. Las ideas son solo un empujón.</Text>
            </View>
          ) : null}
          <RecorderPanel
            key={recorderKey}
            locale={locale}
            maxSeconds={45}
            hint="Responde en voz alta"
            onResult={(out) => send(out.transcript, out.typed ? 0 : out.metrics.voicedMs / 1000)}
          />
          <View style={styles.inputRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="O escribe tu respuesta…"
              placeholderTextColor={THEME.ink3}
              style={styles.input}
              onSubmitEditing={() => send(draft)}
              returnKeyType="send"
              editable={!npcTyping}
            />
            <PressableScale
              hapticKind="select"
              onPress={() => send(draft)}
              disabled={!draft.trim() || npcTyping}
              style={[styles.sendBtn, (!draft.trim() || npcTyping) && { opacity: 0.4 }]}
              accessibilityLabel="Enviar"
            >
              <FlatIcon name="arrow-up" size={20} color="#FFFFFF" />
            </PressableScale>
          </View>
        </>
      ) : (
        <View style={styles.finishing}>
          <FlatIcon name="trophy" size={20} color={THEME.goldBright} />
          <Text style={TYPE.headline}>¡Misión cumplida!</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  introCard: { gap: 14 },
  introTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  personaRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  sceneTitle: { fontSize: 20, fontWeight: '900', color: THEME.ink },
  personaName: { fontSize: 15, fontWeight: '800', color: THEME.ink },
  setting: { fontSize: 15.5, lineHeight: 22, color: THEME.ink2 },
  goalList: { gap: 8, backgroundColor: THEME.fill, borderRadius: 16, padding: 14 },
  goalHead: { fontSize: 13, fontWeight: '800', color: THEME.ink3 },
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  goalNum: { width: 26, height: 26, borderRadius: 13, backgroundColor: THEME.violet, alignItems: 'center', justifyContent: 'center' },
  goalNumText: { color: '#FFFFFF', fontWeight: '900', fontSize: 13 },
  goalText: { flex: 1, fontSize: 15, fontWeight: '700', color: THEME.ink },
  bakiTip: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: PASTEL.violet, borderRadius: 16, padding: 10 },
  bakiTipText: { flex: 1, fontSize: 14, lineHeight: 19, color: THEME.ink },
  playHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  closeBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: THEME.fill, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  goalBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: PASTEL.violet, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12 },
  goalBannerText: { flex: 1, fontSize: 15, fontWeight: '800', color: THEME.ink },
  bubble: { borderRadius: 18, paddingVertical: 10, paddingHorizontal: 14, maxWidth: '88%', gap: 4 },
  npc: { backgroundColor: THEME.fill, alignSelf: 'flex-start', borderBottomLeftRadius: 4 },
  learner: { backgroundColor: THEME.blue, alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  npcHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  who: { fontSize: 12, fontWeight: '800', color: THEME.ink2 },
  text: { fontSize: 16, lineHeight: 22, color: THEME.ink },
  typing: { fontSize: 18, letterSpacing: 2, color: THEME.ink3 },
  tip: { flexDirection: 'row', gap: 6, alignSelf: 'flex-end', maxWidth: '88%', backgroundColor: '#FFF8E6', borderRadius: 12, paddingVertical: 6, paddingHorizontal: 10 },
  tipText: { flex: 1, fontSize: 13, lineHeight: 18, color: THEME.ink },
  helpRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  helpBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, borderWidth: 1.5, borderColor: THEME.violet, paddingVertical: 9, paddingHorizontal: 14 },
  helpBtnOn: { backgroundColor: THEME.violet },
  helpBtnText: { fontSize: 14, fontWeight: '800', color: THEME.violet },
  suggestion: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: THEME.surface, borderWidth: 1.5, borderColor: THEME.border, borderRadius: 14, padding: 10 },
  suggestIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: PASTEL.violet, alignItems: 'center', justifyContent: 'center' },
  suggestText: { flex: 1, fontSize: 15, lineHeight: 20, color: THEME.ink },
  useBtn: { borderRadius: 999, backgroundColor: THEME.fill, paddingVertical: 6, paddingHorizontal: 12 },
  useText: { fontSize: 13, fontWeight: '800', color: THEME.ink2 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, borderWidth: 1.5, borderColor: THEME.fill2, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 11, fontSize: 16, color: THEME.ink, backgroundColor: THEME.surface },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: THEME.blue, alignItems: 'center', justifyContent: 'center' },
  finishing: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14 },
  resultCard: { gap: 16, alignItems: 'stretch' },
  scoreText: { fontSize: 28, fontWeight: '900', color: THEME.ink },
  stamp: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: THEME.violet, borderRadius: 16, padding: 12, transform: [{ rotate: '-1.5deg' }], backgroundColor: PASTEL.violet },
  stampLabel: { fontSize: 12, fontWeight: '800', color: THEME.violet },
  stampTitle: { fontSize: 16, fontWeight: '900', color: THEME.ink },
  sectionTitle: { fontSize: 17, fontWeight: '900', color: THEME.ink },
  takeaway: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: PASTEL.violet, borderRadius: 14, padding: 12 },
  takeawayEn: { fontSize: 17, fontWeight: '800', color: THEME.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  fixRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  fixWrong: { fontSize: 15, color: THEME.red, textDecorationLine: 'line-through' },
  fixRight: { fontSize: 15, fontWeight: '800', color: THEME.green },
  actions: { gap: 10 },
});
