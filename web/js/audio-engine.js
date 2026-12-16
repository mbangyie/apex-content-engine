// Multi-Provider Voiceover Engine + Broadcast Voice Mastering + Procedural BGM & Transition SFX

import { proxyFetch } from './ai-engine.js';

export const BGM_STYLES = [
  { id: 'dark-documentary', name: 'Dark Documentary (Viral Mystery / Stoic)', bpm: 84, rootHz: 110, mode: 'minor' },
  { id: 'tech-pulse', name: 'AI & Future Tech Pulse', bpm: 108, rootHz: 130.81, mode: 'minor' },
  { id: 'inspiring-finance', name: 'Wealth & Finance Ambience', bpm: 96, rootHz: 146.83, mode: 'major' },
  { id: 'suspense-mystery', name: 'Deep Suspense Tension', bpm: 72, rootHz: 98, mode: 'phrygian' },
  { id: 'lofi-story', name: 'Warm Lo-Fi Storytelling', bpm: 80, rootHz: 164.81, mode: 'major' },
  { id: 'none', name: 'No Background Music (Voice Only)', bpm: 0, rootHz: 0, mode: 'none' },
];

export const ELEVENLABS_VOICES = [
  { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam (Deep US Narrator — #1 Faceless YouTube)' },
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah (Clear US Female Storytelling)' },
  { id: 'ErXwobaYiN019PkySvjV', name: 'Antoni (Warm Conversational US Male)' },
  { id: 'VR6AewLTigWG4xSOukaG', name: 'Arnold (Dramatic Documentary Male)' },
  { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel (Calm Authoritative US Female)' },
];

export const OPENAI_VOICES = [
  { id: 'onyx', name: 'Onyx (Deep Authoritative US Male — HD)' },
  { id: 'nova', name: 'Nova (Energetic Modern US Female — HD)' },
  { id: 'echo', name: 'Echo (Smooth Documentary Male — HD)' },
  { id: 'alloy', name: 'Alloy (Balanced Neutral — HD)' },
  { id: 'shimmer', name: 'Shimmer (Expressive Female — HD)' },
];

export const DUBBING_LANGUAGES = [
  { code: 'en', name: 'English (US / Global Tier-1)', market: 'US', rpmNote: '$14–$36 RPM' },
  { code: 'es', name: 'Español (Spain / US Hispanic / LATAM)', market: 'US', rpmNote: 'Massive Volume + US Hispanic RPM' },
  { code: 'de', name: 'Deutsch (Germany / Switzerland / Austria)', market: 'DE', rpmNote: '$12–$26 High EU RPM' },
  { code: 'fr', name: 'Français (France / Canada / Belgium)', market: 'CA', rpmNote: '$10–$22 RPM' },
  { code: 'ja', name: '日本語 (Japan Tier-1)', market: 'GLOBAL', rpmNote: '$11–$24 High Loyalty RPM' },
  { code: 'pt', name: 'Português (Brazil / Portugal)', market: 'GLOBAL', rpmNote: 'Explosive Viral Growth' },
  { code: 'ko', name: '한국어 (South Korea)', market: 'GLOBAL', rpmNote: '$9–$19 High Engagement' },
  { code: 'id', name: 'Bahasa Indonesia (Lokal)', market: 'GLOBAL', rpmNote: 'Fast Local Viral Reach' },
];

export function cleanNarrationForSpeech(rawText) {
  return String(rawText || '')
    .replace(/\[.*?\]/g, ' ')
    .replace(/\(pause\)|\(sfx[^)]*\)/gi, ' ')
    .replace(/[\*#_~`]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

let multilangTtsDownUntil = 0;
let multilangConsecutiveFails = 0;
let sharedMeasureOfflineCtx = null;

function getSharedMeasureOfflineCtx() {
  const Ctor = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (Ctor) {
    if (!sharedMeasureOfflineCtx) sharedMeasureOfflineCtx = new Ctor(1, 1, 22050);
    return sharedMeasureOfflineCtx;
  }
  const LiveCtor = window.AudioContext || window.webkitAudioContext;
  return LiveCtor ? new LiveCtor() : null;
}

export async function synthesizeVoiceover(text, settings, langCode = 'en') {
  const provider = settings.ttsProvider || 'multilang';
  const cleanText = cleanNarrationForSpeech(text);
  if (!cleanText) throw new Error('Narration text is empty');

  // 1. ElevenLabs Neural TTS (Studio-Grade Natural Human Voice)
  if (provider === 'elevenlabs' && settings.elevenLabsApiKey?.trim()) {
    const voiceId = settings.elevenLabsVoice || ELEVENLABS_VOICES[0].id;
    const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`;
    const res = await proxyFetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
        'xi-api-key': settings.elevenLabsApiKey.trim(),
      },
      body: {
        text: cleanText,
        model_id: 'eleven_multilingual_v2',
        voice_settings: { stability: 0.45, similarity_boost: 0.80, style: 0.30, use_speaker_boost: true },
      },
    });
    if (!res.ok) throw new Error(`ElevenLabs Error (${res.status}): ${(await res.text()).slice(0, 160)}`);
    const blob = await res.blob();
    const duration = await measureAudioBlobDuration(blob);
    return { blob, url: URL.createObjectURL(blob), duration, provider: 'ElevenLabs Neural v2' };
  }

  // 2. OpenAI TTS HD (Natural Human Broadcast Quality)
  if (provider === 'openai' && settings.openaiTtsApiKey?.trim()) {
    const url = 'https://api.openai.com/v1/audio/speech';
    const res = await proxyFetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.openaiTtsApiKey.trim()}`,
      },
      body: {
        model: 'tts-1-hd',
        voice: settings.openaiVoice || 'onyx',
        input: cleanText,
        speed: Number(settings.voiceSpeed) || 1.0,
      },
    });
    if (!res.ok) throw new Error(`OpenAI TTS Error (${res.status}): ${(await res.text()).slice(0, 160)}`);
    const blob = await res.blob();
    const duration = await measureAudioBlobDuration(blob);
    return { blob, url: URL.createObjectURL(blob), duration, provider: 'OpenAI TTS-HD' };
  }

  // 3. Cloud & Local Multi-Language Neural-Style TTS (.MP3 — works online on Cloudflare Pages + locally in 8 languages!)
  if ((provider === 'multilang' || langCode !== 'en') && Date.now() >= multilangTtsDownUntil) {
    const maxAttempts = langCode !== 'en' ? 2 : 1;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);
      try {
        const res = await fetch('/api/tts/multilang', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: ctrl.signal,
          body: JSON.stringify({ text: cleanText, lang: langCode || 'en' }),
        });
        clearTimeout(timer);
        if (res.ok) {
          const blob = await res.blob();
          if (blob.size > 600) {
            multilangConsecutiveFails = 0;
            const duration = await measureAudioBlobDuration(blob);
            return { blob, url: URL.createObjectURL(blob), duration, provider: `Cloud Multi-Lang (${langCode.toUpperCase()})` };
          }
        }
      } catch {
        clearTimeout(timer);
      }
      if (attempt + 1 < maxAttempts) await new Promise(r => setTimeout(r, 700));
    }
    multilangConsecutiveFails++;
    if (multilangConsecutiveFails >= 2) {
      multilangTtsDownUntil = Date.now() + 45000;
      multilangConsecutiveFails = 0;
    }
    // Seamless fallback to Local Windows WAV if Cloud Multi-Lang TTS is temporarily unreachable
    console.warn('Cloud Multi-Lang TTS unavailable, switching to fallback voice...');
  }

  // 4. Built-in Windows Local SAPI TTS (100% Offline, Free, Real WAV Audio!)
  const rate = Math.round(((Number(settings.voiceSpeed) || 1.0) - 1.0) * 6);
  const res = await fetch('/api/tts/local', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: cleanText,
      voice: settings.localVoice || '',
      rate: Math.max(-5, Math.min(5, rate)),
      volume: 100,
    }),
  });
  if (!res.ok) {
    // Graceful cloud fallback if running on Netlify where /api/tts/local doesn't exist
    const fallbackRes = await fetch('/api/tts/multilang', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: cleanText, lang: langCode || 'en' }),
    });
    if (!fallbackRes.ok) throw new Error(`Voice synthesis unavailable (${res.status})`);
    const fbBlob = await fallbackRes.blob();
    const fbDur = await measureAudioBlobDuration(fbBlob);
    return { blob: fbBlob, url: URL.createObjectURL(fbBlob), duration: fbDur, provider: `Cloud Voice (${langCode.toUpperCase()})` };
  }

  const blob = await res.blob();
  const headerDur = parseFloat(res.headers.get('X-Audio-Duration') || '0');
  const duration = headerDur > 0.2 ? headerDur : await measureAudioBlobDuration(blob);
  return { blob, url: URL.createObjectURL(blob), duration, provider: 'Windows Local WAV' };
}

export async function measureAudioBlobDuration(blob) {
  // Fast, hardware-free duration measurement using OfflineAudioContext + <audio> fallback + strict 4s timeout
  // (NEVER hits Android Chrome's 6-AudioContext limit and NEVER hangs in background tabs!)
  const viaAudioEl = () => new Promise(resolve => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('audio');
    a.preload = 'metadata';
    const done = val => {
      clearTimeout(t);
      try { a.src = ''; URL.revokeObjectURL(url); } catch {}
      resolve(val);
    };
    const t = setTimeout(() => done(null), 3000);
    a.onloadedmetadata = () => done(Number.isFinite(a.duration) && a.duration > 0.2 ? Math.round(a.duration * 100) / 100 : null);
    a.onerror = () => done(null);
    a.src = url;
  });

  try {
    const ctx = getSharedMeasureOfflineCtx();
    if (ctx) {
      const arrayBuffer = await blob.arrayBuffer();
      const audioBuffer = await Promise.race([
        ctx.decodeAudioData(arrayBuffer.slice(0)),
        new Promise((_, rej) => setTimeout(() => rej(new Error('decode timeout')), 4000)),
      ]);
      if (audioBuffer && Number.isFinite(audioBuffer.duration) && audioBuffer.duration > 0.2) {
        return Math.round(audioBuffer.duration * 100) / 100;
      }
    }
  } catch {}

  const elDur = await viaAudioEl();
  return elDur || 5.0;
}

export async function decodeAudioUrl(audioCtx, url) {
  if (!url) return null;
  const res = await fetch(url);
  const buf = await res.arrayBuffer();
  return await audioCtx.decodeAudioData(buf);
}

// Broadcast Studio Voice Mastering Chain (Warmth EQ + Vocal Presence + Soft Compressor)
export function createVoiceMasterChain(audioCtx, destination) {
  const highpass = audioCtx.createBiquadFilter();
  highpass.type = 'highpass';
  highpass.frequency.value = 85;

  const warmth = audioCtx.createBiquadFilter();
  warmth.type = 'lowshelf';
  warmth.frequency.value = 165;
  warmth.gain.value = 2.6;

  const presence = audioCtx.createBiquadFilter();
  presence.type = 'peaking';
  presence.frequency.value = 3100;
  presence.Q.value = 1.1;
  presence.gain.value = 2.8;

  const deEsser = audioCtx.createBiquadFilter();
  deEsser.type = 'highshelf';
  deEsser.frequency.value = 7800;
  deEsser.gain.value = -1.5;

  const compressor = audioCtx.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.knee.value = 14;
  compressor.ratio.value = 3.5;
  compressor.attack.value = 0.005;
  compressor.release.value = 0.14;

  const makeup = audioCtx.createGain();
  makeup.gain.value = 1.18;

  highpass.connect(warmth);
  warmth.connect(presence);
  presence.connect(deEsser);
  deEsser.connect(compressor);
  compressor.connect(makeup);
  makeup.connect(destination);

  return highpass;
}

// Procedural Cinema Transition SFX (Whoosh / Documentary Sub-Boom / Clean Pop)
export function createTransitionSfxBuffer(audioCtx, type = 'whoosh') {
  const sampleRate = audioCtx.sampleRate;
  const dur = type === 'boom' ? 1.1 : (type === 'pop' ? 0.18 : 0.45);
  const len = Math.ceil(sampleRate * dur);
  const buffer = audioCtx.createBuffer(2, len, sampleRate);
  const L = buffer.getChannelData(0);
  const R = buffer.getChannelData(1);

  if (type === 'boom') {
    for (let i = 0; i < len; i++) {
      const t = i / sampleRate;
      const freq = 92 * Math.exp(-t * 2.8) + 34;
      const env = Math.min(1, t / 0.015) * Math.exp(-t * 3.4);
      const val = Math.sin(2 * Math.PI * freq * t) * env * 0.42;
      L[i] = val;
      R[i] = val;
    }
  } else if (type === 'pop') {
    for (let i = 0; i < len; i++) {
      const t = i / sampleRate;
      const freq = 620 * Math.exp(-t * 14) + 180;
      const env = Math.exp(-t * 22);
      const val = Math.sin(2 * Math.PI * freq * t) * env * 0.25;
      L[i] = val;
      R[i] = val;
    }
  } else {
    // Silky filtered air whoosh
    let lpL = 0;
    let lpR = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sampleRate;
      const p = t / dur;
      const env = Math.sin(p * Math.PI) * 0.28;
      const alpha = 0.04 + Math.sin(p * Math.PI) * 0.26;
      const nL = (Math.random() * 2 - 1) * env;
      const nR = (Math.random() * 2 - 1) * env;
      lpL += alpha * (nL - lpL);
      lpR += alpha * (nR - lpR);
      L[i] = lpL;
      R[i] = lpR;
    }
  }
  return buffer;
}

// Synthesize a clean, royalty-free procedural ambient BGM AudioBuffer
export function createProceduralBgmBuffer(audioCtx, styleId, totalSeconds) {
  const preset = BGM_STYLES.find(b => b.id === styleId);
  if (!preset || preset.id === 'none' || totalSeconds <= 0) return null;

  const sampleRate = audioCtx.sampleRate;
  const length = Math.ceil(sampleRate * (totalSeconds + 1.5));
  const buffer = audioCtx.createBuffer(2, length, sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  const beatSec = 60 / preset.bpm;
  const chordSec = beatSec * 4;

  const progressions = {
    minor: [
      [1, 1.189, 1.498],
      [0.794, 1, 1.189],
      [0.891, 1.122, 1.335],
      [0.749, 0.891, 1.122],
    ],
    major: [
      [1, 1.26, 1.498],
      [0.749, 0.944, 1.122],
      [0.841, 1, 1.26],
      [0.667, 0.841, 1],
    ],
    phrygian: [
      [1, 1.059, 1.498],
      [0.944, 1.189, 1.414],
      [1, 1.189, 1.498],
      [0.891, 1.059, 1.335],
    ],
  };

  const chords = progressions[preset.mode] || progressions.minor;
  const root = preset.rootHz;

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const chordIdx = Math.floor(t / chordSec) % chords.length;
    const chordLocal = (t % chordSec) / chordSec;
    const chordEnv = Math.sin(Math.min(1, chordLocal * 5) * Math.PI * 0.5) * (1 - Math.max(0, (chordLocal - 0.85) / 0.15) * 0.35);
    const chord = chords[chordIdx];

    let padL = 0;
    let padR = 0;
    for (let c = 0; c < chord.length; c++) {
      const f = root * chord[c];
      padL += Math.sin(2 * Math.PI * f * t) * 0.14 + Math.sin(2 * Math.PI * (f * 2) * t) * 0.035;
      padR += Math.sin(2 * Math.PI * (f * 1.003) * t) * 0.14 + Math.sin(2 * Math.PI * (f * 2.002) * t) * 0.035;
    }

    const beatLocal = (t % beatSec) / beatSec;
    const pulseEnv = Math.exp(-beatLocal * (styleId === 'tech-pulse' ? 5.5 : 3.2));
    const bassFreq = root * chord[0] * 0.5;
    const bass = Math.sin(2 * Math.PI * bassFreq * t) * pulseEnv * 0.20;

    let arp = 0;
    if (styleId === 'tech-pulse' || styleId === 'inspiring-finance') {
      const stepSec = beatSec * 0.5;
      const stepIdx = Math.floor(t / stepSec) % chord.length;
      const stepLocal = (t % stepSec) / stepSec;
      const arpFreq = root * chord[stepIdx] * 2;
      arp = Math.sin(2 * Math.PI * arpFreq * t) * Math.exp(-stepLocal * 8) * 0.065;
    }

    const fadeIn = Math.min(1, t / 1.2);
    const fadeOut = Math.min(1, Math.max(0, (totalSeconds - t) / 1.5));
    const masterEnv = fadeIn * fadeOut;

    left[i] = (padL * chordEnv + bass + arp) * masterEnv;
    right[i] = (padR * chordEnv + bass - arp * 0.6) * masterEnv;
  }

  return buffer;
}
