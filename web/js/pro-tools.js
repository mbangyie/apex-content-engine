// Hybrid Cloud + Local Project Storage & Golden Prime Time Auto-Upload Scheduler

const CLOUD_PROJECTS_KEY = 'apex_cloud_projects_v2';
const SCHEDULE_KEY = 'apex_upload_schedule_v2';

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
  { id: 'scheduled_on_youtube', label: '⏰ Terjadwal Otomatis di YouTube' },
  { id: 'published', label: '🟢 Tayang & Monetisasi Aktif' },
  { id: 'draft', label: '📝 Draft / Persiapan' },
];

// Exact UTC hours mapped to Tier-1 Golden Prime Times + WIB labels
export const GOLDEN_SLOTS_CONFIG = {
  US: [
    { utcHour: 13, utcMin: 0, label: '20:00 WIB (09:00 EST US Morning Peak)' },
    { utcHour: 17, utcMin: 0, label: '00:00 WIB (13:00 EST US Lunch Peak)' },
    { utcHour: 21, utcMin: 0, label: '04:00 WIB (17:00 EST US Evening Peak)' },
  ],
  GB: [
    { utcHour: 14, utcMin: 0, label: '21:00 WIB (14:00 GMT UK Afternoon)' },
    { utcHour: 18, utcMin: 0, label: '01:00 WIB (18:00 GMT UK Evening Peak)' },
  ],
  AU: [
    { utcHour: 7, utcMin: 0, label: '14:00 WIB (17:00 AEST AU Evening)' },
    { utcHour: 10, utcMin: 0, label: '17:00 WIB (20:00 AEST AU Prime)' },
  ],
  CA: [
    { utcHour: 14, utcMin: 0, label: '21:00 WIB (10:00 EST Canada Peak)' },
    { utcHour: 20, utcMin: 0, label: '03:00 WIB (16:00 EST Canada Prime)' },
  ],
  DE: [
    { utcHour: 15, utcMin: 0, label: '22:00 WIB (16:00 CET Germany Peak)' },
    { utcHour: 17, utcMin: 30, label: '00:30 WIB (18:30 CET Germany Prime)' },
  ],
  GLOBAL: [
    { utcHour: 14, utcMin: 0, label: '21:00 WIB (EU + US Prime Overlap)' },
    { utcHour: 18, utcMin: 0, label: '01:00 WIB (US + Global Peak)' },
  ],
};

export const PRIME_SLOTS_WIB = Object.fromEntries(
  Object.entries(GOLDEN_SLOTS_CONFIG).map(([k, arr]) => [k, arr.map(x => x.label)])
);

// Compute the exact next real Golden Prime Time slot (>= +2 hours from now, avoiding collisions!)
export function computeNextGoldenPrimeSlot(marketCode = 'US', existingItems = [], minOffsetHours = 2) {
  const slots = GOLDEN_SLOTS_CONFIG[marketCode] || GOLDEN_SLOTS_CONFIG.US;
  const usedIsos = new Set((existingItems || []).map(x => x.publishAtIso).filter(Boolean));
  const minTimeMs = Date.now() + minOffsetHours * 3600 * 1000;

  for (let dayOffset = 0; dayOffset <= 30; dayOffset++) {
    const ref = new Date(Date.now() + dayOffset * 86400 * 1000);
    for (const slot of slots) {
      const candidate = new Date(Date.UTC(
        ref.getUTCFullYear(),
        ref.getUTCMonth(),
        ref.getUTCDate(),
        slot.utcHour,
        slot.utcMin,
        0,
        0
      ));
      const iso = candidate.toISOString();
      if (candidate.getTime() >= minTimeMs && !usedIsos.has(iso)) {
        // Compute WIB calendar date (UTC+7)
        const wibDate = new Date(candidate.getTime() + 7 * 3600 * 1000);
        const dateStr = wibDate.toISOString().slice(0, 10);
        return {
          publishAtIso: iso,
          dateStr,
          timeWib: slot.label,
          displayLabel: `${dateStr} • ${slot.label}`,
        };
      }
    }
  }

  const fallback = new Date(Date.now() + 24 * 3600 * 1000);
  return {
    publishAtIso: fallback.toISOString(),
    dateStr: fallback.toISOString().slice(0, 10),
    timeWib: slots[0].label,
    displayLabel: `${fallback.toISOString().slice(0, 10)} • ${slots[0].label}`,
  };
}

// Convert user-picked Date (WIB) + Golden Slot label into exact YouTube ISO-8601 UTC string
export function buildIsoFromDateAndSlot(dateStr, marketCode, slotLabel) {
  const slots = GOLDEN_SLOTS_CONFIG[marketCode] || GOLDEN_SLOTS_CONFIG.US;
  const matched = slots.find(s => s.label === slotLabel) || slots[0];
  const [y, m, d] = (dateStr || new Date(Date.now() + 86400000).toISOString().slice(0, 10)).split('-').map(Number);
  // Extract WIB hour from label (e.g. "20:00 WIB")
  const hm = slotLabel.match(/^(\d{2}):(\d{2})/);
  if (hm) {
    const wibH = Number(hm[1]);
    const wibM = Number(hm[2]);
    // Subtract 7 hours to convert WIB -> UTC
    const utcMs = Date.UTC(y, m - 1, d, wibH - 7, wibM, 0, 0);
    return new Date(utcMs).toISOString();
  }
  return new Date(Date.UTC(y, m - 1, d, matched.utcHour, matched.utcMin, 0, 0)).toISOString();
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
    market,
    language: project.language || 'en',
    platform: bundleInfo.platform || (isShort ? 'YouTube Shorts (9:16)' : 'YouTube Long-Form (16:9)'),
    mode: bundleInfo.mode || 'full',
    folder: bundleInfo.folder || '',
    videoFilename: bundleInfo.videoFilename || '',
    thumbnailFilename: bundleInfo.thumbnailFilename || '',
    srtFilename: bundleInfo.srtFilename || '',
    dateStr: golden.dateStr,
    timeWib: golden.timeWib,
    publishAtIso: golden.publishAtIso,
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
