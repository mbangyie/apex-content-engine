// Auto-Synced Word-Level Subtitle Engine + SRT/VTT Exporter + Canvas Renderer
// Syncs tightly with VideoStudioEngine's exact scene timing (including 0.25s natural breath gap)

export const SCENE_BREATH_GAP = 0.25;

export const CAPTION_STYLES = [
  { id: 'hormozi', name: 'Hormozi Viral Pop', desc: 'Bold yellow active word highlight + heavy stroke' },
  { id: 'mrbeast', name: 'MrBeast Impact', desc: 'Ultra-bold all-caps white/cyan pop-in' },
  { id: 'netflix', name: 'Netflix Cinematic', desc: 'Clean dark pill backdrop with crisp subtitles' },
  { id: 'tech', name: 'Minimal Tech Glass', desc: 'Futuristic glowing badge with cyan accent' },
  { id: 'news', name: 'Documentary Ticker', desc: 'Broadcast lower-third caption bar' },
  { id: 'none', name: 'No Burned Subtitles', desc: 'Clean video (export SRT separately)' },
];

export function getSceneSlotTiming(scene) {
  const hasVoice = !!scene.audioUrl && Number(scene.audioDuration) > 0;
  const speechDuration = hasVoice ? Number(scene.audioDuration) : (Number(scene.duration) || 5);
  const slotDuration = hasVoice ? Number((speechDuration + SCENE_BREATH_GAP).toFixed(3)) : speechDuration;
  return { speechDuration, slotDuration, hasVoice };
}

export function buildTimedSubtitles(scenes, wordsPerChunk = 4) {
  const cues = [];
  let cursor = 0;

  for (let sIdx = 0; sIdx < scenes.length; sIdx++) {
    const scene = scenes[sIdx];
    const { speechDuration, slotDuration } = getSceneSlotTiming(scene);
    const words = (scene.narration || '').trim().split(/\s+/).filter(Boolean);

    if (words.length === 0) {
      cursor += slotDuration;
      continue;
    }

    const weights = words.map(w => Math.max(2, w.replace(/[^a-zA-Z0-9\u00C0-\u024F\u3040-\u30ff\u4e00-\u9faf\uac00-\ud7af]/g, '').length + (/[.,!?]$/.test(w) ? 3 : 0)));
    const totalWeight = weights.reduce((a, b) => a + b, 0);

    const timedWords = [];
    let wCursor = cursor;
    for (let i = 0; i < words.length; i++) {
      const wDur = (weights[i] / totalWeight) * speechDuration;
      timedWords.push({
        word: words[i],
        start: wCursor,
        end: wCursor + wDur,
      });
      wCursor += wDur;
    }

    const chunkSize = Math.max(2, Math.min(8, Number(wordsPerChunk) || 4));
    for (let i = 0; i < timedWords.length; i += chunkSize) {
      const slice = timedWords.slice(i, i + chunkSize);
      cues.push({
        sceneIndex: sIdx,
        start: slice[0].start,
        end: slice[slice.length - 1].end,
        text: slice.map(x => x.word).join(' '),
        words: slice,
      });
    }

    cursor += slotDuration;
  }

  return cues;
}

function formatSrtTime(sec) {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const secs = Math.floor(sec % 60);
  const ms = Math.floor((sec % 1) * 1000);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

function formatVttTime(sec) {
  return formatSrtTime(sec).replace(',', '.');
}

export function exportSRT(cues) {
  return cues
    .map((cue, idx) => `${idx + 1}\n${formatSrtTime(cue.start)} --> ${formatSrtTime(cue.end)}\n${cue.text}\n`)
    .join('\n');
}

export function exportVTT(cues) {
  return 'WEBVTT\n\n' + cues
    .map((cue, idx) => `${idx + 1}\n${formatVttTime(cue.start)} --> ${formatVttTime(cue.end)}\n${cue.text}\n`)
    .join('\n');
}

export function drawSubtitleOnCanvas(ctx, width, height, cues, currentTime, options = {}) {
  const style = options.style || 'hormozi';
  if (style === 'none') return;

  const activeCue = cues.find(c => currentTime >= c.start && currentTime <= c.end + 0.04);
  if (!activeCue) return;

  const isVertical = height > width;
  const baseFontSize = Math.round((isVertical ? width * 0.068 : height * 0.062) * (options.fontScale || 1));
  // Safe-zone YouTube Shorts / TikTok / Reels: 67-69% dari atas agar tidak tertutup judul bawah & tombol kanan
  const yPos = isVertical ? height * Math.min(0.69, options.verticalPosition || 0.67) : height * (options.verticalPosition || 0.84);
  const highlightColor = options.highlightColor || '#facc15';

  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const words = activeCue.words;
  const isUpper = style === 'hormozi' || style === 'mrbeast';
  const fontWeight = style === 'netflix' ? '600' : '900';
  const fontFamily = style === 'netflix' ? '"Inter", "Segoe UI", sans-serif' : '"Montserrat", "Impact", "Segoe UI Black", sans-serif';
  ctx.font = `${fontWeight} ${baseFontSize}px ${fontFamily}`;

  const spaceWidth = ctx.measureText(' ').width * 1.1;
  const displayWords = words.map(w => ({
    ...w,
    label: isUpper ? w.word.toUpperCase() : w.word,
    width: ctx.measureText(isUpper ? w.word.toUpperCase() : w.word).width,
  }));

  const totalLineWidth = displayWords.reduce((sum, w) => sum + w.width, 0) + spaceWidth * Math.max(0, displayWords.length - 1);
  const maxWidth = isVertical ? width * 0.76 : width * 0.88;
  const scaleFactor = totalLineWidth > maxWidth ? maxWidth / totalLineWidth : 1;

  ctx.translate(width / 2, yPos);
  ctx.scale(scaleFactor, scaleFactor);

  if (style === 'netflix' || style === 'tech' || style === 'news') {
    const padX = baseFontSize * 0.7;
    const padY = baseFontSize * 0.48;
    const boxW = totalLineWidth + padX * 2;
    const boxH = baseFontSize + padY * 1.5;

    ctx.beginPath();
    const radius = style === 'news' ? 8 : 16;
    ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, radius);
    if (style === 'netflix') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
      ctx.fill();
    } else if (style === 'tech') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.fill();
      ctx.strokeStyle = highlightColor;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (style === 'news') {
      ctx.fillStyle = 'rgba(9, 13, 24, 0.9)';
      ctx.fill();
      ctx.fillStyle = highlightColor;
      ctx.fillRect(-boxW / 2, -boxH / 2, 10, boxH);
    }
  }

  let drawX = -totalLineWidth / 2;
  for (const w of displayWords) {
    const isActive = currentTime >= w.start && currentTime <= w.end;
    const isPast = currentTime > w.end;

    ctx.save();
    const wordCenterX = drawX + w.width / 2;

    if (style === 'hormozi' && isActive) {
      const progress = Math.min(1, (currentTime - w.start) / Math.max(0.08, w.end - w.start));
      const pop = 1 + Math.sin(progress * Math.PI) * 0.14;
      ctx.translate(wordCenterX, 0);
      ctx.scale(pop, pop);
      ctx.translate(-wordCenterX, 0);
    }

    if (style === 'hormozi' || style === 'mrbeast') {
      // Zero-blur ultra-fast crisp drop shadow + thick outline (20x faster than Gaussian ctx.shadowBlur on 2-core CPUs!)
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(6, baseFontSize * 0.18);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.96)';
      ctx.strokeText(w.label, drawX, 3);
      ctx.strokeText(w.label, drawX, 0);

      if (style === 'hormozi') {
        ctx.fillStyle = isActive ? highlightColor : (isPast ? '#ffffff' : 'rgba(255,255,255,0.92)');
      } else {
        ctx.fillStyle = isActive ? '#38bdf8' : '#ffffff';
      }
      ctx.fillText(w.label, drawX, 0);
    } else {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
      ctx.fillText(w.label, drawX + 2, 2);
      ctx.fillStyle = isActive ? highlightColor : '#f8fafc';
      ctx.fillText(w.label, drawX, 0);
    }

    ctx.restore();
    drawX += w.width + spaceWidth;
  }

  ctx.restore();
}
