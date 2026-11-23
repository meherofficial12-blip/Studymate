// Multi-Persona Neural & Browser Voice Engine (100% Distinct Boy & Girl Voices + Emoji-Free)

import { VoiceName } from '../types';

export interface VoicePersonaProfile {
  id: VoiceName;
  name: string;
  gender: 'girl' | 'boy';
  subtitle: string;
  avatarUrl: string;
  pitch: number;
  rate: number;
  detuneCents: number; // Web Audio API detune in cents for unmistakable Male vs Female vocal resonance
}

export const VOICE_PERSONA_PROFILES: VoicePersonaProfile[] = [
  {
    id: 'Sol',
    name: 'Sol (Girl)',
    gender: 'girl',
    subtitle: 'Savvy, relaxed & warm OpenAI female voice',
    avatarUrl:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=320&auto=format&fit=crop&q=80',
    pitch: 1.18,
    rate: 1.04,
    detuneCents: 0,
  },
  {
    id: 'Juniper',
    name: 'Juniper (Girl)',
    gender: 'girl',
    subtitle: 'Open, upbeat & cheerful OpenAI female voice',
    avatarUrl:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=320&auto=format&fit=crop&q=80',
    pitch: 1.26,
    rate: 1.06,
    detuneCents: 75,
  },
  {
    id: 'Vale',
    name: 'Vale (Girl)',
    gender: 'girl',
    subtitle: 'Bright, inquisitive & natural OpenAI female voice',
    avatarUrl:
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=320&auto=format&fit=crop&q=80',
    pitch: 1.14,
    rate: 1.02,
    detuneCents: -15,
  },
  {
    id: 'Maple',
    name: 'Maple (Girl)',
    gender: 'girl',
    subtitle: 'Cheerful, candid & expressive OpenAI female voice',
    avatarUrl:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=320&auto=format&fit=crop&q=80',
    pitch: 1.2,
    rate: 1.04,
    detuneCents: 35,
  },
  {
    id: 'Cove',
    name: 'Cove (Boy)',
    gender: 'boy',
    subtitle: 'Composed, direct & natural OpenAI male voice',
    avatarUrl:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=320&auto=format&fit=crop&q=80',
    pitch: 0.62,
    rate: 1.03,
    detuneCents: -130,
  },
  {
    id: 'Ember',
    name: 'Ember (Boy)',
    gender: 'boy',
    subtitle: 'Confident, optimistic & warm OpenAI male voice',
    avatarUrl:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=320&auto=format&fit=crop&q=80',
    pitch: 0.56,
    rate: 1.02,
    detuneCents: -180,
  },
  {
    id: 'Breeze',
    name: 'Breeze (Boy)',
    gender: 'boy',
    subtitle: 'Animated, earnest & friendly OpenAI male voice',
    avatarUrl:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=320&auto=format&fit=crop&q=80',
    pitch: 0.66,
    rate: 1.05,
    detuneCents: -110,
  },
  {
    id: 'Spruce',
    name: 'Spruce (Boy)',
    gender: 'boy',
    subtitle: 'Calm, affirming & deep OpenAI male voice',
    avatarUrl:
      'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=320&auto=format&fit=crop&q=80',
    pitch: 0.48,
    rate: 0.99,
    detuneCents: -240,
  },
  {
    id: 'Arbor',
    name: 'Arbor (Boy)',
    gender: 'boy',
    subtitle: 'Easygoing, versatile & rich OpenAI male voice',
    avatarUrl:
      'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=320&auto=format&fit=crop&q=80',
    pitch: 0.52,
    rate: 1.01,
    detuneCents: -210,
  },
];

export function getVoiceProfile(voiceName: string): VoicePersonaProfile {
  const legacyMap: Record<string, VoiceName> = {
    Kore: 'Sol',
    Zephyr: 'Juniper',
    Aoede: 'Vale',
    Puck: 'Cove',
    Charon: 'Spruce',
  };
  const resolved = legacyMap[voiceName] || voiceName;
  return (
    VOICE_PERSONA_PROFILES.find((v) => v.id === resolved) ||
    VOICE_PERSONA_PROFILES[0]
  );
}

// Convert LaTeX equations, math operators, markdown, and emojis into clear spoken study language
export function formatTextForSpeech(rawText: string): string {
  let s = String(rawText || '')
    .replace(/```[\s\S]*?```/g, '. ')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1')
    .replace(/https?:\/\/[^\s)]+/g, ' ')
    .replace(
      /[\p{Emoji_Presentation}\p{Extended_Pictographic}\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu,
      ''
    );

  for (let pass = 0; pass < 3; pass++) {
    s = s.replace(/\\(?:d|t)?frac\{([^{}]+)\}\{([^{}]+)\}/g, ' $1 by $2 ');
  }
  s = s
    .replace(/\\sqrt(?:\[[^\]]+\])?\{([^{}]+)\}/g, ' square root of $1 ')
    .replace(/\^\{2\}|\^2\b|²/g, ' squared ')
    .replace(/\^\{3\}|\^3\b|³/g, ' cubed ')
    .replace(/\^\{([^{}]+)\}/g, ' to the power $1 ')
    .replace(/\^([a-zA-Z0-9]+)/g, ' to the power $1 ')
    .replace(/\\times|×/g, ' times ')
    .replace(/\\div|÷/g, ' divided by ')
    .replace(/\\cdot/g, ' times ')
    .replace(/\\pm|±/g, ' plus or minus ')
    .replace(/\\neq|≠/g, ' not equal to ')
    .replace(/\\leq|\\le|≤/g, ' less than or equal to ')
    .replace(/\\geq|\\ge|≥/g, ' greater than or equal to ')
    .replace(/\\approx|≈/g, ' approximately ')
    .replace(/\\infty|∞/g, ' infinity ')
    .replace(/\\pi\b|π/g, ' pi ')
    .replace(/\\theta\b|θ/g, ' theta ')
    .replace(/\\alpha\b|α/g, ' alpha ')
    .replace(/\\beta\b|β/g, ' beta ')
    .replace(/\\Delta\b/g, ' delta ')
    .replace(/\\rightarrow|→|⇒/g, ' gives ')
    .replace(/(\d+)\s*°\s*C\b/gi, '$1 degrees Celsius')
    .replace(/(\d+)\s*°\s*F\b/gi, '$1 degrees Fahrenheit')
    .replace(/(\d+)\s*°/g, '$1 degrees')
    .replace(/(\d+)\s*%/g, '$1 percent')
    .replace(/\$\$?|\\\(|\\\)|\\\[|\\\]/g, ' ')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[*#_~>`|{}•—–]/g, ' ')
    .replace(/\r?\n+/g, '. ')
    .replace(/\s+/g, ' ')
    .replace(/\.\s*\./g, '.')
    .trim();

  return s;
}

// Keep backward-compatible export alias
export const stripEmojisForSpeech = formatTextForSpeech;

function splitTextIntoSpeechChunks(
  cleanText: string,
  maxLen = 360
): string[] {
  const trimmed = cleanText.trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxLen) return [trimmed];

  const sentences = trimmed
    .split(/(?<=[.?!।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (sentence.length > maxLen) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      const words = sentence.split(/\s+/);
      let piece = '';
      for (const w of words) {
        if (piece && piece.length + 1 + w.length > maxLen) {
          chunks.push(piece);
          piece = w;
        } else {
          piece = piece ? `${piece} ${w}` : w;
        }
      }
      if (piece) chunks.push(piece);
    } else if (current && current.length + 1 + sentence.length > maxLen) {
      chunks.push(current);
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

class SoundEffects {
  playAiReplyReady() {}

  // Pleasant, crystal-clear two-note notification chime (D5 -> A5) when a background chat reply arrives
  playNotificationChime() {
    try {
      const AudioCtx =
        window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      if (!activeAudioCtx || activeAudioCtx.state === 'closed') {
        activeAudioCtx = new AudioCtx();
      }
      if (activeAudioCtx.state === 'suspended') {
        activeAudioCtx.resume().catch(() => {});
      }

      const now = activeAudioCtx.currentTime;

      const osc1 = activeAudioCtx.createOscillator();
      const gain1 = activeAudioCtx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, now);
      gain1.gain.setValueAtTime(0.0001, now);
      gain1.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
      gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc1.connect(gain1);
      gain1.connect(activeAudioCtx.destination);
      osc1.start(now);
      osc1.stop(now + 0.23);

      const osc2 = activeAudioCtx.createOscillator();
      const gain2 = activeAudioCtx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880, now + 0.11);
      gain2.gain.setValueAtTime(0.0001, now + 0.11);
      gain2.gain.exponentialRampToValueAtTime(0.16, now + 0.13);
      gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      osc2.connect(gain2);
      gain2.connect(activeAudioCtx.destination);
      osc2.start(now + 0.11);
      osc2.stop(now + 0.46);
    } catch {
      // ignore if audio context blocked
    }
  }
}

export const soundEffects = new SoundEffects();

// Preload browser speech voices
let cachedVoices: SpeechSynthesisVoice[] = [];
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const loadVoices = () => {
    try {
      cachedVoices = window.speechSynthesis.getVoices();
    } catch {}
  };
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

// Active audio state trackers so stopping or switching chats cleans everything immediately
let activeAudioCtx: AudioContext | null = null;
let activeBufferSource: AudioBufferSourceNode | null = null;
let activeHtmlAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let activeTtsAbortController: AbortController | null = null;
let activeSpeechKeepalive: number | null = null;
let currentPlaySessionId = 0;

function revokeActiveObjectUrl() {
  if (activeObjectUrl) {
    try {
      URL.revokeObjectURL(activeObjectUrl);
    } catch {}
    activeObjectUrl = null;
  }
}

function clearSpeechKeepalive() {
  if (activeSpeechKeepalive !== null) {
    window.clearInterval(activeSpeechKeepalive);
    activeSpeechKeepalive = null;
  }
}

// Unlock AudioContext synchronously during user tap gesture so mobile Chrome/Safari allow playback after async fetch
function unlockAudioSynchronously(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!activeAudioCtx || activeAudioCtx.state === 'closed') {
      activeAudioCtx = new AudioCtx();
    }
    if (activeAudioCtx.state === 'suspended') {
      activeAudioCtx.resume().catch(() => {});
    }
    const silentBuffer = activeAudioCtx.createBuffer(1, 1, 22050);
    const silentSrc = activeAudioCtx.createBufferSource();
    silentSrc.buffer = silentBuffer;
    silentSrc.connect(activeAudioCtx.destination);
    silentSrc.start(0);
    return activeAudioCtx;
  } catch {
    return null;
  }
}

function isKnownFemaleVoice(v: SpeechSynthesisVoice): boolean {
  const n = v.name.toLowerCase();
  const femaleMarkers = [
    'female',
    'woman',
    'girl',
    'google us english',
    'google हिन्दी',
    'google uk english female',
    'swara',
    'neerja',
    'zira',
    'heera',
    'kalpana',
    'samantha',
    'victoria',
    'karen',
    'moira',
    'tessa',
    'veena',
    'lekha',
    'aria',
    'jenny',
    'sara',
    'sonia',
    'natasha',
    'clara',
    'susan',
    'hazel',
    'catherine',
    'nicky',
    'allison',
    'ava',
  ];
  return femaleMarkers.some((m) => n.includes(m));
}

function isKnownMaleVoice(v: SpeechSynthesisVoice): boolean {
  const n = v.name.toLowerCase();
  const maleMarkers = [
    'google uk english male',
    'male',
    'man',
    'boy',
    'david',
    'mark',
    'ravi',
    'hemant',
    'prabhat',
    'madhur',
    'daniel',
    'alex',
    'fred',
    'rishi',
    'aaron',
    'arthur',
    'oliver',
    'thomas',
    'guy',
    'christopher',
    'eric',
    'roger',
    'ryan',
    'george',
    'james',
    'richard',
    'brian',
    'andrew',
    'en-gb-x-rjs',
    'en-gb-x-gbd',
    'en-us-x-iom',
    'en-us-x-tpd',
    'en-in-x-end',
    'en-in-x-ene',
    'hi-in-x-hie',
    'hi-in-x-hid',
  ];
  return maleMarkers.some((m) => n.includes(m));
}

function detectSpeechLanguage(text: string): string {
  if (/[\u0B00-\u0B7F]/.test(text)) return 'or-IN';
  if (/[\u0900-\u097F]/.test(text)) return 'hi-IN';
  if (
    /\b(bhai|bhala|achi|achanti|kemiti|kuha|kana|tume|toome|kya|kaise|hain|hai|acha|samjhao|batao)\b/i.test(
      text
    )
  ) {
    return 'en-IN';
  }
  return 'en-US';
}

function pickBrowserVoice(
  voices: SpeechSynthesisVoice[],
  profile: VoicePersonaProfile,
  targetLang: string
): { voice: SpeechSynthesisVoice | null; pitch: number } {
  if (!voices.length) return { voice: null, pitch: profile.pitch };

  const langPrefix = targetLang.split('-')[0];
  const exactLang = voices.filter(
    (v) => v.lang.toLowerCase() === targetLang.toLowerCase()
  );
  const samePrefix = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(langPrefix.toLowerCase())
  );
  const indianEnglish = voices.filter(
    (v) => v.lang.toLowerCase() === 'en-in'
  );
  const fallbackEnglish = voices.filter((v) =>
    v.lang.toLowerCase().startsWith('en')
  );

  const pool =
    exactLang.length > 0
      ? exactLang
      : samePrefix.length > 0
      ? samePrefix
      : targetLang === 'or-IN' && indianEnglish.length > 0
      ? indianEnglish
      : fallbackEnglish.length > 0
      ? fallbackEnglish
      : voices;

  if (profile.gender === 'boy') {
    const explicitMale = pool.filter(
      (v) => isKnownMaleVoice(v) && !v.name.toLowerCase().includes('female')
    );
    if (explicitMale.length > 0) {
      const idx =
        profile.id === 'Cove'
          ? 0
          : profile.id === 'Spruce'
          ? 1 % explicitMale.length
          : 0;
      return {
        voice: explicitMale[idx],
        pitch: profile.id === 'Spruce' ? 0.84 : 0.94,
      };
    }
    const nonFemaleLocal = pool.filter(
      (v) => !isKnownFemaleVoice(v) && v.localService
    );
    const nonFemale = pool.filter((v) => !isKnownFemaleVoice(v));
    const chosen =
      nonFemaleLocal[0] ||
      nonFemale[0] ||
      pool.find((v) => v.localService) ||
      pool[0] ||
      null;
    return {
      voice: chosen,
      pitch: profile.id === 'Spruce' ? 0.72 : 0.82,
    };
  }

  const explicitGirl = pool.filter(
    (v) => isKnownFemaleVoice(v) && !isKnownMaleVoice(v)
  );
  if (explicitGirl.length > 0) {
    const idx =
      profile.id === 'Sol'
        ? 0
        : profile.id === 'Juniper'
        ? 1 % explicitGirl.length
        : 2 % explicitGirl.length;
    return {
      voice: explicitGirl[idx],
      pitch:
        profile.id === 'Juniper' ? 1.12 : profile.id === 'Vale' ? 1.02 : 1.06,
    };
  }

  const nonMale = pool.filter((v) => !isKnownMaleVoice(v));
  return {
    voice: nonMale[0] || pool[0] || null,
    pitch: profile.id === 'Juniper' ? 1.16 : 1.06,
  };
}

// Reliable chunked browser speech synthesis fallback (prevents Chrome's 15s cutoff & honors Boy/Girl voices + Odia/Hindi/English)
export function speakTextFast(
  text: string,
  voicePreference: string,
  onStart?: (estimatedDurationMs: number) => void,
  onEnd?: () => void,
  onWordBoundary?: (charIndex: number) => void,
  internalSessionId?: number
) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }

  const sessionId = internalSessionId ?? ++currentPlaySessionId;
  clearSpeechKeepalive();
  window.speechSynthesis.cancel();

  const cleanText = formatTextForSpeech(text);
  if (!cleanText) {
    onEnd?.();
    return;
  }

  const profile = getVoiceProfile(voicePreference);
  const chunks = splitTextIntoSpeechChunks(cleanText, 210);
  const totalWords = cleanText.split(/\s+/).filter(Boolean).length;
  const estimatedDurationMs = Math.max(1200, Math.round(totalWords * 310));

  const voices =
    cachedVoices.length > 0
      ? cachedVoices
      : window.speechSynthesis.getVoices();
  const targetLang = detectSpeechLanguage(cleanText);
  const picked = pickBrowserVoice(voices, profile, targetLang);

  let started = false;
  let offsetChars = 0;

  // Periodic keepalive prevents Chromium from freezing long speech synthesis streams
  activeSpeechKeepalive = window.setInterval(() => {
    if (sessionId !== currentPlaySessionId) {
      clearSpeechKeepalive();
      return;
    }
    try {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.pause();
        window.speechSynthesis.resume();
      }
    } catch {}
  }, 9000);

  const speakChunkAt = (index: number) => {
    if (sessionId !== currentPlaySessionId) {
      clearSpeechKeepalive();
      return;
    }
    if (index >= chunks.length) {
      clearSpeechKeepalive();
      onEnd?.();
      return;
    }

    const chunkText = chunks[index];
    const utterance = new SpeechSynthesisUtterance(chunkText);
    utterance.lang = picked.voice?.lang || targetLang;
    utterance.rate = profile.rate;
    utterance.pitch = picked.pitch;
    if (picked.voice) {
      utterance.voice = picked.voice;
    }

    let advanced = false;
    const advanceNext = () => {
      if (advanced) return;
      advanced = true;
      offsetChars += chunkText.length + 1;
      speakChunkAt(index + 1);
    };

    utterance.onstart = () => {
      if (!started) {
        started = true;
        onStart?.(estimatedDurationMs);
      }
    };
    utterance.onboundary = (e: SpeechSynthesisEvent) => {
      if (typeof e.charIndex === 'number') {
        onWordBoundary?.(offsetChars + e.charIndex);
      }
    };
    utterance.onend = advanceNext;
    utterance.onerror = () => {
      clearSpeechKeepalive();
      if (sessionId === currentPlaySessionId) {
        onEnd?.();
      }
    };

    if (!started && index === 0) {
      started = true;
      onStart?.(estimatedDurationMs);
    }

    window.speechSynthesis.speak(utterance);
  };

  // Tiny delay avoids Chrome bug where speechSynthesis.cancel() immediately cancels the next speak() call
  window.setTimeout(() => {
    if (sessionId === currentPlaySessionId) {
      speakChunkAt(0);
    }
  }, 35);
}

interface TtsFetchPayload {
  audioBase64?: string;
  mimeType?: string;
  source?: string;
  fallbackBrowserTts?: boolean;
}

async function fetchTtsChunk(
  chunkText: string,
  voiceId: string,
  signal: AbortSignal
): Promise<TtsFetchPayload | null> {
  try {
    const controller = new AbortController();
    const onParentAbort = () => controller.abort();
    signal.addEventListener('abort', onParentAbort, { once: true });
    const timeoutId = window.setTimeout(() => controller.abort(), 11500);

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: chunkText,
          voice: voiceId,
        }),
        signal: controller.signal,
      });
      if (!res.ok) return null;
      return (await res.json()) as TtsFetchPayload;
    } finally {
      window.clearTimeout(timeoutId);
      signal.removeEventListener('abort', onParentAbort);
    }
  } catch {
    return null;
  }
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binaryStr = window.atob(base64);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return bytes;
}

async function playSingleAudioPayload(
  payload: TtsFetchPayload,
  profile: VoicePersonaProfile,
  sessionId: number,
  notifyStarted: (durationMs: number) => void
): Promise<boolean> {
  if (!payload.audioBase64 || sessionId !== currentPlaySessionId) {
    return false;
  }

  let bytes: Uint8Array;
  try {
    bytes = base64ToUint8Array(payload.audioBase64);
  } catch {
    return false;
  }

  // 1. Try Web Audio API (fast, gapless, unlocked during tap gesture)
  try {
    const AudioCtx =
      window.AudioContext || (window as any).webkitAudioContext;
    if (AudioCtx) {
      if (!activeAudioCtx || activeAudioCtx.state === 'closed') {
        activeAudioCtx = new AudioCtx();
      }
      if (activeAudioCtx.state === 'suspended') {
        await activeAudioCtx.resume();
      }

      const decodeBuf = new ArrayBuffer(bytes.length);
      new Uint8Array(decodeBuf).set(bytes);
      const audioBuffer = await activeAudioCtx.decodeAudioData(decodeBuf);
      if (sessionId !== currentPlaySessionId) return true;

      const source = activeAudioCtx.createBufferSource();
      source.buffer = audioBuffer;

      const isEdgeNeural = payload.source === 'edge-neural';
      const effectiveDetune = isEdgeNeural ? 0 : profile.detuneCents;
      if (source.detune && effectiveDetune !== 0) {
        source.detune.value = effectiveDetune;
      }

      if (profile.gender === 'boy' && !isEdgeNeural) {
        const bassBoost = activeAudioCtx.createBiquadFilter();
        bassBoost.type = 'lowshelf';
        bassBoost.frequency.value = 190;
        bassBoost.gain.value = 5.5;
        source.connect(bassBoost);
        bassBoost.connect(activeAudioCtx.destination);
      } else {
        source.connect(activeAudioCtx.destination);
      }

      const detuneFactor = Math.pow(2, (effectiveDetune || 0) / 1200);
      const exactDurationMs = Math.max(
        350,
        Math.round((audioBuffer.duration / detuneFactor) * 1000)
      );

      activeBufferSource = source;
      notifyStarted(exactDurationMs);

      await new Promise<void>((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          if (activeBufferSource === source) {
            activeBufferSource = null;
          }
          resolve();
        };
        source.onended = finish;
        source.start(0);
      });
      return true;
    }
  } catch {
    // Fall through cleanly to Blob HTMLAudioElement playback
  }

  if (sessionId !== currentPlaySessionId) return true;

  // 2. Fallback: HTMLAudioElement via Blob URL (far more reliable on mobile than long data: URLs)
  return new Promise<boolean>((resolve) => {
    try {
      revokeActiveObjectUrl();
      const mime = payload.mimeType || 'audio/mpeg';
      const audioBytes = new Uint8Array(bytes.length);
      audioBytes.set(bytes);
      const blob = new Blob([audioBytes.buffer], {
        type: mime,
      });
      const blobUrl = URL.createObjectURL(blob);
      activeObjectUrl = blobUrl;

      const audio = new Audio(blobUrl);
      audio.preload = 'auto';
      (audio as any).playsInline = true;
      activeHtmlAudio = audio;

      let settled = false;
      const cleanupAndResolve = (ok: boolean) => {
        if (settled) return;
        settled = true;
        if (activeHtmlAudio === audio) {
          activeHtmlAudio = null;
        }
        revokeActiveObjectUrl();
        resolve(ok);
      };

      audio.onended = () => cleanupAndResolve(true);
      audio.onerror = () => cleanupAndResolve(false);

      audio
        .play()
        .then(() => {
          if (sessionId !== currentPlaySessionId) {
            try {
              audio.pause();
            } catch {}
            cleanupAndResolve(true);
            return;
          }
          const durMs =
            audio.duration && isFinite(audio.duration)
              ? Math.round(audio.duration * 1000)
              : 1800;
          notifyStarted(durMs);
        })
        .catch(() => cleanupAndResolve(false));
    } catch {
      resolve(false);
    }
  });
}

// Primary Neural TTS + Web Audio API player with mobile unlock, full-response chunking, background prefetch, and instant browser fallback
export async function playNeuralOrBrowserVoice(
  text: string,
  voicePreference: string,
  onStart?: (durationMs: number) => void,
  onEnd?: () => void,
  onWordBoundary?: (charIndex: number) => void
): Promise<void> {
  stopSpeakingFast();
  const sessionId = ++currentPlaySessionId;
  const cleanText = formatTextForSpeech(text);
  if (!cleanText) {
    onEnd?.();
    return;
  }

  // Unlock AudioContext immediately while inside the user click gesture!
  unlockAudioSynchronously();

  const abortController = new AbortController();
  activeTtsAbortController = abortController;

  const profile = getVoiceProfile(voicePreference);
  const chunks = splitTextIntoSpeechChunks(cleanText, 360);
  const totalEstimatedMs = Math.max(
    1200,
    Math.round(cleanText.split(/\s+/).filter(Boolean).length * 310)
  );

  let startedNotified = false;
  const notifyStartedOnce = () => {
    if (!startedNotified && sessionId === currentPlaySessionId) {
      startedNotified = true;
      onStart?.(totalEstimatedMs);
    }
  };

  let nextChunkPromise: Promise<TtsFetchPayload | null> | null = fetchTtsChunk(
    chunks[0],
    profile.id,
    abortController.signal
  );

  for (let i = 0; i < chunks.length; i++) {
    if (sessionId !== currentPlaySessionId) {
      return;
    }

    const currentPromise: Promise<TtsFetchPayload | null> =
      nextChunkPromise ||
      fetchTtsChunk(chunks[i], profile.id, abortController.signal);

    // Prefetch the next sentence chunk immediately while waiting/playing
    if (i + 1 < chunks.length) {
      nextChunkPromise = fetchTtsChunk(
        chunks[i + 1],
        profile.id,
        abortController.signal
      );
    } else {
      nextChunkPromise = null;
    }

    const payload = await currentPromise;
    if (sessionId !== currentPlaySessionId) return;

    if (payload?.audioBase64) {
      const played = await playSingleAudioPayload(
        payload,
        profile,
        sessionId,
        () => notifyStartedOnce()
      );
      if (sessionId !== currentPlaySessionId) return;
      if (played) {
        continue;
      }
    }

    // Neural TTS unavailable or blocked for remaining text -> seamlessly hand off remaining chunks to Browser SpeechSynthesis
    const remainingText = chunks.slice(i).join(' ');
    speakTextFast(
      remainingText,
      profile.id,
      () => notifyStartedOnce(),
      () => {
        if (sessionId === currentPlaySessionId) {
          onEnd?.();
        }
      },
      onWordBoundary,
      sessionId
    );
    return;
  }

  if (sessionId === currentPlaySessionId) {
    onEnd?.();
  }
}

export function stopSpeakingFast() {
  currentPlaySessionId++;
  clearSpeechKeepalive();

  if (activeTtsAbortController) {
    try {
      activeTtsAbortController.abort();
    } catch {}
    activeTtsAbortController = null;
  }

  if (activeBufferSource) {
    try {
      activeBufferSource.onended = null;
      activeBufferSource.stop();
    } catch {}
    activeBufferSource = null;
  }

  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.onended = null;
      activeHtmlAudio.onerror = null;
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
    } catch {}
    activeHtmlAudio = null;
  }

  revokeActiveObjectUrl();

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}
