import { isSpeechToTextEnabled, transcribeAudio } from './speechToText.js';
import { analyzeLevels, hasUsableSpeech, normalizeGain, toWav16k } from './audio.js';
import { isGeminiEnabled, transcribeWithLlm, transcribeWithTranscribeModel } from './gemini.js';

/**
 * Transcripción rápida para la conversación de la Voice Arena: solo el texto, sin evaluación de
 * pronunciación (que es lo que tarda). Usa el proveedor más veloz disponible:
 * Deepgram (si se eligió con STT_PROVIDER) → Gemini Transcribe 1 → Azure STT corto → Gemini Flash-Lite.
 * Si uno falla (clave inválida, sin cupo, caído) se pasa al siguiente en vez de devolver error.
 */

export function isFastSttEnabled(): boolean {
  return isSpeechToTextEnabled() || (!!process.env.AZURE_SPEECH_KEY && !!process.env.AZURE_SPEECH_REGION) || isGeminiEnabled();
}

export interface FastTranscript {
  transcript: string;
  silent: boolean;
  provider: 'deepgram' | 'azure' | 'gemini';
}

async function azureShortStt(wav: Buffer, language: string): Promise<string> {
  const params = new URLSearchParams({ language: language === 'en-GB' ? 'en-GB' : 'en-US', format: 'simple' });
  const res = await fetch(
    `https://${process.env.AZURE_SPEECH_REGION}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?${params}`,
    {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': process.env.AZURE_SPEECH_KEY!,
        'Content-Type': 'audio/wav; codecs=audio/pcm; samplerate=16000',
        Accept: 'application/json',
      },
      body: wav,
    }
  );
  if (!res.ok) throw new Error(`Azure STT HTTP ${res.status}`);
  const data = (await res.json()) as { RecognitionStatus?: string; DisplayText?: string };
  return data.RecognitionStatus === 'Success' ? (data.DisplayText ?? '').trim() : '';
}

export async function fastTranscribe(audio: Buffer, mimeType: string, language: string): Promise<FastTranscript> {
  if (isSpeechToTextEnabled()) {
    const r = await transcribeAudio(audio, mimeType, language);
    return { transcript: r.transcript, silent: !r.transcript, provider: 'deepgram' };
  }
  const raw = await toWav16k(audio, mimeType);
  if (!hasUsableSpeech(analyzeLevels(raw))) {
    return { transcript: '', silent: true, provider: process.env.AZURE_SPEECH_KEY ? 'azure' : 'gemini' };
  }
  const wav = normalizeGain(raw);
  // 1) Gemini Transcribe 1: en las pruebas (10-dic-2026) fue el más exacto con acento hispano
  //    (3,7 % de error frente a 11 % de Flash-Lite) y responde en ~0,9 s.
  if (isGeminiEnabled()) {
    try {
      return { transcript: await transcribeWithTranscribeModel(wav, { timeoutMs: 8_000 }), silent: false, provider: 'gemini' };
    } catch (err) {
      console.warn(`[Baki API] ${err instanceof Error ? err.message : err}; se prueba el siguiente transcriptor`);
    }
  }
  // 2) Azure STT corto (si está configurado y la clave es válida).
  if (process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION) {
    try {
      return { transcript: await azureShortStt(wav, language), silent: false, provider: 'azure' };
    } catch (err) {
      if (!isGeminiEnabled()) throw err;
      console.warn(`[Baki API] ${err instanceof Error ? err.message : err}; se transcribe con Flash-Lite`);
    }
  }
  // 3) Último respaldo: transcripción con Gemini Flash-Lite.
  return { transcript: await transcribeWithLlm(wav, { fast: true }), silent: false, provider: 'gemini' };
}
