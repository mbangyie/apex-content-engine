// High-CTR 1280x720 YouTube Thumbnail Studio (Canvas Renderer + PNG Export)

export const THUMBNAIL_PRESETS = [
  { id: 'dark-gold', name: 'Wealth / Finance Dark Gold', bg1: '#090d16', bg2: '#1e1b0a', accent: '#facc15', text: '#ffffff', badgeBg: '#ef4444' },
  { id: 'mrbeast-pop', name: 'Viral Contrast Pop', bg1: '#082f49', bg2: '#0f172a', accent: '#38bdf8', text: '#ffffff', badgeBg: '#f97316' },
  { id: 'ai-cyber', name: 'AI & Future Tech Neon', bg1: '#050816', bg2: '#1e1b4b', accent: '#06b6d4', text: '#f8fafc', badgeBg: '#8b5cf6' },
  { id: 'mystery-red', name: 'Dark Documentary Mystery', bg1: '#0a0508', bg2: '#270a10', accent: '#f43f5e', text: '#ffffff', badgeBg: '#eab308' },
];

export async function renderThumbnailCanvas(canvas, options = {}) {
  const ctx = canvas.getContext('2d');
  const w = 1280;
  const h = 720;
  canvas.width = w;
  canvas.height = h;

  const preset = THUMBNAIL_PRESETS.find(p => p.id === options.preset) || THUMBNAIL_PRESETS[0];
  const headline = (options.headline || 'THE HIDDEN RULE').toUpperCase();
  const subtext = (options.subtext || '95% MISS THIS').toUpperCase();
  const badge = (options.badge || 'EXPOSED').toUpperCase();

  // 1. Background (Custom/Scene Image or Dramatic Studio Gradient)
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, preset.bg1);
  bgGrad.addColorStop(1, preset.bg2);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  if (options.bgImageUrl) {
    try {
      const img = await new Promise((resolve, reject) => {
        const i = new Image();
        i.crossOrigin = 'anonymous';
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = options.bgImageUrl;
      });
      // Cover fit
      const ratio = Math.max(w / img.width, h / img.height);
      const dw = img.width * ratio;
      const dh = img.height * ratio;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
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
    const bw = ctx.measureText(badge).width + 54;
    const bh = 62;
    ctx.fillStyle = preset.badgeBg;
    ctx.beginPath();
    ctx.roundRect(72, 74, bw, bh, 12);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(badge, 99, 106);
    ctx.restore();
  }

  // 4. Giant High-CTR Headline (Max 3 lines, heavy stroke + shadow)
  ctx.save();
  ctx.font = '900 104px "Montserrat", "Impact", "Segoe UI Black", sans-serif';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  const words = headline.split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > 740 && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  const startY = 175;
  lines.slice(0, 3).forEach((ln, idx) => {
    const y = startY + idx * 114;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 18;
    ctx.strokeStyle = '#000000';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.strokeText(ln, 72, y);

    ctx.fillStyle = idx === 1 ? preset.accent : preset.text;
    ctx.fillText(ln, 72, y);
  });
  ctx.restore();

  // 5. High-Impact Subtext Bar (Bottom Left)
  if (subtext) {
    ctx.save();
    ctx.font = '900 44px "Montserrat", "Segoe UI Black", sans-serif';
    const sw = ctx.measureText(subtext).width + 58;
    const sh = 76;
    const sy = 562;

    ctx.fillStyle = preset.accent;
    ctx.beginPath();
    ctx.roundRect(72, sy, sw, sh, 12);
    ctx.fill();

    ctx.fillStyle = '#020617';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(subtext, 100, sy + sh / 2 + 2);
    ctx.restore();
  }

  // 6. Subtle Red Arrow / Focus Ring on Right Side (CTR Eye Magnet)
  ctx.save();
  ctx.strokeStyle = preset.accent;
  ctx.lineWidth = 8;
  ctx.setLineDash([18, 12]);
  ctx.beginPath();
  ctx.arc(w * 0.81, h * 0.50, 145, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
