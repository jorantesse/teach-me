import { GoogleGenAI, type Part } from '@google/genai';
import { parsePcmMimeType, pcmToWav } from './wav.js';

export interface TtsRequest {
  text: string;
  voice: string;
  style?: string;
}

/** Text-to-speech backend. Kept tiny so tests can substitute a fake. */
export interface TtsClient {
  /** Model id; part of the cache key, so changing it regenerates audio. */
  readonly model: string;
  /** Returns a complete WAV file. */
  synthesize(req: TtsRequest): Promise<Uint8Array>;
}

export const DEFAULT_TTS_MODEL = 'gemini-3.8-flash-tts';

/**
 * Gemini 3.8 TTS speaks `text` verbatim, so delivery instructions must go in
 * `speechMetadata.style`; prefixed to the text they'd be read aloud.
 */
export function ttsPart({ text, style }: TtsRequest): Part {
  const s = style?.trim();
  return s ? { text, speechMetadata: { style: s } } : { text };
}

export class GeminiTtsClient implements TtsClient {
  private readonly ai: GoogleGenAI;

  constructor(
    apiKey: string,
    readonly model: string = DEFAULT_TTS_MODEL,
  ) {
    // SDK 3.x defaults to v1, which rejects the TTS config fields.
    this.ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: 'v1beta' } });
  }

  async synthesize(req: TtsRequest): Promise<Uint8Array> {
    const res = await this.ai.models.generateContent({
      model: this.model,
      contents: [{ role: 'user', parts: [ttsPart(req)] }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: req.voice } } },
      },
    });
    const part = res.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
    const data = part?.inlineData?.data;
    if (!data) {
      const reason = res.candidates?.[0]?.finishReason ?? res.promptFeedback?.blockReason;
      throw new Error(`Gemini TTS returned no audio${reason ? ` (${reason})` : ''}`);
    }
    const bytes = new Uint8Array(Buffer.from(data, 'base64'));
    const mime = part.inlineData?.mimeType;
    // Gemini returns raw 16-bit PCM (audio/L16); wrap it unless it's already WAV.
    return mime?.includes('wav') ? bytes : pcmToWav(bytes, parsePcmMimeType(mime));
  }
}
