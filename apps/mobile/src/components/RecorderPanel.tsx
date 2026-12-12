import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../i18n';
import Svg, { Circle } from 'react-native-svg';
import type { SupportedLocale } from '@lingopulse/shared';
import { useOptionalGame } from '../context/GameContext';
import {
  estimatedMetricsFromText,
  useSpeechCapture,
  type CaptureResult,
} from '../hooks/useSpeechCapture';
import { stopAllAudio } from '../services/neuralTts';
import { THEME, TYPE } from '../theme/colors';
import { BakiBuddy, VoiceDots } from './BakiBuddy';
import { FlatIcon } from './FlatIcons';
import { VoiceEnergyStreamVfx } from './GameVfx';
import { haptic, PressableScale, PulseRings } from './motion';
import { Button, Muted, ui } from './ui';

export interface RecorderOutput extends CaptureResult {
  typed: boolean;
}

function fmt(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const MIC = 92;
const RING = MIC + 22;

export function RecorderPanel({
  locale,
  targetSeconds,
  maxSeconds,
  onResult,
  hint = 'Toca el micrófono y habla en inglés',
  onRecordingChange,
  referenceText,
}: {
  locale: SupportedLocale;
  targetSeconds?: number;
  /** Límite máximo de grabación en segundos para proteger cuota de IA y evitar audios accidentales. */
  maxSeconds?: number;
  onResult: (out: RecorderOutput) => void;
  hint?: string;
  onRecordingChange?: (recording: boolean) => void;
  /** Frase que se debe leer: activa la evaluación de pronunciación contra ella. */
  referenceText?: string;
}) {
  const capture = useSpeechCapture(locale, { referenceText });
  const game = useOptionalGame();
  const [typed, setTyped] = useState('');
  const [typing, setTyping] = useState(false);
  const [silentNotice, setSilentNotice] = useState(false);
  const hardMaxSec = maxSeconds ?? Math.min(90, Math.max(35, (targetSeconds ?? 60) + 15));

  useEffect(() => {
    onRecordingChange?.(capture.state === 'recording');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [capture.state]);

  const recording = capture.state === 'recording';
  const processing = capture.state === 'processing';

  const finishRecording = async () => {
    haptic('medium');
    const res = await capture.stop();
    if (res.silent) {
      haptic('error');
      setSilentNotice(true);
      return;
    }
    setSilentNotice(false);
    onResult({ ...res, typed: false });
  };

  // Auto-detiene la grabación al alcanzar el límite máximo para que nunca se desperdicie cuota ni se pierda el audio.
  useEffect(() => {
    if (recording && capture.elapsedMs >= hardMaxSec * 1000) {
      void finishRecording();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recording, capture.elapsedMs, hardMaxSec]);

  const toggle = async () => {
    if (recording) {
      await finishRecording();
    } else {
      setSilentNotice(false);
      const ok = await capture.start();
      if (ok) haptic('success');
    }
  };

  if (typing || !capture.support.recording) {
    return (
      <View style={{ gap: 10 }}>
        <Muted>
          {!capture.support.recording && Platform.OS === 'web' && !capture.support.secureContext
            ? 'El micrófono del navegador solo funciona con https:// o en localhost. Mientras tanto, di tu respuesta en voz alta y escríbela.'
            : 'Modo texto: escribe lo que dirías en voz alta.'}
        </Muted>
        <TextInput
          value={typed}
          onChangeText={setTyped}
          multiline
          placeholder="Type what you said…"
          placeholderTextColor={THEME.ink3}
          style={ui.input}
        />
        <View style={ui.row}>
          <Button
            label="Analizar"
            icon="sparkles"
            disabled={typed.trim().split(/\s+/).length < 3}
            onPress={() =>
              onResult({
                transcript: typed.trim(),
                audioUrl: null,
                metrics: estimatedMetricsFromText(typed),
                pronunciation: null,
                review: null,
                typed: true,
              })
            }
            style={{ flex: 1 }}
          />
          {capture.support.recording ? (
            <Button label="Micrófono" icon="mic" variant="secondary" onPress={() => setTyping(false)} />
          ) : null}
        </View>
      </View>
    );
  }

  const progress = targetSeconds ? Math.min(1, capture.elapsedMs / (targetSeconds * 1000)) : 0;
  const radius = RING / 2 - 3;
  const circumference = 2 * Math.PI * radius;

  return (
    <View style={styles.wrap}>
      {/* Presencia viva de Baki + dots reactivos estilo OpenAI Voice Mode */}
      <View style={styles.voiceHero}>
        <BakiBuddy
          config={game?.pet}
          state={processing ? 'thinking' : recording ? 'listening' : 'idle'}
          mood={recording ? 'happy' : 'happy'}
          level={capture.level}
          size={86}
          showVoiceDots={recording || processing}
        />
        <VoiceDots
          mode={processing ? 'thinking' : recording ? 'listening' : 'idle'}
          level={capture.level}
          color={recording ? THEME.red : THEME.violet}
          size={11}
          gap={9}
        />
      </View>

      <View style={{ width: RING, height: RING, alignItems: 'center', justifyContent: 'center' }}>
        <PulseRings active={recording} color={THEME.red} size={MIC} />
        {targetSeconds ? (
          <Svg width={RING} height={RING} style={StyleSheet.absoluteFill}>
            <Circle cx={RING / 2} cy={RING / 2} r={radius} stroke={THEME.fill2} strokeWidth={4} fill="none" />
            {progress > 0 ? (
              <Circle
                cx={RING / 2}
                cy={RING / 2}
                r={radius}
                stroke={progress >= 1 ? THEME.green : THEME.ink}
                strokeWidth={4}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={`${circumference} ${circumference}`}
                strokeDashoffset={circumference * (1 - progress)}
                transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
              />
            ) : null}
          </Svg>
        ) : null}
        <PressableScale
          onPress={toggle}
          disabled={processing}
          scaleTo={0.92}
          hapticKind={null}
          accessibilityLabel={recording ? 'Detener grabación' : 'Empezar a grabar'}
          style={[styles.mic, { backgroundColor: recording ? THEME.red : THEME.violet }]}
        >
          <View style={styles.micFill}>
            <FlatIcon name={processing ? 'hourglass' : recording ? 'stop' : 'mic'} size={recording ? 30 : 34} color="#FFFFFF" />
          </View>
        </PressableScale>
      </View>

      <Text style={styles.timer}>
        {fmt(capture.elapsedMs)}
        {targetSeconds ? <Text style={styles.timerTarget}>  /  {fmt(targetSeconds * 1000)}</Text> : null}
      </Text>
      <Text style={styles.hint}>
        {processing
          ? Platform.OS === 'web'
            ? 'Analizando tu audio…'
            : 'La IA está escuchando tu audio (puede tardar unos 20 s)…'
          : recording
            ? 'Te escucho… toca para terminar'
            : hint}
      </Text>

      <VoiceEnergyStreamVfx
        active={recording}
        petName={game?.pet.name ?? 'Baki'}
        petColor={game?.pet.bodyColor ?? '#5B3624'}
      />

      {capture.support.liveTranscript && (recording || capture.liveTranscript) ? (
        <View style={styles.live}>
          <Text style={TYPE.caption}>Transcripción en vivo</Text>
          <Text style={styles.liveText}>{capture.liveTranscript || '…'}</Text>
        </View>
      ) : null}

      {silentNotice && !recording ? (
        <View style={styles.errorBox}>
          <FlatIcon name="mic-off" size={18} color={THEME.red} />
          <Text style={styles.error}>
            No se escuchó tu voz. Revisa que el micrófono no esté tapado, acércate un poco y vuelve a intentarlo.{' '}
            {Platform.OS === 'web'
              ? 'Confirma que el permiso del micrófono esté activado en tu navegador.'
              : 'En Ajustes de tu teléfono confirma que el micrófono esté permitido.'}
          </Text>
        </View>
      ) : null}

      {capture.error ? (
        <View style={styles.errorBox}>
          <FlatIcon name="alert" size={16} color={THEME.red} />
          <Text style={styles.error}>{capture.error}</Text>
        </View>
      ) : null}

      {/* Solo permite modo texto si este dispositivo realmente no tiene micrófono (evita saltarse Speaking). */}
      {!recording && !processing && !capture.support.recording ? (
        <Pressable
          onPress={() => {
            stopAllAudio();
            setTyping(true);
          }}
          hitSlop={8}
        >
          <Text style={styles.typeLink}>Prefiero escribir</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 14, paddingVertical: 8 },
  voiceHero: { alignItems: 'center', gap: 6, marginBottom: 2 },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 50 },
  bar: { width: 4, borderRadius: 2 },
  mic: { width: MIC, height: MIC, borderRadius: MIC / 2 },
  micFill: { flex: 1, borderRadius: MIC / 2, alignItems: 'center', justifyContent: 'center' },
  timer: { fontSize: 28, fontWeight: '600', color: THEME.ink, fontVariant: ['tabular-nums'], letterSpacing: -0.5 },
  timerTarget: { fontSize: 15, fontWeight: '500', color: THEME.ink3 },
  hint: { ...TYPE.footnote, textAlign: 'center' },
  live: { alignSelf: 'stretch', backgroundColor: THEME.fill, borderRadius: 16, padding: 14, gap: 6 },
  liveText: { ...TYPE.callout },
  errorBox: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'flex-start',
    backgroundColor: '#FFF3F5',
    padding: 10,
    borderRadius: 12,
    alignSelf: 'stretch',
  },
  error: { flex: 1, fontSize: 13, color: THEME.red, lineHeight: 18 },
  typeLink: { fontSize: 13, color: THEME.blue, fontWeight: '500' },
});
