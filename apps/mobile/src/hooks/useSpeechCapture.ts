import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import {
  AudioModule,
  AudioQuality,
  createAudioPlayer,
  IOSOutputFormat,
  type AudioPlayer,
  type AudioRecorder,
  type RecordingOptions,
} from 'expo-audio';
import type { PronunciationReport, SpeechAudioMetrics, SupportedLocale } from '@lingopulse/shared';
import { File, Paths } from 'expo-file-system';
import { registerExternalAudioStopper, stopAllAudio } from '../services/neuralTts';
import { suspendSfx } from '../services/sfx';
import { reviewRecording, transcribeRecording, type PronunciationReview, type ServerTranscript } from '../services/transcribe';
import {
  floatTo16k,
  int16To16k,
  isLiveAssessmentAvailable,
  LIVE_SAMPLE_RATE,
  openLiveAssessment,
  rmsLevel,
  wavFromPcm,
  type LiveSession,
} from '../services/liveAssessment';
import { ensureAiConsent } from '../services/aiConsent';
import { isServerReachable } from '../services/serverStatus';

/**
 * Captura de voz para práctica, en web y en el teléfono:
 *
 *  Web (Chrome/Edge/Safari):
 *   - Grabación (MediaRecorder) para reescucharte.
 *   - Transcripción en vivo con el reconocedor del navegador (Web Speech API).
 *   - Análisis acústico con Web Audio (RMS por fotograma).
 *  iOS/Android (Expo Go):
 *   - Grabación con expo-audio y medición de volumen en vivo (metering en dB).
 *   - Transcripción al terminar enviando el audio al backend (Deepgram) si está
 *     configurado; si no, el usuario reescucha y escribe/corrige lo que dijo.
 *
 * En ambos casos se calculan las mismas métricas: tiempo con voz, pausas y volumen.
 */

export interface CaptureResult {
  transcript: string;
  audioUrl: string | null;
  metrics: SpeechAudioMetrics;
  /** Evaluación de pronunciación del servidor (Azure o Gemini), si está activa. */
  pronunciation: PronunciationReport | null;
  /** No se detectó voz en la grabación. */
  silent?: boolean;
  /** Revisión con IA que llega después (~20 s) para afinar pronunciación y transcripción. */
  review?: Promise<PronunciationReview | null> | null;
  /** Grabación sin transcribir (con `transcribe: false`), para enviarla en un solo viaje. */
  source?: string | Blob | null;
}

type CaptureState = 'idle' | 'recording' | 'processing';

const PAUSE_MS = 700;
const IS_WEB = Platform.OS === 'web';
/**
 * Se sigue grabando un instante después de tocar "detener": la gente suele tocar el botón
 * mientras termina la última palabra y esa sílaba se perdía.
 */
const TAIL_MS = 450;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Grabación para voz: AAC mono a 22 kHz (~0,5 MB por minuto). El preset HIGH_QUALITY graba en estéreo
 * a 44 kHz y en el iPhone llegaba sin comprimir (~10 MB/min): 2 minutos superaban el límite del servidor.
 */
const SPEECH_RECORDING: RecordingOptions = {
  extension: '.m4a',
  sampleRate: 22050,
  numberOfChannels: 1,
  bitRate: 64000,
  isMeteringEnabled: true,
  android: { outputFormat: 'mpeg4', audioEncoder: 'aac' },
  ios: {
    outputFormat: IOSOutputFormat.MPEG4AAC,
    audioQuality: AudioQuality.HIGH,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: { mimeType: 'audio/webm', bitsPerSecond: 64000 },
};

/** Detector simple de actividad de voz (umbral adaptativo al ruido de fondo). */
class VoiceActivity {
  frames = 0;
  voicedMs = 0;
  levelSum = 0;
  noiseFloor = 0.012;
  firstVoiceAt: number | null = null;
  lastVoiceAt: number | null = null;
  silenceStart: number | null = null;
  pauses: number[] = [];
  private calibration: number[] = [];
  private lastAt: number | null = null;

  push(amplitude: number, now: number) {
    const frameMs = this.lastAt === null ? 50 : Math.min(250, now - this.lastAt);
    this.lastAt = now;
    this.frames++;
    this.levelSum += amplitude;
    if (this.calibration.length < 8) {
      this.calibration.push(amplitude);
      if (this.calibration.length === 8) {
        const sorted = [...this.calibration].sort((a, b) => a - b);
        this.noiseFloor = Math.max(0.012, (sorted[3] ?? 0.01) * 2.2);
      }
    }
    if (amplitude > this.noiseFloor) {
      this.voicedMs += frameMs;
      if (this.firstVoiceAt === null) this.firstVoiceAt = now;
      if (this.silenceStart !== null && this.lastVoiceAt !== null) {
        const gap = now - this.silenceStart;
        if (gap >= PAUSE_MS) this.pauses.push(gap);
      }
      this.silenceStart = null;
      this.lastVoiceAt = now;
    } else if (this.silenceStart === null) {
      this.silenceStart = now;
    }
  }

  metrics(startedAt: number, endedAt: number, confidence: number | null): SpeechAudioMetrics {
    const durationMs =
      this.firstVoiceAt !== null && this.lastVoiceAt !== null
        ? Math.max(1000, this.lastVoiceAt - this.firstVoiceAt + 300)
        : endedAt - startedAt;
    return {
      durationMs,
      voicedMs: Math.round(this.voicedMs),
      pauseCount: this.pauses.length,
      longestPauseMs: this.pauses.length ? Math.max(...this.pauses) : 0,
      recognitionConfidence: confidence,
      averageLevel: this.frames ? Math.min(1, (this.levelSum / this.frames) * 6) : 0,
    };
  }
}

interface MinimalRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: any) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: any) => void) | null;
}

function getRecognitionCtor(): (new () => MinimalRecognition) | null {
  if (!IS_WEB || typeof window === 'undefined') return null;
  const w = window as any;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function getCaptureSupport() {
  if (!IS_WEB) {
    return { recording: true, recognition: false, liveTranscript: false, secureContext: true };
  }
  const secure = typeof window !== 'undefined' ? window.isSecureContext !== false : true;
  return {
    recording:
      secure &&
      typeof navigator !== 'undefined' &&
      !!navigator.mediaDevices?.getUserMedia &&
      typeof MediaRecorder !== 'undefined',
    recognition: !!getRecognitionCtor(),
    liveTranscript: !!getRecognitionCtor(),
    secureContext: secure,
  };
}

export function useSpeechCapture(
  locale: SupportedLocale,
  options: {
    referenceText?: string;
    /**
     * false = no transcribir al detener (la conversación de la Voice Arena manda el audio junto
     * con el turno para responder más rápido). En web se devuelve igualmente el texto en vivo.
     */
    transcribe?: boolean;
  } = {}
) {
  // La frase de referencia puede cambiar entre grabaciones: se lee al detener.
  const referenceRef = useRef(options.referenceText);
  referenceRef.current = options.referenceText;
  const transcribeRef = useRef(options.transcribe ?? true);
  transcribeRef.current = options.transcribe ?? true;
  const [state, setState] = useState<CaptureState>('idle');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [level, setLevel] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const support = getCaptureSupport();

  const r = useRef<{
    vad: VoiceActivity;
    startedAt: number;
    active: boolean;
    // web
    stream: MediaStream | null;
    recorder: MediaRecorder | null;
    chunks: Blob[];
    audioCtx: AudioContext | null;
    timer: ReturnType<typeof setInterval> | null;
    recognition: MinimalRecognition | null;
    finals: string[];
    confidences: number[];
    interim: string;
    // nativo
    nativeRec: AudioRecorder | null;
    /** Micrófono nativo en PCM (evaluación en vivo): reemplaza a la grabadora. */
    nativeStream: { stop: () => void; release?: () => void } | null;
    streamSub: { remove: () => void } | null;
    pcm: Int16Array[];
    // evaluación en vivo (Azure por WebSocket)
    live: LiveSession | null;
    processor: ScriptProcessorNode | null;
  }>({
    vad: new VoiceActivity(),
    startedAt: 0,
    active: false,
    stream: null,
    recorder: null,
    chunks: [],
    audioCtx: null,
    timer: null,
    recognition: null,
    finals: [],
    confidences: [],
    interim: '',
    nativeRec: null,
    nativeStream: null,
    streamSub: null,
    pcm: [],
    live: null,
    processor: null,
  });

  const cleanupWeb = useCallback(() => {
    const c = r.current;
    c.active = false;
    if (c.timer) clearInterval(c.timer);
    c.timer = null;
    try {
      c.recognition?.abort();
    } catch {
      // ignore
    }
    c.recognition = null;
    if (c.processor) c.processor.onaudioprocess = null;
    c.processor?.disconnect();
    c.processor = null;
    c.stream?.getTracks().forEach((t) => t.stop());
    c.stream = null;
    c.audioCtx?.close().catch(() => undefined);
    c.audioCtx = null;
  }, []);

  /** Apaga el micrófono PCM nativo (si estaba abierto). */
  const stopNativeStream = useCallback(() => {
    const c = r.current;
    c.streamSub?.remove();
    c.streamSub = null;
    try {
      c.nativeStream?.stop();
      c.nativeStream?.release?.();
    } catch {
      // ignore
    }
    c.nativeStream = null;
  }, []);

  useEffect(
    () => () => {
      cleanupWeb();
      r.current.nativeRec?.stop().catch(() => undefined);
      stopNativeStream();
      r.current.live?.cancel();
      r.current.live = null;
      suspendSfx(false);
    },
    [cleanupWeb, stopNativeStream]
  );

  // Se pregunta pronto si el servidor tiene evaluación en vivo, para no esperar al tocar "grabar".
  useEffect(() => {
    if (options.transcribe !== false) void isLiveAssessmentAvailable();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Abre la evaluación en vivo si el servidor la ofrece (solo cuando se transcribe al detener).
   * Las palabras que Azure va entendiendo aparecen en `liveTranscript`.
   */
  const openLive = async (): Promise<LiveSession | null> => {
    if (!transcribeRef.current) return null;
    if (!(await isServerReachable()) || !(await isLiveAssessmentAvailable())) return null;
    if (!(await ensureAiConsent())) return null;
    return openLiveAssessment({
      locale,
      referenceText: referenceRef.current,
      onPartial: (text) => {
        if (r.current.active) setLiveTranscript(text);
      },
    });
  };

  /* ------------------------------ Inicio ------------------------------ */

  /**
   * Micrófono nativo en PCM 16 kHz: cada ~100 ms el trozo va a Azure por el WebSocket y se guarda
   * para armar el WAV (reproducir la grabación o subirla si el vivo falla).
   */
  const startNativeStream = async (live: LiveSession): Promise<boolean> => {
    const c = r.current;
    try {
      const perm = await AudioModule.requestRecordingPermissionsAsync();
      if (!perm.granted) {
        setError('Necesito permiso del micrófono. Actívalo en Ajustes > Expo Go > Micrófono.');
        return false;
      }
      suspendSfx(true);
      stopAllAudio();
      await AudioModule.setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      const stream = new AudioModule.AudioStream({ sampleRate: LIVE_SAMPLE_RATE, channels: 1, encoding: 'int16' });
      c.pcm = [];
      c.live = live;
      // Sin mirar `active`: la cola de 450 ms tras tocar "detener" también se graba (stop quita el listener).
      c.streamSub = stream.addListener('audioStreamBuffer', (buffer) => {
        const pcm = int16To16k(buffer.data, buffer.sampleRate || LIVE_SAMPLE_RATE, buffer.channels || 1);
        c.pcm.push(pcm);
        c.live?.send(pcm);
        const amp = rmsLevel(pcm);
        const now = Date.now();
        c.vad.push(amp, now);
        setLevel(Math.min(1, amp * 6));
        setElapsedMs(now - c.startedAt);
      });
      c.nativeStream = stream as unknown as { stop: () => void; release?: () => void };
      await stream.start();
      return true;
    } catch {
      stopNativeStream();
      c.live = null;
      live.cancel();
      suspendSfx(false);
      return false;
    }
  };

  const startNative = async (): Promise<boolean> => {
    const c = r.current;
    // Evaluación en vivo si el servidor la ofrece y esta versión de la app trae el micrófono PCM.
    if (typeof (AudioModule as { AudioStream?: unknown }).AudioStream === 'function') {
      const live = await openLive().catch(() => null);
      if (live) {
        if (await startNativeStream(live)) return true;
        // Si el micrófono PCM no arrancó, se sigue con la grabadora de siempre.
      }
    }
    try {
      const perm = await AudioModule.requestRecordingPermissionsAsync();
      if (!perm.granted) {
        setError('Necesito permiso del micrófono. Actívalo en Ajustes > Expo Go > Micrófono.');
        return false;
      }
      // Silencio total antes de abrir el micrófono: efectos y voz de la mascota pueden interrumpir la grabación en iOS.
      suspendSfx(true);
      stopAllAudio();
      await AudioModule.setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      const recorder = new AudioModule.AudioRecorder(SPEECH_RECORDING);
      await recorder.prepareToRecordAsync();
      recorder.record();
      c.nativeRec = recorder;
      // Medidor en vivo: dB → amplitud lineal (misma escala que el RMS de la web) para el VAD y la onda.
      c.timer = setInterval(() => {
        const db = recorder.getStatus().metering ?? -160;
        const amp = Math.pow(10, Math.max(-160, Math.min(0, db)) / 20);
        const now = Date.now();
        c.vad.push(amp, now);
        setLevel(Math.min(1, amp * 6));
        setElapsedMs(now - c.startedAt);
      }, 80);
      return true;
    } catch {
      suspendSfx(false);
      setError('No pude iniciar la grabación. Cierra otras apps que usen el micrófono e inténtalo de nuevo.');
      return false;
    }
  };

  const pickBestWebMimeType = (): string | undefined => {
    if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return undefined;
    const candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4;codecs=mp4a.40.2',
      'audio/mp4',
      'audio/ogg;codecs=opus',
    ];
    return candidates.find((m) => MediaRecorder.isTypeSupported(m));
  };

  const startWeb = async (): Promise<boolean> => {
    const c = r.current;
    if (!support.secureContext) {
      setError('El micrófono solo funciona en una conexión segura https://. Abre Baki desde el enlace oficial.');
      return false;
    }
    // Silencio total inmediato antes de abrir el micrófono (evita eco de la voz de Baki en tu grabación)
    stopAllAudio();
    suspendSfx(true);
    try {
      try {
        c.stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1,
          },
        });
      } catch (constraintErr: any) {
        if (constraintErr?.name === 'OverconstrainedError' || constraintErr?.name === 'TypeError') {
          c.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } else {
          throw constraintErr;
        }
      }
      // Si el usuario salió o canceló mientras esperaba el permiso, libera el micrófono de inmediato.
      if (!c.active) {
        c.stream.getTracks().forEach((t) => t.stop());
        c.stream = null;
        suspendSfx(false);
        return false;
      }
    } catch (err: any) {
      suspendSfx(false);
      const name = err?.name ?? '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setError('Activa el permiso del micrófono en tu navegador o en Ajustes del celular y vuelve a intentarlo.');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setError('No detecté ningún micrófono conectado en este dispositivo.');
      } else if (name === 'NotReadableError') {
        setError('El micrófono está siendo usado por otra app. Ciérrala e inténtalo de nuevo.');
      } else {
        setError('No pude acceder al micrófono. Revisa los permisos del navegador.');
      }
      return false;
    }
    Object.assign(c, { chunks: [], finals: [], confidences: [], interim: '' });

    try {
      const mimeType = pickBestWebMimeType();
      c.recorder = mimeType
        ? new MediaRecorder(c.stream, { mimeType, audioBitsPerSecond: 64000 })
        : new MediaRecorder(c.stream);
      c.recorder.ondataavailable = (e) => e.data.size && c.chunks.push(e.data);
      c.recorder.start(250);
    } catch {
      try {
        c.recorder = new MediaRecorder(c.stream);
        c.recorder.ondataavailable = (e) => e.data.size && c.chunks.push(e.data);
        c.recorder.start(250);
      } catch {
        c.recorder = null;
      }
    }

    try {
      const Ctx = (window as any).AudioContext ?? (window as any).webkitAudioContext;
      c.audioCtx = new Ctx() as AudioContext;
      if (c.audioCtx.state === 'suspended') {
        await c.audioCtx.resume().catch(() => undefined);
      }
      const source = c.audioCtx.createMediaStreamSource(c.stream);
      const analyser = c.audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      // Evaluación en vivo: el audio sale a Azure mientras se habla (PCM 16 kHz en trozos de ~85 ms).
      const live = await openLive().catch(() => null);
      if (live && c.active) {
        const ctx = c.audioCtx;
        const proc = ctx.createScriptProcessor(4096, 1, 1);
        proc.onaudioprocess = (e) => {
          if (c.active) c.live?.send(floatTo16k(e.inputBuffer.getChannelData(0), ctx.sampleRate));
        };
        source.connect(proc);
        proc.connect(ctx.destination);
        c.processor = proc;
        c.live = live;
      } else if (live) {
        live.cancel();
      }
      const buf = new Float32Array(analyser.fftSize);
      c.timer = setInterval(() => {
        analyser.getFloatTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i]! * buf[i]!;
        const rms = Math.sqrt(sum / buf.length);
        const now = Date.now();
        c.vad.push(rms, now);
        setLevel(Math.min(1, rms * 6));
        setElapsedMs(now - c.startedAt);
      }, 50);
    } catch {
      // sin Web Audio
    }

    const Ctor = getRecognitionCtor();
    if (Ctor) {
      const rec = new Ctor();
      rec.lang = locale;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onresult = (e: any) => {
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          if (res.isFinal) {
            c.finals.push(res[0].transcript.trim());
            if (typeof res[0].confidence === 'number' && res[0].confidence > 0) c.confidences.push(res[0].confidence);
          } else interim += res[0].transcript;
        }
        c.interim = interim;
        setLiveTranscript([...c.finals, interim.trim()].filter(Boolean).join(' '));
      };
      rec.onerror = (e: any) => {
        if (e?.error === 'not-allowed') setError('El reconocimiento de voz está bloqueado en este navegador.');
      };
      // Chrome corta el reconocimiento tras silencios: lo reanudamos mientras grabamos.
      rec.onend = () => {
        if (c.active && c.recognition === rec) {
          try {
            rec.start();
          } catch {
            // ignore
          }
        }
      };
      c.recognition = rec;
      try {
        rec.start();
      } catch {
        c.recognition = null;
      }
    }
    return true;
  };

  /** Evita abrir dos grabaciones con un doble toque o detener dos veces la misma. */
  const busyRef = useRef(false);

  const start = useCallback(async () => {
    if (busyRef.current || r.current.active) return false;
    busyRef.current = true;
    setError(null);
    setLiveTranscript('');
    setElapsedMs(0);
    const c = r.current;
    c.vad = new VoiceActivity();
    c.startedAt = Date.now();
    c.active = true;
    c.live?.cancel();
    c.live = null;
    try {
      const ok = IS_WEB ? await startWeb() : await startNative();
      if (!ok) {
        c.active = false;
        cleanupWeb();
        return false;
      }
      setState('recording');
      return true;
    } catch {
      c.active = false;
      cleanupWeb();
      suspendSfx(false);
      setError('No pude iniciar la grabación. Inténtalo de nuevo.');
      return false;
    } finally {
      busyRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale, cleanupWeb]);

  /* ------------------------------ Fin ------------------------------ */

  /** Fin de la grabación en vivo: el resultado de Azure ya está casi listo cuando se suelta el botón. */
  const stopLiveNative = async (): Promise<CaptureResult> => {
    const c = r.current;
    const endedAt = Date.now();
    await wait(TAIL_MS);
    c.active = false;
    stopNativeStream();
    const live = c.live;
    c.live = null;
    const finished = live ? live.finish() : Promise.resolve(null);
    let uri: string | null = null;
    try {
      const file = new File(Paths.cache, `lingopulse-rec-${Date.now()}.wav`);
      file.create({ overwrite: true });
      file.write(wavFromPcm(c.pcm));
      uri = file.uri;
    } catch {
      uri = null;
    }
    c.pcm = [];
    await AudioModule.setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => undefined);
    suspendSfx(false);
    let server: ServerTranscript | null = await finished;
    // Si el vivo falló (red, servidor reiniciado…), se sube la grabación por el camino normal.
    if (!server && uri) server = await transcribeRecording(uri, locale, referenceRef.current);
    return {
      transcript: server?.transcript ?? '',
      audioUrl: uri,
      metrics: {
        ...c.vad.metrics(c.startedAt, endedAt, server?.confidence ?? null),
        assessedPronunciation: server?.pronunciation?.pronScore ?? null,
      },
      pronunciation: server?.pronunciation ?? null,
      silent: server?.silent ?? false,
      review: uri && server?.reviewAvailable ? reviewRecording(uri, locale, referenceRef.current, server.audioId) : null,
    };
  };

  const stopNative = async (): Promise<CaptureResult> => {
    const c = r.current;
    if (c.nativeStream) return stopLiveNative();
    const endedAt = Date.now();
    let uri: string | null = null;
    await wait(TAIL_MS);
    if (c.timer) clearInterval(c.timer);
    c.timer = null;
    try {
      if (c.nativeRec) {
        await c.nativeRec.stop();
        uri = c.nativeRec.uri ?? null;
      }
    } catch {
      uri = null;
    }
    c.nativeRec = null;
    // Devuelve el audio al altavoz para escuchar la grabación y la voz de la mascota.
    await AudioModule.setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => undefined);
    suspendSfx(false);
    if (!transcribeRef.current) {
      return { transcript: '', audioUrl: uri, metrics: c.vad.metrics(c.startedAt, endedAt, null), pronunciation: null, source: uri };
    }
    const server = uri ? await transcribeRecording(uri, locale, referenceRef.current) : null;
    return {
      transcript: server?.transcript ?? '',
      audioUrl: uri,
      metrics: {
        ...c.vad.metrics(c.startedAt, endedAt, server?.confidence ?? null),
        assessedPronunciation: server?.pronunciation?.pronScore ?? null,
      },
      pronunciation: server?.pronunciation ?? null,
      silent: server?.silent ?? false,
      review: uri && server?.reviewAvailable ? reviewRecording(uri, locale, referenceRef.current, server.audioId) : null,
    };
  };

  const stopWeb = async (): Promise<CaptureResult> => {
    const c = r.current;
    const endedAt = Date.now();
    await wait(TAIL_MS);
    c.active = false;
    const recognition = c.recognition;
    const recognitionDone = new Promise<void>((resolve) => {
      if (!recognition) return resolve();
      const t = setTimeout(resolve, 1500);
      recognition.onend = () => {
        clearTimeout(t);
        resolve();
      };
      try {
        recognition.stop();
      } catch {
        clearTimeout(t);
        resolve();
      }
    });
    const recorderDone = new Promise<Blob | null>((resolve) => {
      const rec = c.recorder;
      if (!rec || rec.state === 'inactive') return resolve(null);
      const t = setTimeout(() => resolve(null), 4000);
      rec.onstop = () => {
        clearTimeout(t);
        const blob = new Blob(c.chunks, { type: rec.mimeType || 'audio/webm' });
        resolve(blob.size ? blob : null);
      };
      try {
        rec.stop();
      } catch {
        clearTimeout(t);
        resolve(null);
      }
    });
    const [, blob] = await Promise.all([recognitionDone, recorderDone]);
    c.recorder = null;
    const audioUrl = blob ? URL.createObjectURL(blob) : null;
    if (c.interim.trim()) c.finals.push(c.interim.trim());
    const confidence = c.confidences.length
      ? c.confidences.reduce((a, b) => a + b, 0) / c.confidences.length
      : null;
    const webTranscript = c.finals.join(' ').replace(/\s+/g, ' ').trim();
    const vadMetrics = c.vad.metrics(c.startedAt, endedAt, confidence);
    const live = c.live;
    c.live = null;
    cleanupWeb();
    suspendSfx(false);
    if (!transcribeRef.current) {
      live?.cancel();
      return { transcript: webTranscript, audioUrl, metrics: vadMetrics, pronunciation: null, source: blob };
    }
    // Evaluación en vivo (ya casi lista); si falló, se sube la grabación como siempre.
    let server: ServerTranscript | null = live ? await live.finish() : null;
    if (!server && blob) server = await transcribeRecording(blob, locale, referenceRef.current);
    const tooQuiet = !server?.transcript && !webTranscript && vadMetrics.voicedMs < 180;
    return {
      transcript: server?.transcript || webTranscript,
      audioUrl,
      metrics: { ...vadMetrics, assessedPronunciation: server?.pronunciation?.pronScore ?? null },
      pronunciation: server?.pronunciation ?? null,
      silent: (!!server?.silent && !webTranscript) || tooQuiet,
      review: blob && server?.reviewAvailable ? reviewRecording(blob, locale, referenceRef.current, server.audioId) : null,
    };
  };

  const stop = useCallback(async (): Promise<CaptureResult> => {
    const empty = (): CaptureResult => ({
      transcript: '',
      audioUrl: null,
      metrics: r.current.vad.metrics(r.current.startedAt, Date.now(), null),
      pronunciation: null,
      silent: true,
      review: null,
      source: null,
    });
    if (busyRef.current) return empty();
    busyRef.current = true;
    setState('processing');
    if (!IS_WEB) r.current.active = false;
    try {
      return IS_WEB ? await stopWeb() : await stopNative();
    } catch {
      // Pase lo que pase, el botón vuelve a quedar listo para grabar otra vez.
      cleanupWeb();
      suspendSfx(false);
      setError('No pude terminar la grabación. Inténtalo de nuevo.');
      return empty();
    } finally {
      busyRef.current = false;
      setLevel(0);
      setState('idle');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleanupWeb, locale]);

  const cancel = useCallback(() => {
    try {
      r.current.recorder?.stop();
    } catch {
      // ignore
    }
    r.current.nativeRec?.stop().catch(() => undefined);
    r.current.nativeRec = null;
    r.current.active = false;
    stopNativeStream();
    r.current.pcm = [];
    r.current.live?.cancel();
    r.current.live = null;
    suspendSfx(false);
    cleanupWeb();
    setLevel(0);
    setState('idle');
  }, [cleanupWeb, stopNativeStream]);

  return { state, start, stop, cancel, liveTranscript, level, elapsedMs, error, support };
}

/** Métricas estimadas cuando el usuario escribe lo que dijo (sin micrófono). */
export function estimatedMetricsFromText(text: string): SpeechAudioMetrics {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const durationMs = Math.max(4000, words * 520);
  return {
    durationMs,
    voicedMs: Math.round(durationMs * 0.8),
    pauseCount: Math.floor(words / 14),
    longestPauseMs: 900,
    recognitionConfidence: null,
    averageLevel: 0,
  };
}

let currentPlayer: AudioPlayer | null = null;
let currentWebPlayback: HTMLAudioElement | null = null;

function stopPlaybackUrl() {
  if (currentWebPlayback) {
    try {
      currentWebPlayback.pause();
      currentWebPlayback.currentTime = 0;
    } catch {
      // ignore
    }
    currentWebPlayback = null;
  }
  if (currentPlayer) {
    try {
      currentPlayer.pause();
      currentPlayer.release();
    } catch {
      // ignore
    }
    currentPlayer = null;
  }
}

registerExternalAudioStopper(stopPlaybackUrl);

/** Reproduce una grabación (blob URL en web, archivo local en el teléfono) cancelando cualquier audio previo. */
export async function playAudioUrl(url: string) {
  stopAllAudio();
  if (IS_WEB) {
    if (typeof window === 'undefined' || !(window as any).Audio) return;
    const el = new (window as any).Audio(url) as HTMLAudioElement;
    currentWebPlayback = el;
    el.onended = () => {
      if (currentWebPlayback === el) currentWebPlayback = null;
    };
    el.onerror = () => {
      if (currentWebPlayback === el) currentWebPlayback = null;
    };
    el.play().catch(() => {
      if (currentWebPlayback === el) currentWebPlayback = null;
    });
    return;
  }
  try {
    const player = createAudioPlayer({ uri: url }, { keepAudioSessionActive: true });
    currentPlayer = player;
    player.play();
  } catch {
    // ignore
  }
}
