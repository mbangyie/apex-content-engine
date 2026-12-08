// Natural Cinema HTML5 Canvas Video Composer v2.1
// FIXED: Pre-Decode-First Synchronized Audio-Video Clock -> ZERO double audio, ZERO overlap, ZERO start-clipping!
// Includes Offline Master Audio .WAV Exporter + B-Roll Video Muting + Cross-Dissolve + Color LUTs + Broadcast Mastering

import { buildTimedSubtitles, drawSubtitleOnCanvas, getSceneSlotTiming, SCENE_BREATH_GAP } from './subtitle-engine.js';
import {
  createProceduralBgmBuffer,
  createTransitionSfxBuffer,
  createVoiceMasterChain,
  decodeAudioUrl,
} from './audio-engine.js';

export const COLOR_GRADES = [
  { id: 'natural-cinema', name: 'Natural Cinema (Rich & Lifelike)', filter: 'contrast(1.06) saturate(1.12) brightness(0.98)' },
  { id: 'teal-orange', name: 'Hollywood Teal & Orange', filter: 'contrast(1.12) saturate(1.22) sepia(0.08) hue-rotate(-6deg)' },
  { id: 'dark-gold', name: 'Luxury Finance Dark Gold', filter: 'contrast(1.14) saturate(1.05) sepia(0.14) brightness(0.93)' },
  { id: 'clean-modern', name: 'Clean Apple / Tech Neutral', filter: 'contrast(1.04) saturate(1.05) brightness(1.02)' },
  { id: 'none', name: 'Original Raw Footage', filter: 'none' },
];

export function pauseAllDomMedia() {
  document.querySelectorAll('audio, video').forEach(el => {
    try {
      if (!el.muted) el.pause();
    } catch {}
  });
}

function encodeAudioBufferToWav(audioBuffer) {
  const numChannels = Math.min(2, audioBuffer.numberOfChannels);
  const sampleRate = audioBuffer.sampleRate;
  const numFrames = audioBuffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels = [];
  for (let c = 0; c < numChannels; c++) channels.push(audioBuffer.getChannelData(c));

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

export class VideoStudioEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.isPlaying = false;
    this.isLoadingPlay = false;
    this.isRendering = false;
    this.playSessionId = 0;
    this.currentTime = 0;
    this.totalDuration = 0;
    this.rafId = null;
    this.audioCtx = null;
    this.activeSources = [];
    this.imageCache = new Map();
    this.videoCache = new Map();
    this.audioArrayBufCache = new Map();
    this.grainPattern = this.createFilmGrainPattern();
    this.cachedGrainCanvasPattern = this.ctx.createPattern(this.grainPattern, 'repeat');
    this.project = null;
    this.activeScenes = [];
    this.timelineSlots = [];
    this.cues = [];
    this.onTimeUpdate = null;
    this.onPlaybackEnd = null;
  }

  createFilmGrainPattern() {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const g = c.getContext('2d');
    const imgData = g.createImageData(160, 160);
    for (let i = 0; i < imgData.data.length; i += 4) {
      const v = Math.random() * 255;
      imgData.data[i] = v;
      imgData.data[i + 1] = v;
      imgData.data[i + 2] = v;
      imgData.data[i + 3] = 14;
    }
    g.putImageData(imgData, 0, 0);
    return c;
  }

  getResolution(aspectRatio, quality = 'hd') {
    const isVert = aspectRatio === '9:16';
    if (quality === 'fhd') {
      return isVert ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
    }
    return isVert ? { width: 720, height: 1280 } : { width: 1280, height: 720 };
  }

  rebuildTimelineSlots() {
    let cursor = 0;
    this.timelineSlots = this.activeScenes.map((scene, index) => {
      const { speechDuration, slotDuration, hasVoice } = getSceneSlotTiming(scene);
      const slot = {
        scene,
        index,
        start: cursor,
        end: cursor + slotDuration,
        speechDuration,
        slotDuration,
        hasVoice,
      };
      cursor += slotDuration;
      return slot;
    });
    this.totalDuration = Number(cursor.toFixed(3));
  }

  async loadProject(project, mode = 'full') {
    this.project = project;
    const allScenes = project.scenes || [];
    if (mode === 'shorts') {
      const candidates = allScenes.filter(s => s.includeInShorts);
      const pool = candidates.length > 0 ? candidates : allScenes;
      // Auto-adaptive Shorts duration: keep scenes fitting cleanly within 58s YouTube Shorts limit!
      const fitted = [];
      let acc = 0;
      for (const sc of pool) {
        const d = getSceneSlotTiming(sc).slotDuration;
        if (fitted.length === 0 || acc + d <= 58.0) {
          fitted.push(sc);
          acc += d;
        }
      }
      this.activeScenes = fitted;
    } else {
      this.activeScenes = allScenes;
    }
    if (this.activeScenes.length === 0) this.activeScenes = allScenes;

    const aspect = mode === 'shorts' ? '9:16' : (project.format || '16:9');
    const res = this.getResolution(aspect, project.renderQuality || 'hd');
    this.canvas.width = res.width;
    this.canvas.height = res.height;

    this.rebuildTimelineSlots();
    this.cues = buildTimedSubtitles(
      this.activeScenes,
      project.subtitle?.wordsPerChunk || (aspect === '9:16' ? 3 : 5)
    );

    await Promise.all(
      this.activeScenes.map(scene => {
        if (scene.mediaType === 'video' && scene.mediaUrl) {
          return this.preloadVideo(scene.mediaUrl);
        }
        return this.preloadImage(scene.mediaUrl);
      })
    );

    this.renderFrame(Math.min(this.currentTime, Math.max(0, this.totalDuration - 0.05)));
  }

  preloadImage(url) {
    if (!url) return Promise.resolve(null);
    if (this.imageCache.has(url)) return Promise.resolve(this.imageCache.get(url));
    return new Promise(resolve => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.imageCache.set(url, img);
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  preloadVideo(url) {
    if (!url) return Promise.resolve(null);
    if (this.videoCache.has(url)) return Promise.resolve(this.videoCache.get(url));
    return new Promise(resolve => {
      const vid = document.createElement('video');
      vid.crossOrigin = 'anonymous';
      vid.muted = true; // Strictly mute all B-Roll videos so they NEVER double-play audio!
      vid.volume = 0;
      vid.loop = true;
      vid.playsInline = true;
      vid.preload = 'auto';
      const done = () => {
        this.videoCache.set(url, vid);
        resolve(vid);
      };
      vid.onloadeddata = done;
      vid.onerror = () => resolve(null);
      setTimeout(done, 4500);
      vid.src = url;
    });
  }

  getSceneAtTime(t) {
    for (let i = 0; i < this.timelineSlots.length; i++) {
      const slot = this.timelineSlots[i];
      if (t >= slot.start && t < slot.end) {
        const localTime = t - slot.start;
        return {
          scene: slot.scene,
          prevScene: i > 0 ? this.timelineSlots[i - 1].scene : null,
          index: i,
          localTime,
          duration: slot.slotDuration,
          progress: Math.min(1, Math.max(0, localTime / slot.slotDuration)),
        };
      }
    }
    const last = this.timelineSlots[this.timelineSlots.length - 1];
    return last
      ? { scene: last.scene, prevScene: null, index: last.index, localTime: last.slotDuration, duration: last.slotDuration, progress: 1 }
      : null;
  }

  drawSceneLayer(ctx, scene, index, w, h, t, progress, alpha = 1) {
    if (!scene || alpha <= 0.01) return;
    const accent = scene.accentColor || '#06b6d4';
    const gradeObj = COLOR_GRADES.find(g => g.id === (this.project?.colorGrade || 'natural-cinema')) || COLOR_GRADES[0];

    ctx.save();
    ctx.globalAlpha = alpha;
    if (gradeObj.filter && gradeObj.filter !== 'none') {
      ctx.filter = gradeObj.filter;
    }

    const vid = scene.mediaType === 'video' && scene.mediaUrl ? this.videoCache.get(scene.mediaUrl) : null;
    const img = scene.mediaType !== 'video' && scene.mediaUrl ? this.imageCache.get(scene.mediaUrl) : null;

    // Dynamic editorial pacing: Scene 0 Hook gets energetic momentum, mid scenes get silky cinema glide, climax gets pull-back reveal
    const isHook = index === 0;
    const isClimax = index === this.activeScenes.length - 1;
    const motionMode = isHook ? 'zoom-in' : (isClimax ? 'zoom-out' : (scene.motion || 'zoom-in'));
    const intensity = isHook ? 1.25 : 0.92;

    if (vid && vid.readyState >= 2) {
      vid.muted = true;
      vid.volume = 0;
      if ((this.isPlaying || this.isRendering) && vid.paused) {
        vid.play().catch(() => {});
      }
      this.drawOrganicMedia(ctx, vid, vid.videoWidth || w, vid.videoHeight || h, w, h, motionMode, progress, t, intensity);
    } else if (img) {
      this.drawOrganicMedia(ctx, img, img.width, img.height, w, h, motionMode, progress, t, intensity);
    } else {
      ctx.filter = 'none';
      this.drawProceduralCinemaBackdrop(ctx, w, h, accent, t, index);
    }
    ctx.restore();
  }

  drawOrganicMedia(ctx, mediaEl, mediaW, mediaH, w, h, motion, progress, t, intensity = 1) {
    const mediaRatio = mediaW / mediaH;
    const canvasRatio = w / h;
    let baseW, baseH;
    if (mediaRatio > canvasRatio) {
      baseH = h;
      baseW = h * mediaRatio;
    } else {
      baseW = w;
      baseH = w / mediaRatio;
    }

    const ease = progress * progress * (3 - 2 * progress);
    const driftX = Math.sin(t * 0.65) * w * 0.007 * intensity;
    const driftY = Math.cos(t * 0.52) * h * 0.005 * intensity;

    let scale = 1.08;
    let offsetX = driftX;
    let offsetY = driftY;

    if (motion === 'zoom-in') {
      scale = 1.03 + ease * 0.12 * intensity;
    } else if (motion === 'zoom-out') {
      scale = 1.16 - ease * 0.11 * intensity;
    } else if (motion === 'pan-right') {
      scale = 1.15;
      offsetX += (ease - 0.5) * w * 0.095 * intensity;
    } else if (motion === 'pan-left') {
      scale = 1.15;
      offsetX += (0.5 - ease) * w * 0.095 * intensity;
    }

    const drawW = baseW * scale;
    const drawH = baseH * scale;
    const x = (w - drawW) / 2 + offsetX;
    const y = (h - drawH) / 2 + offsetY;
    ctx.drawImage(mediaEl, x, y, drawW, drawH);
  }

  renderFrame(t) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const isVert = h > w;

    ctx.clearRect(0, 0, w, h);
    const info = this.getSceneAtTime(t);
    if (!info) {
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, w, h);
      return;
    }

    const { scene, prevScene, index, localTime, progress } = info;
    const accent = scene.accentColor || '#06b6d4';

    // 1. Smooth Cross-Dissolve Transition (0.42s)
    const dissolveSec = 0.42;
    if (prevScene && localTime < dissolveSec) {
      const mix = localTime / dissolveSec;
      const smoothMix = mix * mix * (3 - 2 * mix);
      this.drawSceneLayer(ctx, prevScene, index - 1, w, h, t, 1, 1);
      this.drawSceneLayer(ctx, scene, index, w, h, t, progress, smoothMix);
    } else {
      this.drawSceneLayer(ctx, scene, index, w, h, t, progress, 1);
    }

    // 2. Subtle Organic Film Grain (uses pre-cached CanvasPattern for high 1080p FPS!)
    if (this.project?.filmGrain !== false && this.cachedGrainCanvasPattern) {
      ctx.save();
      ctx.translate((t * 90) % 160, (t * 65) % 160);
      ctx.fillStyle = this.cachedGrainCanvasPattern;
      ctx.fillRect(-160, -160, w + 320, h + 320);
      ctx.restore();
    }

    // 3. Soft Cinema Lens Vignette + Readable Contrast Gradient
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(3, 7, 18, 0.48)');
    grad.addColorStop(0.28, 'rgba(3, 7, 18, 0.06)');
    grad.addColorStop(0.68, 'rgba(3, 7, 18, 0.20)');
    grad.addColorStop(1, 'rgba(3, 7, 18, 0.82)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const radialVig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.36, w / 2, h / 2, Math.max(w, h) * 0.72);
    radialVig.addColorStop(0, 'rgba(0,0,0,0)');
    radialVig.addColorStop(1, 'rgba(2, 6, 23, 0.42)');
    ctx.fillStyle = radialVig;
    ctx.fillRect(0, 0, w, h);

    if (this.project?.cinemaBars && !isVert) {
      const barH = Math.round(h * 0.065);
      ctx.fillStyle = '#02040a';
      ctx.fillRect(0, 0, w, barH);
      ctx.fillRect(0, h - barH, w, barH);
    }

    // 4. Clean Subtle Lower-Third / Editorial Accent (Only if user explicitly enables Headlines — OFF by default for ultra-clean realism!)
    if (this.project?.showHeadlines === true && scene.headline) {
      const enterAnim = Math.min(1, localTime / 0.45);
      const easeOut = 1 - Math.pow(1 - enterAnim, 3);
      const slideY = (1 - easeOut) * -22;
      ctx.save();
      ctx.globalAlpha = easeOut;

      const topY = isVert ? h * 0.13 : h * 0.115;
      const badgeFontSize = Math.round(isVert ? w * 0.025 : h * 0.022);
      ctx.font = `700 ${badgeFontSize}px "Inter", "Segoe UI", sans-serif`;
      const labelText = (scene.label || `CHAPTER ${index + 1}`).toUpperCase();
      const labelW = ctx.measureText(labelText).width + 32;
      const labelH = badgeFontSize + 16;

      ctx.beginPath();
      ctx.roundRect((w - labelW) / 2, topY - labelH / 2 + slideY, labelW, labelH, 999);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fill();
      ctx.strokeStyle = accent + 'bb';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText, w / 2, topY + slideY);

      const headSize = Math.round(isVert ? w * 0.062 : h * 0.062);
      ctx.font = `900 ${headSize}px "Montserrat", "Segoe UI Black", sans-serif`;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.82)';
      ctx.shadowBlur = 20;
      ctx.fillStyle = '#ffffff';
      const headY = topY + labelH + headSize * 0.65 + slideY;
      this.drawWrappedText(ctx, scene.headline.toUpperCase(), w / 2, headY, w * 0.85, headSize * 1.12);
      ctx.restore();
    }

    // 5. Optional Audio Visualizer Bar (OFF by default for clean realistic documentary look!)
    if (this.project?.showWaveform === true) {
      const bars = 26;
      const barAreaW = isVert ? w * 0.52 : w * 0.30;
      const barW = (barAreaW / bars) * 0.54;
      const startX = (w - barAreaW) / 2;
      const baseY = isVert ? h * 0.895 : h * 0.945;
      ctx.save();
      for (let b = 0; b < bars; b++) {
        const wave = Math.abs(Math.sin(t * 7.2 + b * 0.55) * Math.cos(t * 2.9 - b * 0.3));
        const barH = 5 + wave * (isVert ? 28 : 20);
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.roundRect(startX + b * (barAreaW / bars), baseY - barH / 2, barW, barH, 4);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. Burned-In Word-Synced Subtitles
    drawSubtitleOnCanvas(ctx, w, h, this.cues, t, this.project?.subtitle || {});

    // 7. Anti-Rejection Monetization Shield Layer (Transformative Edge Glow + Original Channel Brand Bug)
    if (this.project?.monetizationShield !== false) {
      ctx.save();
      // Subtle dynamic cinema light-leak edge sweep (makes every rendered frame uniquely transformative vs raw stock)
      ctx.globalCompositeOperation = 'screen';
      const leakX = w * (0.12 + Math.sin(t * 0.45) * 0.08);
      const leakY = h * (0.18 + Math.cos(t * 0.35) * 0.08);
      const leak = ctx.createRadialGradient(leakX, leakY, 10, leakX, leakY, Math.max(w, h) * 0.36);
      leak.addColorStop(0, accent + '26');
      leak.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = leak;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();

      // Subtle Original Channel Ownership Brand Watermark (Top-Right Editorial Bug)
      const handle = (this.project?.channelHandle || '@ApexGlobalStudio').trim();
      if (handle) {
        ctx.save();
        const wmFontSize = Math.round(isVert ? w * 0.025 : h * 0.022);
        ctx.font = `700 ${wmFontSize}px "Inter", "Segoe UI", sans-serif`;
        const wmText = handle;
        const wmW = ctx.measureText(wmText).width + 24;
        const wmH = wmFontSize + 14;
        const wmX = w - wmW - (isVert ? 24 : 30);
        const wmY = isVert ? 34 : 26;

        ctx.beginPath();
        ctx.roundRect(wmX, wmY, wmW, wmH, 999);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(wmText, wmX + wmW / 2, wmY + wmH / 2 + 1);
        ctx.restore();
      }
    }

    // 8. Sleek Retention Progress Bar
    const overallProgress = this.totalDuration > 0 ? Math.min(1, t / this.totalDuration) : 0;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(0, h - 6, w, 6);
    const progGrad = ctx.createLinearGradient(0, 0, w, 0);
    progGrad.addColorStop(0, accent);
    progGrad.addColorStop(1, '#facc15');
    ctx.fillStyle = progGrad;
    ctx.fillRect(0, h - 6, w * overallProgress, 6);
  }

  drawProceduralCinemaBackdrop(ctx, w, h, accent, t, sceneIdx) {
    const bgGrad = ctx.createRadialGradient(
      w * (0.3 + Math.sin(t * 0.38 + sceneIdx) * 0.2),
      h * (0.35 + Math.cos(t * 0.32 + sceneIdx) * 0.15),
      w * 0.05,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.85
    );
    bgGrad.addColorStop(0, accent + '55');
    bgGrad.addColorStop(0.45, '#0f172a');
    bgGrad.addColorStop(1, '#020617');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 1;
    const step = Math.round(Math.min(w, h) / 11);
    const drift = (t * 16) % step;
    for (let x = -step; x < w + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + drift, 0);
      ctx.lineTo(x + drift, h);
      ctx.stroke();
    }
    for (let y = -step; y < h + step; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y + drift);
      ctx.lineTo(w, y + drift);
      ctx.stroke();
    }
    for (let i = 0; i < 16; i++) {
      const px = (Math.sin(i * 12.989 + t * 0.2) * 0.5 + 0.5) * w;
      const py = (Math.cos(i * 78.233 + t * 0.16 + sceneIdx) * 0.5 + 0.5) * h;
      const r = 4 + (i % 5) * 4;
      const g = ctx.createRadialGradient(px, py, 0, px, py, r * 4.5);
      g.addColorStop(0, accent + '77');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, r * 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    const lines = [];
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    lines.slice(0, 2).forEach((ln, idx) => {
      ctx.fillText(ln, x, y + idx * lineHeight);
    });
  }

  // STEP 1 (OPTIMIZED): Pre-decode ALL audio buffers in parallel with ArrayBuffer caching!
  async preDecodeAllAudio(audioCtx) {
    const voiceBuffers = await Promise.all(
      this.activeScenes.map(async scene => {
        if (!scene.audioUrl) return null;
        try {
          let rawBuf = this.audioArrayBufCache.get(scene.audioUrl);
          if (!rawBuf) {
            const res = await fetch(scene.audioUrl);
            rawBuf = await res.arrayBuffer();
            this.audioArrayBufCache.set(scene.audioUrl, rawBuf);
          }
          const buf = await audioCtx.decodeAudioData(rawBuf.slice(0));
          if (buf && buf.duration > 0.1) {
            scene.audioDuration = Number(buf.duration.toFixed(3));
            scene.duration = scene.audioDuration;
          }
          return buf;
        } catch (err) {
          console.warn('Voice decode skipped:', err);
          return null;
        }
      })
    );

    // Recompute exact timeline slots & subtitle cues with decoded buffer durations
    this.rebuildTimelineSlots();
    const aspect = this.canvas.height > this.canvas.width ? '9:16' : '16:9';
    this.cues = buildTimedSubtitles(
      this.activeScenes,
      this.project?.subtitle?.wordsPerChunk || (aspect === '9:16' ? 3 : 5)
    );

    // Decode or synthesize BGM
    let bgmBuffer = null;
    const bgmVolume = Number(this.project?.bgmVolume ?? 0.22);
    const bgmStyle = this.project?.bgmStyle || 'dark-documentary';
    if (bgmVolume > 0 && (this.project?.customBgmUrl || bgmStyle !== 'none')) {
      if (this.project?.customBgmUrl) {
        try {
          bgmBuffer = await decodeAudioUrl(audioCtx, this.project.customBgmUrl);
        } catch {}
      }
      if (!bgmBuffer && bgmStyle !== 'none') {
        bgmBuffer = createProceduralBgmBuffer(audioCtx, bgmStyle, this.totalDuration);
      }
    }

    const enableSfx = this.project?.enableSfx !== false;
    const whooshBuf = enableSfx ? createTransitionSfxBuffer(audioCtx, 'whoosh') : null;
    const boomBuf = enableSfx ? createTransitionSfxBuffer(audioCtx, 'boom') : null;

    return { voiceBuffers, bgmBuffer, whooshBuf, boomBuf, bgmVolume, enableSfx };
  }

  // STEP 2 (CRITICAL FIX): Synchronously schedule ALL pre-decoded buffers using a SINGLE exact baseTime!
  scheduleDecodedAudioSync(audioCtx, destination, decoded, baseTime, startOffsetSec = 0) {
    const sources = [];
    const voiceMasterIn = createVoiceMasterChain(audioCtx, destination);
    const { voiceBuffers, bgmBuffer, whooshBuf, boomBuf, bgmVolume, enableSfx } = decoded;

    // 1. BGM with Smooth Sidechain Auto-Ducking
    if (bgmBuffer && bgmVolume > 0 && this.totalDuration > startOffsetSec) {
      const bgmSrc = audioCtx.createBufferSource();
      bgmSrc.buffer = bgmBuffer;
      bgmSrc.loop = true;

      const bgmGain = audioCtx.createGain();
      const hasAnyVoice = voiceBuffers.some(Boolean);
      const duckLevel = bgmVolume * 0.38;
      bgmGain.gain.setValueAtTime(hasAnyVoice ? duckLevel : bgmVolume, baseTime);

      for (let i = 0; i < this.timelineSlots.length; i++) {
        if (!voiceBuffers[i]) continue;
        const slot = this.timelineSlots[i];
        if (slot.end <= startOffsetSec) continue;
        const sTime = baseTime + Math.max(0, slot.start - startOffsetSec);
        const eTime = baseTime + Math.max(0.05, slot.start + slot.speechDuration - startOffsetSec);
        bgmGain.gain.linearRampToValueAtTime(duckLevel, sTime + 0.12);
        bgmGain.gain.setValueAtTime(duckLevel, Math.max(sTime + 0.15, eTime - 0.15));
        bgmGain.gain.linearRampToValueAtTime(bgmVolume * 0.72, eTime + Math.min(0.18, SCENE_BREATH_GAP));
      }

      bgmSrc.connect(bgmGain);
      bgmGain.connect(destination);
      const bgmOffset = startOffsetSec % bgmBuffer.duration;
      const playLen = Math.max(0.05, this.totalDuration - startOffsetSec);
      bgmSrc.start(baseTime, bgmOffset, playLen);
      sources.push(bgmSrc);
    }

    // 2. Scene Voiceovers + Subtle Transition SFX (Strictly Non-Overlapping!)
    for (let i = 0; i < this.timelineSlots.length; i++) {
      const slot = this.timelineSlots[i];

      // Schedule subtle Transition SFX on scene boundaries (whoosh between scenes, gentle sub-boom on scene 0)
      if (enableSfx && slot.start >= startOffsetSec - 0.01 && slot.start < this.totalDuration) {
        const sfxBuf = i === 0 ? boomBuf : whooshBuf;
        if (sfxBuf) {
          const sfxSrc = audioCtx.createBufferSource();
          sfxSrc.buffer = sfxBuf;
          const sfxGain = audioCtx.createGain();
          sfxGain.gain.value = i === 0 ? 0.24 : 0.20;
          sfxSrc.connect(sfxGain);
          sfxGain.connect(destination);
          sfxSrc.start(baseTime + Math.max(0, slot.start - startOffsetSec));
          sources.push(sfxSrc);
        }
      }

      const vBuf = voiceBuffers[i];
      if (vBuf && slot.end > startOffsetSec) {
        const vSrc = audioCtx.createBufferSource();
        vSrc.buffer = vBuf;

        // Micro fade-in/out envelope per clip so there are zero clicks or pops
        const clipGain = audioCtx.createGain();
        vSrc.connect(clipGain);
        clipGain.connect(voiceMasterIn);

        const maxClipDur = Math.min(vBuf.duration, slot.speechDuration);

        if (slot.start >= startOffsetSec) {
          const when = baseTime + (slot.start - startOffsetSec);
          clipGain.gain.setValueAtTime(0.001, when);
          clipGain.gain.linearRampToValueAtTime(1.0, when + 0.015);
          clipGain.gain.setValueAtTime(1.0, Math.max(when + 0.02, when + maxClipDur - 0.02));
          clipGain.gain.linearRampToValueAtTime(0.001, when + maxClipDur);
          vSrc.start(when, 0, maxClipDur);
        } else {
          const trimOffset = startOffsetSec - slot.start;
          const remaining = maxClipDur - trimOffset;
          if (remaining > 0.03) {
            clipGain.gain.setValueAtTime(0.001, baseTime);
            clipGain.gain.linearRampToValueAtTime(1.0, baseTime + 0.015);
            clipGain.gain.setValueAtTime(1.0, Math.max(baseTime + 0.02, baseTime + remaining - 0.02));
            clipGain.gain.linearRampToValueAtTime(0.001, baseTime + remaining);
            vSrc.start(baseTime, trimOffset, remaining);
          }
        }
        sources.push(vSrc);
      }
    }

    return sources;
  }

  pauseAllVideos() {
    for (const vid of this.videoCache.values()) {
      try { vid.pause(); } catch {}
    }
  }

  async play() {
    if (this.isPlaying || this.isLoadingPlay || this.isRendering || this.totalDuration <= 0) return;
    pauseAllDomMedia();
    if (this.currentTime >= this.totalDuration - 0.1) this.currentTime = 0;

    this.isLoadingPlay = true;
    const mySession = ++this.playSessionId;

    this.stopAudioOnly();
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.audioCtx = ctx;

    try {
      const decoded = await this.preDecodeAllAudio(ctx);
      // Guard against pause/seek called while decoding
      if (mySession !== this.playSessionId) {
        try { await ctx.close(); } catch {}
        this.isLoadingPlay = false;
        return;
      }

      if (ctx.state === 'suspended') await ctx.resume();

      const startOffset = Math.min(this.currentTime, Math.max(0, this.totalDuration - 0.05));
      const baseTime = ctx.currentTime + 0.08;
      this.activeSources = this.scheduleDecodedAudioSync(ctx, ctx.destination, decoded, baseTime, startOffset);

      this.isLoadingPlay = false;
      this.isPlaying = true;

      const tick = () => {
        if (!this.isPlaying || mySession !== this.playSessionId || !this.audioCtx) return;
        const elapsed = Math.max(0, this.audioCtx.currentTime - baseTime);
        this.currentTime = startOffset + elapsed;

        if (this.currentTime >= this.totalDuration) {
          this.currentTime = this.totalDuration;
          this.renderFrame(this.totalDuration - 0.02);
          if (this.onTimeUpdate) this.onTimeUpdate(this.currentTime, this.totalDuration);
          this.pause();
          if (this.onPlaybackEnd) this.onPlaybackEnd();
          return;
        }
        this.renderFrame(this.currentTime);
        if (this.onTimeUpdate) this.onTimeUpdate(this.currentTime, this.totalDuration);
        this.rafId = requestAnimationFrame(tick);
      };

      this.rafId = requestAnimationFrame(tick);
    } catch (err) {
      this.isLoadingPlay = false;
      this.pause();
      console.error('Playback error:', err);
    }
  }

  stopAudioOnly() {
    for (const s of this.activeSources) {
      try { s.stop(); } catch {}
    }
    this.activeSources = [];
    if (this.audioCtx) {
      try { this.audioCtx.close(); } catch {}
      this.audioCtx = null;
    }
  }

  pause() {
    this.playSessionId++;
    this.isPlaying = false;
    this.isLoadingPlay = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.stopAudioOnly();
    this.pauseAllVideos();
  }

  seek(timeSec) {
    const wasPlaying = this.isPlaying;
    this.pause();
    this.currentTime = Math.max(0, Math.min(this.totalDuration, timeSec));
    this.renderFrame(this.currentTime);
    if (this.onTimeUpdate) this.onTimeUpdate(this.currentTime, this.totalDuration);
    if (wasPlaying) this.play();
  }

  // Export Studio-Mastered Full Audio Mix (.WAV) offline in <2 seconds!
  async exportMasterAudioWav(mode = 'full') {
    this.pause();
    await this.loadProject(this.project, mode);
    if (this.totalDuration <= 0) throw new Error('No scenes to export');

    // First decode using a temporary standard AudioContext to get exact totalDuration
    const tempCtx = new (window.AudioContext || window.webkitAudioContext)();
    const decodedTemp = await this.preDecodeAllAudio(tempCtx);
    const sampleRate = 44100;
    const totalLen = Math.max(1, Math.ceil((this.totalDuration + 0.3) * sampleRate));
    await tempCtx.close();

    const offlineCtx = new OfflineAudioContext(2, totalLen, sampleRate);
    const decoded = await this.preDecodeAllAudio(offlineCtx);
    this.scheduleDecodedAudioSync(offlineCtx, offlineCtx.destination, decoded, 0.02, 0);
    const renderedBuffer = await offlineCtx.startRendering();
    return encodeAudioBufferToWav(renderedBuffer);
  }

  // FIXED Real-Time Video Renderer: Pre-Decode FIRST -> Warm MediaRecorder -> Lock Audio & Video to AudioContext Clock!
  async renderVideoExport(mode = 'full', onProgress = () => {}) {
    if (this.isRendering) throw new Error('Render already in progress');
    this.pause();
    pauseAllDomMedia();
    await this.loadProject(this.project, mode);

    if (this.totalDuration <= 0) throw new Error('No scenes to render');

    for (const vid of this.videoCache.values()) {
      try {
        vid.muted = true;
        vid.volume = 0;
        vid.currentTime = 0;
      } catch {}
    }

    this.isRendering = true;
    onProgress(2, 0, this.totalDuration);

    const renderAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const mediaDest = renderAudioCtx.createMediaStreamDestination();

    // CRITICAL FIX: Decode ALL voices, BGM & SFX BEFORE starting MediaRecorder or setting baseTime!
    const decoded = await this.preDecodeAllAudio(renderAudioCtx);
    if (renderAudioCtx.state === 'suspended') await renderAudioCtx.resume();

    // Render clean initial frame before starting capture
    this.renderFrame(0);

    const canvasStream = this.canvas.captureStream(30);
    const combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...mediaDest.stream.getAudioTracks(),
    ]);

    const mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/mp4',
    ];
    const mimeType = mimeCandidates.find(m => MediaRecorder.isTypeSupported(m)) || '';
    const recorder = new MediaRecorder(combinedStream, {
      ...(mimeType ? { mimeType } : {}),
      videoBitsPerSecond: this.project?.renderQuality === 'fhd' ? 10500000 : 7500000,
      audioBitsPerSecond: 192000,
    });

    const chunks = [];
    recorder.ondataavailable = e => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const donePromise = new Promise((resolve, reject) => {
      recorder.onstop = () => {
        const outType = mimeType.startsWith('video/mp4') ? 'video/mp4' : 'video/webm';
        const ext = outType === 'video/mp4' ? 'mp4' : 'webm';
        resolve({ blob: new Blob(chunks, { type: outType }), ext, mimeType: outType });
      };
      recorder.onerror = e => reject(e.error || new Error('MediaRecorder error'));
    });

    // Start MediaRecorder FIRST so the encoder is warm, then fire synced audio + video at exact baseTime!
    recorder.start(200);
    await new Promise(r => setTimeout(r, 80));

    const baseTime = renderAudioCtx.currentTime + 0.06;
    const sources = this.scheduleDecodedAudioSync(renderAudioCtx, mediaDest, decoded, baseTime, 0);

    await new Promise(resolve => {
      const step = () => {
        const t = Math.max(0, renderAudioCtx.currentTime - baseTime);
        if (t >= this.totalDuration) {
          this.renderFrame(this.totalDuration - 0.01);
          onProgress(100, this.totalDuration, this.totalDuration);
          resolve();
          return;
        }
        this.renderFrame(t);
        onProgress(Math.min(99, Math.round((t / this.totalDuration) * 100)), t, this.totalDuration);
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });

    // Small tail buffer so final syllable finishes cleanly before stopping recorder
    await new Promise(r => setTimeout(r, 150));

    recorder.stop();
    sources.forEach(s => { try { s.stop(); } catch {} });
    this.pauseAllVideos();
    await renderAudioCtx.close();
    this.isRendering = false;

    return await donePromise;
  }
}
