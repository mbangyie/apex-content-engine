// Hybrid Cloud + Local Project Storage & Golden Prime Time Auto-Upload Scheduler

const CLOUD_PROJECTS_KEY = 'apex_cloud_projects_v2';
const SCHEDULE_KEY = 'apex_upload_schedule_v2';
const UPLOAD_HISTORY_KEY = 'apex_upload_history_v1';

export function getCloudProjects() {
  try {
    const raw = localStorage.getItem(CLOUD_PROJECTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveCloudProject(serializable) {
  const list = getCloudProjects().filter(p => p.id !== serializable.id);
  list.unshift(serializable);
  localStorage.setItem(CLOUD_PROJECTS_KEY, JSON.stringify(list.slice(0, 40)));
  return list;
}

export function deleteCloudProject(id) {
  const list = getCloudProjects().filter(p => p.id !== id);
  localStorage.setItem(CLOUD_PROJECTS_KEY, JSON.stringify(list));
  return list;
}

export const UPLOAD_STAGES = [
  { id: 'ready_to_upload', label: '📦 Siap Upload (Bundle Lengkap)' },
  { id: 'uploading', label: '⬆️ Sedang Mengupload ke YouTube...' },
  { id: 'upload_failed', label: '❌ Upload Gagal (Klik Upload Ulang)' },
  { id: 'scheduled_on_youtube', label: '⏰ Terjadwal Otomatis di YouTube' },
  { id: 'published', label: '🟢 Tayang & Monetisasi Aktif' },
  { id: 'draft', label: '📝 Draft / Persiapan' },
];

// v6.2: Golden Prime Times defined in the TARGET AUDIENCE'S OWN LOCAL CLOCK (IANA time zone),
// so Daylight Saving Time (EST<->EDT, GMT<->BST, CET<->CEST, AEST<->AEDT) is handled automatically.
// Strategy: publish 1–3 hours BEFORE local viewing peaks so YouTube finishes HD processing & indexing right as viewers arrive.
export const GOLDEN_SLOTS_CONFIG = {
  ID: { tz: 'Asia/Jakarta', abbrLocale: 'id-ID', slots: [
    { h: 11, m: 30, tag: 'Jam Makan Siang Indonesia' },
    { h: 16, m: 0, tag: 'Pulang Sekolah & Kerja ID' },
    { h: 19, m: 0, tag: 'Prime Time Malam Indonesia' },
  ] },
  US: { tz: 'America/New_York', abbrLocale: 'en-US', slots: [
    { h: 12, m: 0, tag: 'US Lunch Break' },
    { h: 15, m: 0, tag: 'US Pre-Evening Peak' },
    { h: 18, m: 0, tag: 'US Evening Prime' },
  ] },
  CA: { tz: 'America/Toronto', abbrLocale: 'en-US', slots: [
    { h: 12, m: 0, tag: 'Canada Lunch Break' },
    { h: 15, m: 0, tag: 'Canada Pre-Evening Peak' },
    { h: 18, m: 0, tag: 'Canada Evening Prime' },
  ] },
  GB: { tz: 'Europe/London', abbrLocale: 'en-GB', slots: [
    { h: 12, m: 0, tag: 'UK Lunch Break' },
    { h: 15, m: 0, tag: 'UK Pre-Evening Peak' },
    { h: 17, m: 0, tag: 'UK Evening Prime' },
  ] },
  AU: { tz: 'Australia/Sydney', abbrLocale: 'en-AU', slots: [
    { h: 12, m: 0, tag: 'AU Lunch Break' },
    { h: 15, m: 0, tag: 'AU Pre-Evening Peak' },
    { h: 17, m: 0, tag: 'AU Evening Prime' },
  ] },
  DE: { tz: 'Europe/Berlin', abbrLocale: 'en-GB', slots: [
    { h: 12, m: 0, tag: 'Germany Lunch Break' },
    { h: 15, m: 0, tag: 'Germany Pre-Evening Peak' },
    { h: 17, m: 0, tag: 'Germany Evening Prime' },
  ] },
  GLOBAL: { tz: 'America/New_York', abbrLocale: 'en-US', slots: [
    { h: 10, m: 0, tag: 'US Morning + UK Afternoon Overlap' },
    { h: 13, m: 0, tag: 'US Lunch + UK Evening Overlap' },
  ] },
};

function getZoneParts(date, tz) {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const p = Object.fromEntries(dtf.formatToParts(date).map(x => [x.type, x.value]));
  return { y: +p.year, mo: +p.month, d: +p.day, h: (+p.hour) % 24, mi: +p.minute, s: +p.second };
}

function getTzOffsetMinutes(date, tz) {
  const p = getZoneParts(date, tz);
  const asUtc = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s);
  return Math.round((asUtc - date.getTime()) / 60000);
}

// Convert a wall-clock time in an IANA zone into an exact UTC epoch (DST-safe)
function zonedWallTimeToUtcMs(y, mo, d, h, mi, tz) {
  const guess = Date.UTC(y, mo - 1, d, h, mi, 0, 0);
  const off1 = getTzOffsetMinutes(new Date(guess), tz);
  let ms = guess - off1 * 60000;
  const off2 = getTzOffsetMinutes(new Date(ms), tz);
  if (off2 !== off1) ms = guess - off2 * 60000;
  return ms;
}

function getZoneAbbr(date, tz, locale = 'en-US') {
  try {
    const part = new Intl.DateTimeFormat(locale, { timeZone: tz, timeZoneName: 'short' })
      .formatToParts(date).find(p => p.type === 'timeZoneName');
    return part?.value || tz;
  } catch {
    return tz;
  }
}

const pad2 = n => String(n).padStart(2, '0');

function buildSlotLabel(utcMs, cfg, slot) {
  const wib = new Date(utcMs + 7 * 3600 * 1000);
  const wibHm = `${pad2(wib.getUTCHours())}:${pad2(wib.getUTCMinutes())}`;
  const abbr = getZoneAbbr(new Date(utcMs), cfg.tz, cfg.abbrLocale);
  return `${wibHm} WIB (${pad2(slot.h)}:${pad2(slot.m)} ${abbr} ${slot.tag})`;
}

// Only slots that are REALLY taken on YouTube (queue + cleaned upload history + live YouTube scheduled slots)
// block a golden time. This prevents double-booking even after Auto-Cleanup hides uploaded videos!
let remoteOccupiedSlotIsos = [];
export function setRemoteOccupiedSlots(isoList = []) {
  remoteOccupiedSlotIsos = Array.isArray(isoList)
    ? isoList.map(x => { try { return new Date(x).toISOString(); } catch { return ''; } }).filter(Boolean)
    : [];
}

function collectOccupiedSlotIsos(existingItems = [], excludeId = null) {
  const now = Date.now();
  const out = new Set();
  for (const x of existingItems || []) {
    if (!x?.publishAtIso || x.id === excludeId) continue;
    const t = new Date(x.publishAtIso).getTime();
    if (!(t > now)) continue;
    const reallyScheduled = x.stage === 'scheduled_on_youtube' || x.stage === 'uploading' || x.stage === 'published';
    const freshReservation = x.stage === 'ready_to_upload' && x.createdAt && (now - new Date(x.createdAt).getTime()) < 3 * 3600 * 1000;
    if (reallyScheduled || freshReservation || x.manualSlot) out.add(new Date(t).toISOString());
  }
  // CRITICAL v6.2 FIX: Also include future slots from Upload History (which stay remembered after Auto-Cleanup removes the queue card!)
  for (const h of loadUploadHistory()) {
    const iso = h.ytConfirmedPublishAt || h.publishAtIso;
    if (!iso) continue;
    const t = new Date(iso).getTime();
    if (t > now) out.add(new Date(t).toISOString());
  }
  // Also include live scheduled publishAt slots fetched from the user's real YouTube channel (syncs PC <-> HP!)
  for (const iso of remoteOccupiedSlotIsos) {
    const t = new Date(iso).getTime();
    if (t > now) out.add(new Date(t).toISOString());
  }
  return out;
}

// Today's golden slot labels per market (used by dropdowns)
export function getGoldenSlotLabels(marketCode = 'US', refDate = new Date()) {
  const cfg = GOLDEN_SLOTS_CONFIG[marketCode] || GOLDEN_SLOTS_CONFIG.US;
  const local = getZoneParts(refDate, cfg.tz);
  return cfg.slots.map(slot => buildSlotLabel(zonedWallTimeToUtcMs(local.y, local.mo, local.d, slot.h, slot.m, cfg.tz), cfg, slot));
}

export const PRIME_SLOTS_WIB = Object.fromEntries(
  Object.keys(GOLDEN_SLOTS_CONFIG).map(k => [k, getGoldenSlotLabels(k)])
);

// Compute the exact next real Golden Prime Time slot in the target market's local clock
// (>= +minOffsetHours from now, avoiding collisions with videos ALREADY scheduled on YouTube)
export function computeNextGoldenPrimeSlot(marketCode = 'US', existingItems = [], minOffsetHours = 2, excludeId = null) {
  const cfg = GOLDEN_SLOTS_CONFIG[marketCode] || GOLDEN_SLOTS_CONFIG.US;
  const usedIsos = collectOccupiedSlotIsos(existingItems, excludeId);
  const minTimeMs = Date.now() + minOffsetHours * 3600 * 1000;

  for (let dayOffset = 0; dayOffset <= 30; dayOffset++) {
    const local = getZoneParts(new Date(Date.now() + dayOffset * 86400 * 1000), cfg.tz);
    for (const slot of cfg.slots) {
      const utcMs = zonedWallTimeToUtcMs(local.y, local.mo, local.d, slot.h, slot.m, cfg.tz);
      const iso = new Date(utcMs).toISOString();
      if (utcMs >= minTimeMs && !usedIsos.has(iso)) {
        const wibDate = new Date(utcMs + 7 * 3600 * 1000);
        const dateStr = wibDate.toISOString().slice(0, 10);
        const label = buildSlotLabel(utcMs, cfg, slot);
        return {
          publishAtIso: iso,
          dateStr,
          timeWib: label,
          localDate: `${local.y}-${pad2(local.mo)}-${pad2(local.d)}`,
          displayLabel: `${dateStr} • ${label}`,
        };
      }
    }
  }

  const fallback = new Date(Date.now() + 24 * 3600 * 1000);
  return {
    publishAtIso: fallback.toISOString(),
    dateStr: fallback.toISOString().slice(0, 10),
    timeWib: getGoldenSlotLabels(marketCode)[0],
    displayLabel: `${fallback.toISOString().slice(0, 10)} • ${getGoldenSlotLabels(marketCode)[0]}`,
  };
}

// Convert user-picked Date (WIB) + Golden Slot label ("HH:MM WIB (...)") into exact YouTube ISO-8601 UTC string
export function buildIsoFromDateAndSlot(dateStr, marketCode, slotLabel) {
  const [y, m, d] = (dateStr || new Date(Date.now() + 86400000).toISOString().slice(0, 10)).split('-').map(Number);
  const hm = String(slotLabel || '').match(/^(\d{2}):(\d{2})/);
  if (hm) {
    // WIB is fixed UTC+7 (no DST) -> exact conversion
    return new Date(Date.UTC(y, m - 1, d, Number(hm[1]) - 7, Number(hm[2]), 0, 0)).toISOString();
  }
  const cfg = GOLDEN_SLOTS_CONFIG[marketCode] || GOLDEN_SLOTS_CONFIG.US;
  const slot = cfg.slots[0];
  return new Date(zonedWallTimeToUtcMs(y, m, d, slot.h, slot.m, cfg.tz)).toISOString();
}

export function loadScheduleQueue() {
  try {
    const raw = localStorage.getItem(SCHEDULE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveScheduleQueue(items) {
  localStorage.setItem(SCHEDULE_KEY, JSON.stringify(items));
}

function truncateCleanWords(str, maxLen) {
  const s = String(str || '').trim();
  if (s.length <= maxLen) return s;
  const cut = s.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 20 ? cut.slice(0, lastSpace) : cut).replace(/[\(\[\-:,]+$/, '').trim();
}

export function addUploadReadyBundleToQueue(project, bundleInfo = {}) {
  const items = loadScheduleQueue();
  const market = project.marketCode || 'US';
  const golden = bundleInfo.publishAtIso
    ? {
        publishAtIso: bundleInfo.publishAtIso,
        dateStr: bundleInfo.dateStr,
        timeWib: bundleInfo.timeWib,
      }
    : computeNextGoldenPrimeSlot(market, items);

  const isShort = bundleInfo.mode === 'shorts';
  const baseTitle = project.seo?.selectedTitle || project.name || project.topic;
  const rawTitle = isShort
    ? `${truncateCleanWords(baseTitle, 88)} #shorts`
    : truncateCleanWords(baseTitle, 98);

  const entry = {
    id: `sched_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    projectId: project.id,
    title: rawTitle.slice(0, 100),
    description: isShort
      ? `${project.seo?.shortsCaption || ''}\n\n${project.seo?.description || ''}`
      : (project.seo?.description || ''),
    tags: Array.isArray(project.seo?.tags) ? project.seo.tags : [],
    pinnedComment: project.seo?.pinnedComment || '',
    viralScore: project.algorithmAudit?.overall || 0,
    market,
    language: project.language || (market === 'ID' ? 'id' : 'en'),
    madeForKids: !!(bundleInfo.madeForKids ?? project.madeForKids),
    platform: bundleInfo.platform || (isShort ? 'YouTube Shorts (9:16)' : 'YouTube Long-Form (16:9)'),
    mode: bundleInfo.mode || 'full',
    folder: bundleInfo.folder || '',
    videoFilename: bundleInfo.videoFilename || '',
    thumbnailFilename: bundleInfo.thumbnailFilename || '',
    srtFilename: bundleInfo.srtFilename || '',
    dateStr: golden.dateStr,
    timeWib: golden.timeWib,
    publishAtIso: golden.publishAtIso,
    manualSlot: !!bundleInfo.manualSlot,
    stage: bundleInfo.stage || 'ready_to_upload',
    youtubeVideoId: '',
    youtubeStudioUrl: '',
    createdAt: new Date().toISOString(),
  };

  items.unshift(entry);
  saveScheduleQueue(items);
  return { entry, items };
}

export function addProjectToSchedule(project, { dateStr, timeWib, platform, stage, folder, videoFilename, thumbnailFilename }) {
  const publishAtIso = buildIsoFromDateAndSlot(dateStr, project.marketCode || 'US', timeWib);
  return addUploadReadyBundleToQueue(project, {
    dateStr,
    timeWib,
    publishAtIso,
    manualSlot: true,
    platform,
    stage: stage || 'ready_to_upload',
    folder,
    videoFilename,
    thumbnailFilename,
  }).items;
}

export function generateAutoWeeklyPlan(project, lastBundle = null) {
  const market = project.marketCode || 'US';
  const baseTitle = project.seo?.selectedTitle || project.name || project.topic;

  const targets = [
    { platform: 'YouTube Long-Form (16:9)', mode: 'full', suffix: '' },
    { platform: 'YouTube Shorts (9:16)', mode: 'shorts', suffix: ' #shorts' },
    { platform: 'TikTok + IG Reels (9:16)', mode: 'shorts', suffix: ' [Viral Cut]' },
  ];

  let items = loadScheduleQueue();
  for (const t of targets) {
    const slot = computeNextGoldenPrimeSlot(market, items, 2);
    const res = addUploadReadyBundleToQueue(
      { ...project, seo: { ...project.seo, selectedTitle: `${baseTitle}${t.suffix}` } },
      {
        dateStr: slot.dateStr,
        timeWib: slot.timeWib,
        publishAtIso: slot.publishAtIso,
        platform: t.platform,
        mode: t.mode,
        folder: lastBundle?.folder || '',
        videoFilename: t.mode === lastBundle?.mode ? (lastBundle?.videoFilename || '') : '',
        thumbnailFilename: lastBundle?.thumbnailFilename || '',
        stage: 'ready_to_upload',
      }
    );
    items = res.items;
  }
  return items;
}

export function exportScheduleCSV(items) {
  const header = ['Date (WIB)', 'Golden Time (WIB)', 'YouTube PublishAt (UTC ISO)', 'Platform', 'Market', 'Lang', 'Status', 'Video File', 'YouTube Link', 'Title'];
  const rows = items.map(i => [
    i.dateStr,
    `"${i.timeWib || ''}"`,
    i.publishAtIso || '',
    `"${i.platform || ''}"`,
    i.market,
    (i.language || 'en').toUpperCase(),
    i.stage,
    i.videoFilename || '',
    i.youtubeVideoId ? `https://youtu.be/${i.youtubeVideoId}` : '',
    `"${(i.title || '').replace(/"/g, '""')}"`,
  ].join(','));
  return [header.join(','), ...rows].join('\n');
}


export function loadUploadHistory() {
  try {
    const raw = localStorage.getItem(UPLOAD_HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addUploadHistoryRecord(item, uploadData = {}, cleanedFiles = true) {
  const list = loadUploadHistory().filter(x => x.videoId !== uploadData.videoId);
  list.unshift({
    id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    title: item.title || 'APEX Video',
    platform: item.platform || 'YouTube',
    market: item.market || 'US',
    dateStr: item.dateStr || '',
    timeWib: item.timeWib || '',
    publishAtIso: uploadData.ytConfirmedPublishAt || item.publishAtIso || null,
    videoId: uploadData.videoId || item.youtubeVideoId || '',
    watchUrl: uploadData.videoId ? `https://youtu.be/${uploadData.videoId}` : (item.youtubeVideoId ? `https://youtu.be/${item.youtubeVideoId}` : ''),
    studioUrl: uploadData.studioUrl || item.youtubeStudioUrl || '',
    ytConfirmedPublishAt: uploadData.ytConfirmedPublishAt || item.ytConfirmedPublishAt || null,
    cleanedFiles: !!cleanedFiles,
    uploadedAt: new Date().toISOString(),
  });
  localStorage.setItem(UPLOAD_HISTORY_KEY, JSON.stringify(list.slice(0, 50)));
  return list;
}

export function clearUploadHistory() {
  localStorage.removeItem(UPLOAD_HISTORY_KEY);
}
