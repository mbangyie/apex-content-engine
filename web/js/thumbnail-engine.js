// High-CTR 1280x720 YouTube Thumbnail Studio v6.4 PRO (CORS-Safe Canvas Renderer + Auto-Fit Typography)
import { proxyFetch } from './ai-engine.js';

export const THUMBNAIL_PRESETS = [
  { id: 'dark-gold', name: 'Wealth / Finance Dark Gold', bg1: '#090d16', bg2: '#1e1b0a', accent: '#facc15', text: '#ffffff', badgeBg: '#ef4444' },
  { id: 'mrbeast-pop', name: 'Viral Contrast Pop', bg1: '#082f49', bg2: '#0f172a', accent: '#38bdf8', text: '#ffffff', badgeBg: '#f97316' },
  { id: 'ai-cyber', name: 'AI & Future Tech Neon', bg1: '#050816', bg2: '#1e1b4b', accent: '#06b6d4', text: '#f8fafc', badgeBg: '#8b5cf6' },
  { id: 'mystery-red', name: 'Dark Documentary Mystery', bg1: '#0a0508', bg2: '#270a10', accent: '#f43f5e', text: '#ffffff', badgeBg: '#eab308' },
];

async function loadCorsSafeThumbImage(url) {
  if (!url) return null;
  const loadDirect = src => new Promise((resolve, reject) => {
    const i = new Image();
    if (!src.startsWith('blob:') && !src.startsWith('data:')) i.crossOrigin = 'anonymous';
    const timer = setTimeout(() => reject(new Error('timeout')), 7500);
    i.onload = () => { clearTimeout(timer); resolve(i); };
    i.onerror = err => { clearTimeout(timer); reject(err); };
    i.src = src;
  });

  try {
    return await loadDirect(url);
  } catch {
    if (!/^https:\/\//i.test(url)) return null;
    try {
      const res = await proxyFetch(url, { timeoutMs: 10000, forceProxy: true });
      if (!res.ok) return null;
      const blob = await res.blob();
      if (!blob || blob.size < 2000) return null;
      const blobUrl = URL.createObjectURL(blob);
      try {
        return await loadDirect(blobUrl);
      } finally {
        setTimeout(() => { try { URL.revokeObjectURL(blobUrl); } catch {} }, 1500);
      }
    } catch {
      return null;
    }
  }
}

export async function renderThumbnailCanvas(canvas, options = {}) {
  const ctx = canvas.getContext('2d');
  const w = 1280;
  const h = 720;
  canvas.width = w;
  canvas.height = h;

  const isId = options.language === 'id' || options.marketCode === 'ID';
  const preset = THUMBNAIL_PRESETS.find(p => p.id === options.preset) || THUMBNAIL_PRESETS[0];
  const headline = (options.headline || (isId ? 'FAKTA TERSEMBUNYI' : 'THE HIDDEN RULE')).toUpperCase();
  const subtext = (options.subtext || (isId ? '95% BELUM TAHU' : '95% MISS THIS')).toUpperCase();
  const badge = (options.badge || (isId ? 'TERBONGKAR' : 'EXPOSED')).toUpperCase();

  // 1. Background (CORS-Safe Custom/Scene Image or Dramatic Studio Gradient)
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, preset.bg1);
  bgGrad.addColorStop(1, preset.bg2);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  if (options.bgImageUrl) {
    try {
      const img = await loadCorsSafeThumbImage(options.bgImageUrl);
      if (img && img.width > 0 && img.height > 0) {
        const ratio = Math.max(w / img.width, h / img.height);
        const dw = img.width * ratio;
        const dh = img.height * ratio;
        ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      }
    } catch {}
  }

  // 2. Dramatic Left-to-Right Contrast Scrim (Classic High-CTR Layout)
  const scrim = ctx.createLinearGradient(0, 0, w, 0);
  scrim.addColorStop(0, 'rgba(2, 6, 23, 0.94)');
  scrim.addColorStop(0.56, 'rgba(2, 6, 23, 0.72)');
  scrim.addColorStop(1, 'rgba(2, 6, 23, 0.25)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, w, h);

  // Accent radial spotlight behind subject area (right side)
  const spot = ctx.createRadialGradient(w * 0.78, h * 0.48, 30, w * 0.78, h * 0.48, 360);
  spot.addColorStop(0, preset.accent + '66');
  spot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, h);

  // Subtle geometric border accent
  ctx.strokeStyle = preset.accent + '66';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // 3. Top-Left Attention Badge
  if (badge) {
    ctx.save();
    ctx.font = '900 34px "Montserrat", "Segoe UI Black", sans-serif';
    const bw = Math.min(w - 144, ctx.measureText(badge).width + 54);
    const bh = 62;
    ctx.fillStyle = preset.badgeBg;
    ctx.beginPath();
    ctx.roundRect(72, 74, bw, bh, 12);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(badge, 99, 106, bw - 48);
    ctx.restore();
  }

  // 4. Giant High-CTR Headline (Dynamic auto-fit font so long Indonesian words NEVER clip!)
  ctx.save();
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  const maxLineW = 740;
  const words = headline.split(/\s+/).filter(Boolean);
  let headFontSize = 104;
  let lines = [];
  for (; headFontSize >= 68; headFontSize -= 6) {
    ctx.font = `900 ${headFontSize}px "Montserrat", "Impact", "Segoe UI Black", sans-serif`;
    const longestWordW = words.reduce((mx, wd) => Math.max(mx, ctx.measureText(wd).width), 0);
    if (longestWordW > maxLineW && headFontSize > 68) continue;
    const trial = [];
    let cur = '';
    for (const word of words) {
      const test = cur ? `${cur} ${word}` : word;
      if (ctx.measureText(test).width > maxLineW && cur) {
        trial.push(cur);
        cur = word;
      } else {
        cur = test;
      }
    }
    if (cur) trial.push(cur);
    lines = trial;
    if (trial.length <= 3) break;
  }

  const lineGap = Math.round(headFontSize * 1.10);
  const startY = lines.length <= 2 ? 205 : 168;
  lines.slice(0, 3).forEach((ln, idx) => {
    const y = startY + idx * lineGap;
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(12, Math.round(headFontSize * 0.17));
    ctx.strokeStyle = '#000000';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.strokeText(ln, 72, y, maxLineW);

    ctx.fillStyle = idx === 1 ? preset.accent : preset.text;
    ctx.fillText(ln, 72, y, maxLineW);
  });
  ctx.restore();

  // 5. High-Impact Subtext Bar (Bottom Left, auto-clamped width)
  if (subtext) {
    ctx.save();
    let subFont = 44;
    ctx.font = `900 ${subFont}px "Montserrat", "Segoe UI Black", sans-serif`;
    while (ctx.measureText(subtext).width + 58 > w - 160 && subFont > 28) {
      subFont -= 4;
      ctx.font = `900 ${subFont}px "Montserrat", "Segoe UI Black", sans-serif`;
    }
    const sw = Math.min(w - 144, ctx.measureText(subtext).width + 58);
    const sh = 76;
    const sy = 562;

    ctx.fillStyle = preset.accent;
    ctx.beginPath();
    ctx.roundRect(72, sy, sw, sh, 12);
    ctx.fill();

    ctx.fillStyle = '#020617';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(subtext, 100, sy + sh / 2 + 2, sw - 52);
    ctx.restore();
  }

  // 6. Subtle Accent Focus Ring on Right Side (CTR Eye Magnet)
  ctx.save();
  ctx.strokeStyle = preset.accent;
  ctx.lineWidth = 8;
  ctx.setLineDash([18, 12]);
  ctx.beginPath();
  ctx.arc(w * 0.81, h * 0.50, 145, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
