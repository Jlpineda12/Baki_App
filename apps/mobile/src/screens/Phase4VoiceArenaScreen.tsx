import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../i18n';
import type { AudioStatus, ClientArenaTurnPayload } from '@lingopulse/shared';
import { BakiBuddy } from '../components/BakiBuddy';
import { FlatIcon, resolveFlatIcon } from '../components/FlatIcons';
import { VoiceEnergyStreamVfx } from '../components/GameVfx';
import { PressableScale } from '../components/motion';
import { useAppState } from '../context/AppStateContext';
import { useOptionalGame } from '../context/GameContext';
import { displayPetName } from '../game/pet';
import { useSpeechCapture } from '../hooks/useSpeechCapture';
import {
  fetchArenaScorecard,
  sendArenaTurn,
  sendArenaVoiceTurn,
  startArenaSession,
} from '../services/api';
import { encodeAudio } from '../services/transcribe';
import { FONTS, THEME } from '../theme/colors';

const NATIVE = Platform.OS !== 'web';

interface ChatMessage {
  id: string;
  speaker: 'agent' | 'learner';
  text: string;
  stage?: string;
  fuelCreditedSec?: number;
}

export function Phase4VoiceArenaScreen() {
  const {
    lesson,
    locale,
    speakWithPip,
    babbleWithPip,
    addVoicedFuelMs,
    markPhaseCompleted,
    setActiveStep,
    setLastScorecard,
    setPipMessage,
  } = useAppState();
  const game = useOptionalGame();

  const { voiceArena } = lesson.publicContent;
  const [sessionState, setSessionState] = useState<ClientArenaTurnPayload | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [spokenDraft, setSpokenDraft] = useState('');
  const [showKeyboard, setShowKeyboard] = useState(false);
  const capture = useSpeechCapture(locale, { transcribe: false });
  const [thinking, setThinking] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const isRecording = capture.state === 'recording';
  const pulse = useRef(new Animated.Value(0)).current;

  const petName = game ? displayPetName(game.pet.name) : 'Baki';

  useEffect(() => {
    if (!isRecording && !thinking) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 750, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
        Animated.timing(pulse, { toValue: 0, duration: 750, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isRecording, thinking, pulse]);

  const runVoiceTurn = async (input: {
    transcript?: string;
    audio?: { audioBase64: string; mimeType: string } | null;
    responseWindowMs?: number;
    voicedMs?: number;
  }) => {
    if (!sessionState || sessionState.isSessionClosed || thinking) return;
    const learnerId = `learner-${Date.now()}`;
    setMessages((prev) => [...prev, { id: learnerId, speaker: 'learner', text: input.transcript?.trim() || '…' }]);
    setSpokenDraft('');
    setThinking(true);
    babbleWithPip('hmm, hm hm?');
    let r: Awaited<ReturnType<typeof sendArenaVoiceTurn>>;
    try {
      r = await sendArenaVoiceTurn({
        sessionId: sessionState.sessionId,
        locale,
        ...input,
        voice: { pitch: 1, rate: game?.pet.voiceRate, character: game?.pet.bakiShape },
      });
    } catch {
      setThinking(false);
      setMessages((prev) => prev.filter((m) => m.id !== learnerId));
      setPipMessage('Se cortó la conexión un momento. Vuelve a intentarlo.');
      return;
    }
    setThinking(false);
    setMessages((prev) => [
      ...prev.map((m) => (m.id === learnerId ? { ...m, text: r.transcript || '[No se entendió el audio]' } : m)),
      {
        id: r.turn.agentTurnId,
        speaker: 'agent' as const,
        text: r.turn.speak,
        stage: r.turn.stage,
        fuelCreditedSec: Math.round(r.turn.creditedFuelMsThisTurn / 1000),
      },
    ]);
    setSessionState(r.turn);
    if (r.turn.creditedFuelMsThisTurn > 0) addVoicedFuelMs(r.turn.creditedFuelMsThisTurn);
    speakWithPip(r.turn.speak, r.speechAudioBase64);
  };

  const handleMic = async () => {
    if (thinking || capture.state === 'processing') return;
    try {
      if (isRecording) {
        const res = await capture.stop();
        const timing = { responseWindowMs: res.metrics.durationMs, voicedMs: res.metrics.voicedMs };
        if (res.transcript) {
          await runVoiceTurn({ transcript: res.transcript, ...timing });
        } else if (res.source) {
          const audio = await encodeAudio(res.source).catch(() => null);
          await runVoiceTurn({ audio, ...timing });
        } else {
          setPipMessage('No escuché nada. Acércate al micrófono e inténtalo otra vez.');
        }
      } else {
        await capture.start();
      }
    } catch {
      setThinking(false);
    }
  };

  const mountedRef = useRef(true);
  useEffect(
    () => () => {
      mountedRef.current = false;
    },
    []
  );

  const initArena = async () => {
    let startPayload: ClientArenaTurnPayload;
    try {
      startPayload = await startArenaSession(locale);
    } catch {
      return;
    }
    if (!mountedRef.current) return;
    setSessionState(startPayload);
    setMessages([
      {
        id: startPayload.agentTurnId,
        speaker: 'agent',
        text: startPayload.speak,
        stage: startPayload.stage,
      },
    ]);
    speakWithPip(startPayload.speak);
    setPipMessage('¡Estás en Voice Arena! Habla natural y resuelve la situación sin pistas.');
  };

  useEffect(() => {
    void initArena();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  const handleSendTurn = async (customTranscript?: string, audioStatus: AudioStatus = 'usable') => {
    if (!sessionState || sessionState.isSessionClosed) return;
    const textToSend = (customTranscript ?? spokenDraft).trim();
    if (audioStatus === 'usable' && !textToSend) return;
    if (audioStatus === 'usable') {
      await runVoiceTurn({ transcript: textToSend });
      return;
    }

    let turnRes: ClientArenaTurnPayload;
    try {
      turnRes = await sendArenaTurn({
        sessionId: sessionState.sessionId,
        locale,
        transcript: textToSend,
        audioStatus,
      });
    } catch {
      return;
    }
    setSessionState(turnRes);
    if (turnRes.creditedFuelMsThisTurn > 0) addVoicedFuelMs(turnRes.creditedFuelMsThisTurn);
    setMessages((prev) => [
      ...prev,
      {
        id: turnRes.agentTurnId,
        speaker: 'agent',
        text: turnRes.speak,
        stage: turnRes.stage,
        fuelCreditedSec: Math.round(turnRes.creditedFuelMsThisTurn / 1000),
      },
    ]);
    speakWithPip(turnRes.speak);
  };

  const handleFinishAndEvaluate = async () => {
    if (!sessionState || finishing) return;
    setFinishing(true);
    let scorecard: Awaited<ReturnType<typeof fetchArenaScorecard>>;
    try {
      scorecard = await fetchArenaScorecard({
        sessionId: sessionState.sessionId,
        locale,
      });
    } catch {
      setFinishing(false);
      setPipMessage('No pude calcular tu Scorecard. Inténtalo de nuevo.');
      return;
    }
    setFinishing(false);
    setLastScorecard(scorecard);
    markPhaseCompleted('voice');
    setActiveStep('scorecard');
    setPipMessage('¡Arena completada! Revisa tu Scorecard con tu progreso.');
  };

  const remainingSeconds = sessionState ? Math.round(sessionState.remainingBudgetMs / 1000) : 75;
  const turnsUsed = sessionState?.learnerTurnsUsed ?? 0;
  const maxTurns = sessionState?.maxLearnerTurns ?? 6;
  const liveStatusText = isRecording
    ? 'Escuchando tu voz…'
    : thinking
      ? `${petName} está respondiendo…`
      : sessionState?.isSessionClosed
        ? 'Escena completada'
        : 'Tu turno · Habla con naturalidad';

  return (
    <View style={styles.stage}>
      {/* Cabecera limpia de la escena (estilo videollamada Duolingo × Baki) */}
      <View style={styles.heroStage}>
        <View style={styles.heroMetaRow}>
          <View style={styles.turnPill}>
            <FlatIcon name="chat" size={13} color="#6D4AFF" />
            <Text style={styles.turnPillText}>
              Turno {turnsUsed}/{maxTurns}
            </Text>
          </View>
          <View style={[styles.timerPill, remainingSeconds <= 15 && styles.timerPillUrgent]}>
            <FlatIcon name="clock" size={13} color={remainingSeconds <= 15 ? '#D9304E' : '#181920'} />
            <Text style={[styles.timerText, remainingSeconds <= 15 && { color: '#D9304E' }]}>
              {remainingSeconds}s
            </Text>
          </View>
        </View>

        <View style={styles.avatarCenter}>
          <Animated.View
            style={[
              styles.avatarPulseRing,
              {
                opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.55] }),
                transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] }) }],
                borderColor: isRecording ? '#E63956' : '#6D4AFF',
              },
            ]}
          />
          <View style={[styles.avatarCircle, isRecording && styles.avatarCircleLive]}>
            {game ? (
              <BakiBuddy
                config={game.pet}
                stage={game.petStage.stage}
                mood="happy"
                state={isRecording ? 'listening' : thinking ? 'thinking' : 'idle'}
                size={84}
                showVoiceDots={false}
              />
            ) : (
              <FlatIcon name="mic" size={34} color="#6D4AFF" />
            )}
          </View>
        </View>

        <View style={styles.heroTextBlock}>
          <Text style={styles.sceneTitle}>{voiceArena.interlocutorTitle}</Text>
          <Text style={styles.sceneBrief}>{voiceArena.briefingEs}</Text>
          <View style={[styles.statusBadge, isRecording && styles.statusBadgeLive]}>
            <View style={[styles.statusDot, isRecording && { backgroundColor: '#E63956' }]} />
            <Text style={[styles.statusBadgeText, isRecording && { color: '#B81F3D' }]}>
              {liveStatusText}
            </Text>
          </View>
        </View>
      </View>

      {/* Conversación limpia estilo burbujas Duolingo */}
      <View style={styles.chatArea}>
        {messages.map((m) => {
          const isAgent = m.speaker === 'agent';
          return (
            <View
              key={m.id}
              style={[
                styles.bubbleRow,
                isAgent ? styles.bubbleRowAgent : styles.bubbleRowLearner,
              ]}
            >
              <View style={[styles.bubble, isAgent ? styles.agentBubble : styles.learnerBubble]}>
                {isAgent ? (
                  <PressableScale
                    onPress={() => speakWithPip(m.text)}
                    hapticKind="light"
                    accessibilityLabel="Repetir audio"
                    style={styles.bubblePlayBtn}
                  >
                    <FlatIcon name="volume" size={16} color="#1D6EF2" />
                  </PressableScale>
                ) : null}
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.bubbleSpeaker, !isAgent && { color: 'rgba(255,255,255,0.78)' }]}>
                    {isAgent ? 'Jordan' : 'Tú'}
                  </Text>
                  <Text style={[styles.bubbleText, !isAgent && { color: '#FFFFFF' }]}>{m.text}</Text>
                </View>
              </View>
            </View>
          );
        })}
      </View>

      {/* Panel ergonómico de voz (botón grande de micrófono + opción de escribir plegable) */}
      {!sessionState?.isSessionClosed ? (
        <View style={styles.dock}>
          <VoiceEnergyStreamVfx
            active={isRecording}
            petName={petName}
            petColor={game?.pet.bodyColor ?? '#6D4AFF'}
          />

          {isRecording && capture.liveTranscript ? (
            <View style={styles.liveTranscriptBox}>
              <Text style={styles.liveTranscriptText}>“{capture.liveTranscript}”</Text>
            </View>
          ) : null}

          <View style={styles.micHeroWrap}>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={isRecording ? 'Detener y enviar' : 'Hablar en inglés'}
              onPress={handleMic}
              disabled={!capture.support.recording || capture.state === 'processing' || thinking}
              scaleTo={0.95}
              style={[
                styles.micHeroBtn,
                isRecording && styles.micHeroBtnRecording,
                (!capture.support.recording || thinking) && { opacity: 0.45 },
              ]}
            >
              <FlatIcon name={isRecording ? 'stop' : 'mic'} size={28} color="#FFFFFF" />
              <Text style={styles.micHeroText}>
                {isRecording ? 'Toca para enviar' : 'Toca para hablar'}
              </Text>
            </PressableScale>

            <PressableScale
              onPress={() => setShowKeyboard((v) => !v)}
              hapticKind="light"
              style={styles.keyboardToggle}
            >
              <FlatIcon name="pen" size={14} color="#5B5870" />
              <Text style={styles.keyboardToggleText}>
                {showKeyboard ? 'Ocultar teclado' : 'Prefiero escribir'}
              </Text>
            </PressableScale>
          </View>

          {capture.error ? <Text style={styles.errorText}>{capture.error}</Text> : null}

          {showKeyboard ? (
            <View style={styles.textComposerRow}>
              <TextInput
                value={spokenDraft}
                onChangeText={setSpokenDraft}
                editable={!isRecording && !thinking}
                placeholder="Write your reply in English…"
                placeholderTextColor="#9A96AB"
                style={styles.textComposerInput}
                onSubmitEditing={() => void handleSendTurn()}
              />
              <PressableScale
                onPress={() => void handleSendTurn()}
                disabled={!spokenDraft.trim() || thinking}
                style={[styles.sendBtn, (!spokenDraft.trim() || thinking) && { opacity: 0.4 }]}
              >
                <FlatIcon name="arrow-right" size={18} color="#FFFFFF" />
              </PressableScale>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Acciones finales limpias */}
      <View style={styles.footerRow}>
        <PressableScale
          onPress={initArena}
          hapticKind="light"
          style={styles.resetBtn}
        >
          <FlatIcon name={resolveFlatIcon('refresh')} size={16} color={THEME.ink2} />
          <Text style={styles.resetBtnText}>Reiniciar</Text>
        </PressableScale>

        <PressableScale
          onPress={handleFinishAndEvaluate}
          disabled={finishing || turnsUsed === 0}
          scaleTo={0.97}
          style={[
            styles.finishBtn,
            (finishing || turnsUsed === 0) && { opacity: 0.45 },
          ]}
        >
          <Text style={styles.finishBtnText}>
            {finishing
              ? 'Evaluando…'
              : sessionState?.isSessionClosed
                ? 'Ver mi Scorecard →'
                : 'Finalizar y evaluar →'}
          </Text>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: '100%',
    paddingHorizontal: 18,
    gap: 18,
  },
  heroStage: {
    backgroundColor: '#FAF9FC',
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: '#ECE9F4',
    padding: 20,
    gap: 14,
    alignItems: 'center',
  },
  heroMetaRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  turnPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E7E4F0',
  },
  turnPillText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: THEME.ink,
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E7E4F0',
  },
  timerPillUrgent: {
    backgroundColor: '#FFE8EC',
    borderColor: '#F5A5B5',
  },
  timerText: {
    fontSize: 12.5,
    fontWeight: '900',
    color: THEME.ink,
    fontVariant: ['tabular-nums'],
  },
  avatarCenter: {
    width: 116,
    height: 116,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarPulseRing: {
    position: 'absolute',
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 3,
  },
  avatarCircle: {
    width: 98,
    height: 98,
    borderRadius: 49,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E7E4F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCircleLive: {
    borderColor: '#E63956',
    backgroundColor: '#FFF5F7',
  },
  heroTextBlock: {
    alignItems: 'center',
    gap: 6,
    maxWidth: 560,
  },
  sceneTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    color: THEME.ink,
    textAlign: 'center',
  },
  sceneBrief: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    color: THEME.ink2,
    textAlign: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7E4F0',
    marginTop: 4,
  },
  statusBadgeLive: {
    backgroundColor: '#FFE8EC',
    borderColor: '#F6AAB8',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#17A366',
  },
  statusBadgeText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: THEME.ink,
  },

  /* Chat bubbles */
  chatArea: {
    gap: 10,
  },
  bubbleRow: {
    flexDirection: 'row',
  },
  bubbleRowAgent: {
    justifyContent: 'flex-start',
    paddingRight: 28,
  },
  bubbleRowLearner: {
    justifyContent: 'flex-end',
    paddingLeft: 28,
  },
  bubble: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 13,
    maxWidth: '100%',
  },
  agentBubble: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E7E4F0',
  },
  learnerBubble: {
    backgroundColor: '#1D6EF2',
    borderBottomWidth: 3,
    borderBottomColor: '#1354BF',
  },
  bubblePlayBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#EAF3FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  bubbleSpeaker: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: '#7B7791',
  },
  bubbleText: {
    fontSize: 15.5,
    lineHeight: 22,
    fontWeight: '700',
    color: THEME.ink,
  },

  /* Mic dock */
  dock: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#ECE9F4',
    padding: 18,
    gap: 14,
  },
  liveTranscriptBox: {
    backgroundColor: '#F5F3FB',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  liveTranscriptText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: THEME.ink,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  micHeroWrap: {
    alignItems: 'center',
    gap: 12,
  },
  micHeroBtn: {
    width: '100%',
    maxWidth: 340,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#6D4AFF',
    borderBottomWidth: 5,
    borderBottomColor: '#4F2ED8',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 999,
  },
  micHeroBtnRecording: {
    backgroundColor: '#E63956',
    borderBottomColor: '#B31C37',
  },
  micHeroText: {
    fontFamily: FONTS.displayBold,
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  keyboardToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F5F4F8',
  },
  keyboardToggleText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#5B5870',
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#D9304E',
    textAlign: 'center',
  },
  textComposerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  textComposerInput: {
    flex: 1,
    backgroundColor: '#FAF9FC',
    borderWidth: 1.5,
    borderColor: '#E2DFEC',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: '600',
    color: THEME.ink,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: '#1D6EF2',
    borderBottomWidth: 3.5,
    borderBottomColor: '#1250B8',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Footer */
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 4,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E5E2EE',
    borderBottomWidth: 3.5,
    borderBottomColor: '#D5D1E3',
  },
  resetBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.ink2,
  },
  finishBtn: {
    flex: 1,
    backgroundColor: '#17A366',
    borderBottomWidth: 4,
    borderBottomColor: '#0E7A4B',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishBtnText: {
    fontFamily: FONTS.displayBold,
    fontSize: 15.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
