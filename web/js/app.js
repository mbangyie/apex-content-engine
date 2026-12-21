// APEX Content Robot v4.0 — Streamlined Autonomous High-Performance Content Factory
import {
  HIGH_RPM_NICHES,
  TARGET_MARKETS,
  NARRATION_PERSONAS,
  analyzeAlgorithmScore,
  auditMonetizationCompliance,
  sanitizeProjectForMonetization,
} from './niches.js';
import {
  fetchOverseasTrends,
  scoreTrendOpportunities,
  transformTrendIntoViralAngle,
  aiPolishNarrativeForPolicyAndRetention,
  fetchTopChannelWinners,
  analyzeCompetitorVideo,
  generateFullContentBlueprint,
  fetchSceneVisual,
  selectStrictVerifiedVisualForScene,
  selfCorrectSceneVisual,
  auditAndAutoCorrectAllScenes,
  batchAnalyzeBrollVision,
  translateProjectToLanguage,
  REMIX_STYLES,
  extractRemixSegmentsFromVideo,
  generateSafeRemixBlueprintFromVideo,
} from './ai-engine.js';
import {
  BGM_STYLES,
  DUBBING_LANGUAGES,
  ELEVENLABS_VOICES,
  OPENAI_VOICES,
  synthesizeVoiceover,
} from './audio-engine.js';
import {
  CAPTION_STYLES,
  buildTimedSubtitles,
  exportSRT,
  exportVTT,
  getSceneSlotTiming,
} from './subtitle-engine.js';
import { COLOR_GRADES, VideoStudioEngine, pauseAllDomMedia } from './video-engine.js';
import { renderThumbnailCanvas } from './thumbnail-engine.js';
import {
  UPLOAD_STAGES,
  addUploadReadyBundleToQueue,
  computeNextGoldenPrimeSlot,
  setRemoteOccupiedSlots,
  loadScheduleQueue,
  saveScheduleQueue,
  loadUploadHistory,
  addUploadHistoryRecord,
  clearUploadHistory,
} from './pro-tools.js';

const SETTINGS_KEY = 'apex_content_engine_settings_v2';
const USED_TOPICS_KEY = 'apex_used_topics_history_v1';
const CLOUD_YT_CLIENT_KEY = 'apex_cloud_yt_client_id_v1';
const CLOUD_YT_TOKEN_KEY = 'apex_cloud_yt_token_v1';
const PENDING_UPLOAD_KEY = 'apex_pending_yt_upload_id_v1';
const MOBILE_VISION_KEY = 'apex_mobile_broll_vision_v1';
const USED_BROLL_HISTORY_KEY = 'apex_used_broll_history_v1';
const AUTO_CLEANUP_PREF_KEY = 'apex_auto_cleanup_uploaded_v1';

function isAutoCleanupEnabled() {
  const el = document.getElementById('chkAutoCleanupUploaded');
  if (el) return !!el.checked;
  const saved = localStorage.getItem(AUTO_CLEANUP_PREF_KEY);
  return saved === null ? true : saved === 'true';
}

function loadUsedBrollHistory() {
  try {
    const arr = JSON.parse(localStorage.getItem(USED_BROLL_HISTORY_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

function recordUsedBrollUrl(url) {
  if (!url) return;
  const list = [url, ...loadUsedBrollHistory().filter(u => u !== url)].slice(0, 120);
  try { localStorage.setItem(USED_BROLL_HISTORY_KEY, JSON.stringify(list)); } catch {}
}

// Persistent IndexedDB for Rendered Video & Thumbnail Blobs (Survives Mobile OAuth Redirect & Refresh!)
const MEDIA_IDB_NAME = 'apex_rendered_media_db';
function openMediaIdb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(MEDIA_IDB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('blobs')) {
        req.result.createObjectStore('blobs');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveQueueMediaToIdb(queueId, pack) {
  try {
    const db = await openMediaIdb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction('blobs', 'readwrite');
      tx.objectStore('blobs').put(pack, queueId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) { console.warn('IndexedDB save skip:', e); }
}

async function loadQueueMediaFromIdb(queueId) {
  try {
    const db = await openMediaIdb();
    return await new Promise(resolve => {
      const tx = db.transaction('blobs', 'readonly');
      const r = tx.objectStore('blobs').get(queueId);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => resolve(null);
    });
  } catch { return null; }
}

async function deleteQueueMediaFromIdb(queueId) {
  try {
    const db = await openMediaIdb();
    const tx = db.transaction('blobs', 'readwrite');
    tx.objectStore('blobs').delete(queueId);
  } catch {}
}

function loadCloudYtToken() {
  try {
    const raw = JSON.parse(localStorage.getItem(CLOUD_YT_TOKEN_KEY) || 'null');
    if (!raw || !raw.accessToken) return null;
    if (raw.expiresAt && Date.now() > raw.expiresAt - 60000) return null;
    return raw;
  } catch { return null; }
}
function saveCloudYtToken(obj) {
  localStorage.setItem(CLOUD_YT_TOKEN_KEY, JSON.stringify(obj));
}
function clearCloudYtToken() {
  localStorage.removeItem(CLOUD_YT_TOKEN_KEY);
}

function loadUsedTopics() {
  try { return JSON.parse(localStorage.getItem(USED_TOPICS_KEY) || '[]'); } catch { return []; }
}
function recordUsedTopic(topic) {
  const clean = (topic || '').trim().toLowerCase();
  if (!clean) return;
  const list = [clean, ...loadUsedTopics().filter(x => x !== clean)].slice(0, 80);
  localStorage.setItem(USED_TOPICS_KEY, JSON.stringify(list));
}

const state = {
  serverOnline: false,
  runtimeMode: 'local',
  localVoices: [],
  brollVisionIndex: {},
  mobileBrollPool: [],
  videoMode: 'full',
  lastRenderedBundle: null,
  cloudBlobs: new Map(),
  youtube: { connected: false, configured: false, channelTitle: '', clientId: '', redirectUri: '' },
  autoUploadDaemonTimer: null,
  currentReviewFolder: '',
  remixSourceFile: null,
  remixSourceUrl: '',
  settings: loadSettings(),
  project: createDefaultProject(),
};

const $ = id => document.getElementById(id);
const videoEngine = new VideoStudioEngine($('videoCanvas'));

function loadSettings() {
  const defaults = {
    aiProvider: 'gemini',
    aiModel: 'gemini-3.1-flash-lite',
    aiApiKey: '',
    ttsProvider: 'multilang',
    localVoice: '',
    elevenLabsApiKey: '',
    elevenLabsVoice: ELEVENLABS_VOICES[0].id,
    openaiTtsApiKey: '',
    openaiVoice: OPENAI_VOICES[0].id,
    voiceSpeed: 1.05,
    pexelsApiKey: '',
    pixabayApiKey: '',
    visualProvider: 'internet-first',
  };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const merged = raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
    if (merged.aiProvider === 'gemini') {
      const cleanMod = String(merged.aiModel || '').trim().replace(/\s+/g, '-');
      // Auto-upgrade model lama/404 (3.5/3.0/2.5/2.0) ke model aktif gemini-3.1-flash-lite!
      if (!cleanMod || /^gemini-(3\.5|3\.0|2\.5|2\.0)-/i.test(cleanMod)) {
        merged.aiModel = 'gemini-3.1-flash-lite';
      } else {
        merged.aiModel = cleanMod;
      }
    }
    // Auto-upgrade legacy 'ai-match' (which previously overused local broll/) to 'internet-first'!
    if (!merged.visualProvider || merged.visualProvider === 'ai-match' || !['internet-first', 'ai-only', 'veo', 'broll-first'].includes(merged.visualProvider)) {
      merged.visualProvider = 'internet-first';
    }
    return merged;
  } catch {
    return defaults;
  }
}

function saveSettingsToStorage() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
  // Also persist to local PC disk (apex_settings.json) so moving via Flashdisk to a new PC auto-restores API Key & config!
  if (state.serverOnline && state.runtimeMode === 'local') {
    fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state.settings),
    }).catch(() => {});
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 3500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function syncSettingsWithLocalDisk() {
  if (!state.serverOnline || state.runtimeMode !== 'local') return;
  try {
    const res = await fetchWithTimeout('/api/settings', {}, 3000);
    if (!res.ok) return;
    const diskSettings = await res.json();
    const hasDiskKey = diskSettings && typeof diskSettings === 'object' && Object.keys(diskSettings).length > 0;
    if (hasDiskKey) {
      // On a new PC (empty browser localStorage), auto-restore Gemini API Key & settings from apex_settings.json!
      if (!state.settings.aiApiKey && diskSettings.aiApiKey) {
        state.settings = { ...state.settings, ...diskSettings };
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
        toast('⚙️ Pengaturan & API Key otomatis dipulihkan dari apex_settings.json!');
      }
    } else if (state.settings.aiApiKey) {
      // First time on existing PC: auto-backup current browser settings to local disk for portable flashdisk!
      saveSettingsToStorage();
    }
  } catch {}
}

function detectOptimalRenderQuality() {
  const isMobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');
  if (isMobile) return 'eco';   // Hemat RAM HP & cegah browser crash saat render!
  const cores = navigator.hardwareConcurrency || 4;
  if (cores >= 8) return 'fhd'; // 8+ threads (Core i5/i7, Ryzen 5/7) -> Full HD 1080p 30fps!
  if (cores >= 5) return 'hd';  // 6 threads -> HD 720p 24fps!
  return 'eco';                 // 2-4 threads -> Smooth 960x540 20fps!
}

function createDefaultProject() {
  return {
    id: `proj_${Date.now()}`,
    name: 'Global High-RPM Project',
    topic: HIGH_RPM_NICHES[0].sampleTopics[0],
    nicheId: HIGH_RPM_NICHES[0].id,
    marketCode: 'ID',
    language: 'id',
    personaId: 'auto-best',
    madeForKids: false,
    format: '16:9',
    sceneCount: 6,
    tone: 'Cinematic natural documentary storytelling with high suspense',
    renderQuality: detectOptimalRenderQuality(),
    colorGrade: 'natural-cinema',
    filmGrain: true,
    cinemaBars: false,
    enableSfx: true,
    monetizationShield: true,
    channelHandle: '@ApexAIWealth',
    showHeadlines: false, // Clean realistic documentary look by default!
    showWaveform: false,  // Clean realistic documentary look by default!
    bgmStyle: 'dark-documentary',
    bgmVolume: 0.20,
    customBgmUrl: '',
    subtitle: {
      style: 'hormozi',
      highlightColor: '#facc15',
      wordsPerChunk: 4,
      fontScale: 1,
      verticalPosition: 0.80,
    },
    thumbnail: {
      preset: 'dark-gold',
      headline: '7 FREE AI TOOLS',
      subtext: 'REPLACE $5K TEAM',
      badge: '2026 SHIFT',
      bgImageUrl: '',
    },
    source: 'Smart Local Engine',
    algorithmAudit: null,
    strategy: {},
    scenes: [],
    seo: {
      titles: [],
      selectedTitle: '',
      description: '',
      tags: [],
      pinnedComment: '',
      shortsCaption: '',
    },
  };
}

function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  $('toastContainer').appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function sanitizeSlug(str) {
  return (str || 'apex_video').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 42) || 'apex_video';
}

function showBanner(title, sub, pct) {
  $('autopilotBanner').classList.remove('hidden');
  $('autopilotTitle').textContent = title;
  $('autopilotSub').textContent = sub;
  $('autopilotPct').textContent = `${pct}%`;
}

function hideBanner() {
  $('autopilotBanner').classList.add('hidden');
}

function setRobotStage(id, status, text) {
  const el = $(id);
  if (!el) return;
  el.classList.remove('running', 'done');
  if (status === 'running') el.classList.add('running');
  if (status === 'done') el.classList.add('done');
  const sm = el.querySelector('small');
  if (sm) sm.textContent = text;
}

function resetRobotStages() {
  ['st-script', 'st-voice', 'st-visual', 'st-render', 'st-upload'].forEach(id => setRobotStage(id, '', 'Menunggu'));
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

async function saveBlobToDisk(folder, filename, blobOrString) {
  if (!state.serverOnline || state.runtimeMode !== 'local') return null;
  const body = typeof blobOrString === 'string'
    ? new Blob([blobOrString], { type: 'text/plain;charset=utf-8' })
    : blobOrString;
  if (!body || body.size === 0) {
    throw new Error(`File ${filename} kosong (0 byte), gagal disimpan ke disk.`);
  }
  const res = await fetch(`/api/export/save?folder=${encodeURIComponent(folder)}&filename=${encodeURIComponent(filename)}`, {
    method: 'POST',
    body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Gagal menyimpan ${filename} (${res.status})`);
  return data;
}

async function runParallelPool(items, concurrency, workerFn) {
  let idx = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (idx < items.length) {
      const i = idx++;
      await workerFn(items[i], i);
    }
  });
  await Promise.all(workers);
}

const BROLL_SYNONYMS = {
  ai: ['tech', 'technology', 'computer', 'laptop', 'code', 'coding', 'robot', 'futuristic', 'digital', 'screen', 'data', 'cyber'],
  tech: ['ai', 'computer', 'laptop', 'coding', 'digital', 'screen', 'software', 'phone'],
  money: ['finance', 'wealth', 'business', 'dollar', 'cash', 'chart', 'stock', 'office', 'trading', 'bank', 'suit', 'gold'],
  wealth: ['money', 'finance', 'luxury', 'city', 'skyline', 'business', 'office', 'success'],
  business: ['office', 'meeting', 'team', 'laptop', 'work', 'working', 'entrepreneur', 'corporate', 'desk', 'suit'],
  people: ['person', 'man', 'woman', 'team', 'crowd', 'walking', 'street', 'talking', 'meeting', 'human'],
  city: ['street', 'skyline', 'building', 'urban', 'night', 'downtown', 'walking', 'traffic', 'new-york', 'london'],
  creator: ['studio', 'podcast', 'microphone', 'camera', 'editing', 'desk', 'monitor', 'typing', 'youtube'],
  mind: ['thinking', 'window', 'alone', 'brain', 'focus', 'coffee', 'reading', 'book', 'nature', 'sunset'],
};

function pickBestMatchingBroll(scene, pool, usedUrls, requireUnused = false, minRelevance = 0) {
  if (!pool || pool.length === 0) return null;
  const recentHistory = new Set(loadUsedBrollHistory().slice(0, 36));
  const freshCrossVideo = pool.filter(c => !usedUrls.has(c.url) && !recentHistory.has(c.url));
  const available = freshCrossVideo.length > 0 ? freshCrossVideo : pool.filter(c => !usedUrls.has(c.url));
  if (requireUnused && available.length === 0) return null;
  const candidates = available.length > 0 ? available : pool;

  const kwText = (scene.stockKeyword || '').toLowerCase();
  const promptText = (scene.visualPrompt || '').toLowerCase();
  const sceneText = `${kwText} ${scene.headline || ''} ${promptText} ${scene.narration || ''}`.toLowerCase();
  const kwWords = new Set(kwText.match(/[a-z0-9]{2,}/g) || []);
  const baseWords = new Set(sceneText.match(/[a-z0-9]{3,}/g) || []);
  const expanded = new Set(baseWords);
  for (const w of baseWords) {
    if (BROLL_SYNONYMS[w]) BROLL_SYNONYMS[w].forEach(s => expanded.add(s));
  }

  let bestScore = -1;
  let bestRelevance = 0;
  let topMatches = [];

  for (const clip of candidates) {
    const vision = state.brollVisionIndex?.[clip.url];
    let relevanceScore = 0;

    if (vision && vision.sceneSummary) {
      // PRIORITY 1: ACTUAL GEMINI VISION SCENE ANALYSIS (Sees REAL video content, ignores wrong folder/filename!)
      const visText = [
        vision.sceneSummary,
        vision.action,
        vision.mood,
        ...(vision.subjects || []),
        ...(vision.keywords || []),
        ...(vision.bestForTopics || []),
      ].join(' ').toLowerCase();
      const visTokens = new Set(visText.match(/[a-z0-9]{3,}/g) || []);

      for (const tok of visTokens) {
        if (kwWords.has(tok)) relevanceScore += 9;
        else if (baseWords.has(tok)) relevanceScore += 5;
        else if (expanded.has(tok)) relevanceScore += 2.5;
      }
      // Cinema Director Shot-Type Bonus (close-up / wide / aerial / over-the-shoulder / medium)
      if (vision.shotType && promptText.includes(vision.shotType)) {
        relevanceScore += 6;
      }
    } else {
      // Fallback when clip hasn't been analyzed by Gemini Vision yet: folder + filename matching
      const labelText = `${clip.searchText || ''} ${clip.folder || ''} ${clip.name || ''}`.toLowerCase();
      const fileTokens = labelText.match(/[a-z0-9]{2,}/g) || [];
      for (const tok of fileTokens) {
        if (kwWords.has(tok)) relevanceScore += 5;
        else if (baseWords.has(tok)) relevanceScore += 3;
        else if (expanded.has(tok)) relevanceScore += 1.5;
      }
    }

    let score = relevanceScore;
    if (clip.type === 'video') score += 1;
    if (clip.sizeBytes && clip.sizeBytes <= 12 * 1024 * 1024) score += 1.5;
    // Penalize heavy 4K UHD (3840/4096) files so crisp 1080p/720p clips play & render smoothly on Windows!
    if (/(uhd|3840|4096)/i.test(clip.name || '') || (clip.sizeBytes && clip.sizeBytes > 16 * 1024 * 1024)) {
      score -= 4.5;
    }
    if (vision?.sceneSummary) score += 2; // Slight preference for AI-verified clips

    if (score > bestScore) {
      bestScore = score;
      bestRelevance = relevanceScore;
      topMatches = [clip];
    } else if (Math.abs(score - bestScore) < 0.8) {
      topMatches.push(clip);
    }
  }

  // Smart Relevance Gate: If NO local broll/ clip genuinely matches this scene's topic, let Robot hunt Internet Video/Photo!
  if (minRelevance > 0 && bestRelevance < minRelevance) {
    return null;
  }

  const chosen = topMatches[Math.floor(Math.random() * topMatches.length)] || candidates[0];
  if (chosen) {
    usedUrls.add(chosen.url);
    recordUsedBrollUrl(chosen.url);
  }
  return chosen;
}

async function fetchLocalBrollClips() {
  if (!state.serverOnline || state.runtimeMode !== 'local') {
    return Array.isArray(state.mobileBrollPool) ? state.mobileBrollPool : [];
  }
  try {
    const res = await fetch('/api/broll');
    if (!res.ok) return state.mobileBrollPool || [];
    const data = await res.json();
    const diskClips = Array.isArray(data.clips) ? data.clips : [];
    return [...diskClips, ...(state.mobileBrollPool || [])];
  } catch {
    return state.mobileBrollPool || [];
  }
}

function loadMobileVisionCache() {
  try { return JSON.parse(localStorage.getItem(MOBILE_VISION_KEY) || '{}'); } catch { return {}; }
}
function saveMobileVisionCache(obj) {
  try { localStorage.setItem(MOBILE_VISION_KEY, JSON.stringify(obj)); } catch {}
}

async function loadBrollVisionIndex() {
  if (state.serverOnline && state.runtimeMode === 'local') {
    try {
      const res = await fetch('/api/broll/vision');
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === 'object') {
          state.brollVisionIndex = { ...state.brollVisionIndex, ...data };
        }
      }
    } catch {}
  } else {
    // On HP/Cloud: hydrate vision entries for SD Card / Gallery clips matched by filename+size!
    const mobCache = loadMobileVisionCache();
    for (const c of (state.mobileBrollPool || [])) {
      const sig = `${c.name}_${c.sizeBytes}`;
      if (mobCache[sig]) state.brollVisionIndex[c.url] = mobCache[sig];
    }
  }
  await updateBrollVisionStatusUI();
  return state.brollVisionIndex;
}

async function saveBrollVisionPatch(patchObj, clipObj = null) {
  if (state.serverOnline && state.runtimeMode === 'local') {
    try {
      await fetch('/api/broll/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patchObj),
      });
    } catch {}
  } else if (clipObj && patchObj?.[clipObj.url]) {
    const mobCache = loadMobileVisionCache();
    mobCache[`${clipObj.name}_${clipObj.sizeBytes}`] = patchObj[clipObj.url];
    saveMobileVisionCache(mobCache);
  }
}

async function updateBrollVisionStatusUI() {
  const el = $('brollVisionStatusText');
  if (!el) return;
  const clips = await fetchLocalBrollClips();
  const vids = clips.filter(c => c.type === 'video');
  const analyzed = vids.filter(c => state.brollVisionIndex?.[c.url]?.sceneSummary).length;
  if (!state.serverOnline || state.runtimeMode !== 'local') {
    el.textContent = vids.length === 0
      ? 'Di HP: pilih video .mp4 dari Memori Card lewat Tab 2 ("📂 Upload Banyak Video .MP4")'
      : `📱 ${analyzed}/${vids.length} klip Memori Card HP sudah dilihat Gemini Vision`;
    return;
  }
  el.textContent = vids.length === 0
    ? 'Folder broll/ masih kosong'
    : `${analyzed}/${vids.length} klip sudah dilihat & dipahami Gemini Vision`;
}

async function runBrollVisionAnalyzer() {
  if (!state.settings.aiApiKey?.trim()) {
    toast('Isi Gemini API Key dulu di menu 4. Pengaturan Robot agar AI Vision bisa melihat isi videomu.');
    switchTab('settings');
    return;
  }
  const clips = await fetchLocalBrollClips();
  const vids = clips.filter(c => c.type === 'video');
  if (vids.length === 0) {
    toast(state.runtimeMode === 'local'
      ? 'Folder broll/ masih kosong. Masukkan video .mp4 dulu.'
      : 'Di HP: pilih dulu video .mp4 dari Memori Card lewat Tab 2 ("📂 Upload Banyak Video .MP4")!');
    return;
  }
  await loadBrollVisionIndex();
  const alreadyDone = vids.filter(c => state.brollVisionIndex?.[c.url]?.sceneSummary).length;
  if (alreadyDone === vids.length) {
    toast(`✅ Semua ${vids.length} video B-Roll sudah dianalisa oleh Gemini Vision!`);
    return;
  }

  showBanner(
    `🧠 Gemini Vision Melihat Isi Video (${alreadyDone}/${vids.length})...`,
    'AI membaca adegan nyata di dalam tiap .mp4 (mengabaikan nama file)',
    Math.max(5, Math.round((alreadyDone / vids.length) * 100))
  );

  const summary = await batchAnalyzeBrollVision(clips, state.brollVisionIndex, state.settings, async prog => {
    if (prog.info) {
      state.brollVisionIndex[prog.clip.url] = prog.info;
      await saveBrollVisionPatch({ [prog.clip.url]: prog.info }, prog.clip);
    }
    const pct = Math.round((prog.doneCount / Math.max(1, prog.total)) * 100);
    showBanner(
      `🧠 Gemini Vision Melihat Video (${prog.doneCount}/${prog.total})...`,
      prog.info ? `👁️ Terlihat: "${prog.info.sceneSummary.slice(0, 82)}"` : `⚠️ Lewati: ${prog.clip.name}`,
      pct
    );
    if ($('brollVisionStatusText')) {
      $('brollVisionStatusText').textContent = `${prog.doneCount}/${prog.total} klip sudah dilihat & dipahami Gemini Vision`;
    }
  });

  hideBanner();
  await updateBrollVisionStatusUI();
  toast(`🧠 Selesai! ${summary.doneCount}/${summary.total} klip kini dipahami isi adegannya oleh Gemini Vision (+${summary.newlyAnalyzed} baru)!`);
}

// --- Algorithm Telemetry & Competitor Viral Cloner (Tab 1) ---
function injectAlgorithmTelemetryCard() {
  const tabRobot = $('tab-robot');
  if (!tabRobot || $('algoBrainCard')) return;
  const card = document.createElement('div');
  card.id = 'algoBrainCard';
  card.className = 'card';
  card.style.borderColor = 'rgba(6, 182, 212, 0.35)';
  card.innerHTML = `
    <div class="card-header spread">
      <div>
        <h3>🧠 Otak Algoritma, Presisi Visual & Bedah Kompetitor (ID + Global)</h3>
        <p id="algoStrategySub">Audit otomatis hook 3 detik, CTR judul, juri AI Vision presisi, & kloning sudut pandang kompetitor</p>
      </div>
      <span class="badge badge-cyan" id="algoOverallBadge">Skor Viral: --/100</span>
    </div>
    <div class="form-grid-4" id="algoMetricsRow" style="margin-bottom:12px;">
      <div class="mini-score-card"><div class="mini-score-row"><span>🎯 Title CTR</span><strong id="algoCtrVal">--</strong></div></div>
      <div class="mini-score-card"><div class="mini-score-row"><span>🪝 Hook 3 Detik</span><strong id="algoHookVal">--</strong></div></div>
      <div class="mini-score-card"><div class="mini-score-row"><span>🧲 Retensi Loop</span><strong id="algoPaceVal">--</strong></div></div>
      <div class="mini-score-card"><div class="mini-score-row"><span>🛡️ Policy & Anti-AI</span><strong id="algoSafeVal">--</strong></div></div>
    </div>
    <div class="quick-actions-row" style="margin-bottom:10px;gap:8px;flex-wrap:wrap;">
      <label class="checkbox-pill" style="border-color: rgba(6, 182, 212, 0.45);">
        <input type="checkbox" id="chkVisionVerifyInternet" checked />
        <span>👁️ Juri <strong>AI Vision Ketat</strong> (nilai frame 0–10 vs narasi, tolak &lt;7/10)</span>
      </label>
      <label class="checkbox-pill" style="border-color: rgba(250, 204, 21, 0.45); background: rgba(250, 204, 21, 0.08);">
        <input type="checkbox" id="chkPreferMovingVideo" checked />
        <span>🎬 <strong>Prioritaskan Video Bergerak</strong> (.MP4/.WEBM HD lolos Vision)</span>
      </label>
      <label class="checkbox-pill" style="border-color: rgba(16, 185, 129, 0.45); background: rgba(16, 185, 129, 0.10);">
        <input type="checkbox" id="chkStrictVisualPrecision" checked />
        <span>🎯 <strong>Mode Presisi Ketat</strong> (tolak stok meleset)</span>
      </label>
      <label class="checkbox-pill" style="border-color: rgba(148, 163, 184, 0.35);">
        <input type="checkbox" id="chkAllowLocalBrollInId" />
        <span>🎞️ Izinkan <code>broll/</code> lokal di Mode ID</span>
      </label>
    </div>
    <div id="movingVideoKeyTip" class="hint-text" style="margin-bottom:10px;"></div>
    <div class="input-group">
      <input type="text" id="competitorUrlInput" placeholder="🕵️ Tempel link YouTube / Shorts kompetitor viral (ID atau Luar) untuk dibedah & dikloning..." />
      <button class="btn btn-secondary" id="btnCloneCompetitor">🕵️ Bedah & Kloning</button>
    </div>
    <div id="algoTipsBox" class="hint-text" style="margin-top:8px;"></div>
  `;
  tabRobot.appendChild(card);

  $('btnCloneCompetitor').addEventListener('click', async () => {
    const url = $('competitorUrlInput').value.trim();
    if (!url) { toast('Tempel link video YouTube kompetitor terlebih dulu.'); return; }
    $('btnCloneCompetitor').disabled = true;
    $('btnCloneCompetitor').textContent = '⏳ Membedah...';
    try {
      const activeMarket = $('marketSelect')?.value || state.project.marketCode || 'ID';
      const res = await analyzeCompetitorVideo(url, state.settings, activeMarket);
      state.project.topic = res.counterTopic;
      state.project.name = res.counterTopic.slice(0, 44);
      state.project.competitorBrief = {
        competitorTitle: res.competitorTitle || res.meta?.title || '',
        channelName: res.channelName || res.meta?.authorName || '',
        coreSubject: res.coreSubject || '',
        keyFacts: Array.isArray(res.keyFacts) ? res.keyFacts : [],
        visualWorld: res.visualWorld || '',
        forbiddenVisuals: Array.isArray(res.forbiddenVisuals) ? res.forbiddenVisuals : [],
        detectedFormula: res.detectedFormula || '',
        recommendedAngle: res.recommendedAngle || '',
      };
      $('topicInput').value = res.counterTopic;
      $('projectTitleInput').value = state.project.name;
      if (res.estimatedFormat === '9:16') $('outputModeSelect').value = 'shorts';
      if (res.suggestedNicheId && $('nicheSelect')) {
        $('nicheSelect').value = res.suggestedNicheId;
        state.project.nicheId = res.suggestedNicheId;
      }
      if (res.suggestedPersonaId && $('personaSelect')) {
        $('personaSelect').value = res.suggestedPersonaId;
        state.project.personaId = res.suggestedPersonaId;
      }
      const sourceReadTag = res.hasTranscript
        ? '📄 Transkrip + Deskripsi YouTube terbaca penuh'
        : (res.hasDescription ? '📝 Deskripsi + Tag YouTube terbaca' : '🔎 Judul & Metadata YouTube');
      const factsHtml = (res.keyFacts || []).length > 0
        ? `<br/>• <strong>Poin Inti Terkunci:</strong> ${res.keyFacts.slice(0, 4).join(' • ')}`
        : '';
      $('algoTipsBox').innerHTML = `✅ <strong>X-Ray Kompetitor (${sourceReadTag}):</strong><br/>• <strong>Isi Asli Video:</strong> ${res.coreSubject || res.competitorTitle}${factsHtml}<br/>• <strong>Formula:</strong> ${res.detectedFormula}<br/>• <strong>Strategi Kalahkan:</strong> ${res.recommendedAngle}<br/>• <em>Brief X-Ray sudah dikunci ke Otak Robot — topik tidak akan melenceng! Klik "⚡ JALANKAN ROBOT" atau "📝 Buat & Review Dulu".</em>`;
      toast('🕵️ X-Ray kompetitor selesai! Isi & topik asli sudah terkunci 100% ke Otak Robot.');
    } catch (err) {
      toast(`Gagal bedah kompetitor: ${err.message}`);
    } finally {
      $('btnCloneCompetitor').disabled = false;
      $('btnCloneCompetitor').textContent = '🕵️ Bedah & Kloning';
    }
  });
}

function updateAlgorithmTelemetryUI() {
  const audit = state.project.algorithmAudit || analyzeAlgorithmScore(state.project);
  state.project.algorithmAudit = audit;
  if ($('algoOverallBadge')) {
    $('algoOverallBadge').className = audit.overall >= 85 ? 'badge badge-green' : 'badge badge-gold';
    $('algoOverallBadge').textContent = `Skor Viral: ${audit.overall}/100${audit.autoRefined ? ' ✨ Auto-Refined' : ''}`;
    $('algoCtrVal').textContent = `${audit.ctrScore}/100`;
    $('algoHookVal').textContent = `${audit.hookScore}/100`;
    $('algoPaceVal').textContent = `${audit.retentionScore ?? audit.pacingScore}/100`;
    const policyCombined = Math.round(((audit.safetyScore || 100) + (audit.originalityScore ?? 100)) / 2);
    $('algoSafeVal').textContent = `${policyCombined}/100`;
    $('algoTipsBox').innerHTML = (audit.tips || []).map(t => `• ${t}`).join('<br/>');
  }
}

// --- Server & YouTube Status ---
async function checkServerHealth() {
  const pill = $('serverStatusPill');
  if (window.location.protocol === 'file:') {
    pill.innerHTML = `<span class="dot offline"></span><span>Buka via Start-ApexEngine.bat</span>`;
    $('sidebarYtPill').innerHTML = `<span class="dot offline"></span><span>Jangan buka file://</span>`;
    $('runtimeModeText').textContent = 'Jangan klik langsung index.html! Jalankan Start-ApexEngine.bat.';
    return;
  }
  try {
    const res = await fetchWithTimeout('/api/health', { cache: 'no-store' }, 3500);
    if (!res.ok) throw new Error('offline');
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) throw new Error('non-json');
    const data = await res.json();
    if (!data || !data.ok) throw new Error('invalid');

    state.serverOnline = true;
    state.runtimeMode = data.mode === 'cloud' ? 'cloud' : 'local';
    state.localVoices = data.voices || [];
    if (state.runtimeMode === 'local') {
      await syncSettingsWithLocalDisk();
    }
    if (state.runtimeMode === 'local' && !state.settings.localVoice && state.localVoices.length > 0) {
      state.settings.localVoice = state.localVoices[0].name;
    }
    if (state.runtimeMode === 'cloud' && state.settings.ttsProvider === 'local') {
      state.settings.ttsProvider = 'multilang';
    }

    const label = state.runtimeMode === 'cloud'
      ? `Cloud Online (${data.region || 'Pages'})`
      : `Local PC Engine (${state.localVoices.length} Voices)`;
    pill.innerHTML = `<span class="dot online"></span><span>${label}</span>`;
    $('runtimeModeText').textContent = state.runtimeMode === 'cloud'
      ? `Cloud Online Active — ${data.engine}`
      : `Local PC Engine Active — ${data.engine}`;

    hydrateSettingsUI();
    // Prioritaskan cek YouTube DULU sebelum scan disk exports/ & broll/ agar tidak ngantre!
    await refreshYouTubeStatus();
    setTimeout(() => {
      loadExportsLibrary();
      loadBrollVisionIndex();
    }, 150);
  } catch {
    state.serverOnline = false;
    state.runtimeMode = 'cloud';
    if (state.settings.ttsProvider === 'local') state.settings.ttsProvider = 'multilang';
    pill.innerHTML = `<span class="dot online"></span><span>Browser Cloud Mode</span>`;
    $('runtimeModeText').textContent = 'Mode Browser / HP Mandiri Aktif';
    hydrateSettingsUI();
    await refreshYouTubeStatus();
    setTimeout(() => {
      loadExportsLibrary();
      loadBrollVisionIndex();
    }, 150);
  }
}

async function handleCloudYouTubeOAuthReturn() {
  const hash = window.location.hash || '';
  if (!hash.includes('access_token=')) return false;
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const accessToken = params.get('access_token');
  const expiresIn = Number(params.get('expires_in') || 3600);
  if (!accessToken) return false;
  history.replaceState(null, '', window.location.pathname + window.location.search);

  let channelTitle = 'YouTube Channel';
  let channelId = '';
  try {
    const chRes = await fetchWithTimeout('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', {
      headers: { Authorization: `Bearer ${accessToken}` },
    }, 5000);
    if (chRes.ok) {
      const chData = await chRes.json();
      const item = chData?.items?.[0];
      if (item) {
        channelTitle = item.snippet?.title || channelTitle;
        channelId = item.id || '';
      }
    }
  } catch {}

  saveCloudYtToken({
    accessToken,
    expiresAt: Date.now() + expiresIn * 1000,
    channelTitle,
    channelId,
  });
  toast(`🟢 YouTube HP berhasil terhubung: ${channelTitle}!`);
  return true;
}

async function refreshYouTubeStatus() {
  const sidePill = $('sidebarYtPill');
  const badge = $('ytConnectionBadge');

  // CLOUD / HP MODE: Direct Browser Google OAuth 2.0 + Resumable YouTube Upload!
  if (!state.serverOnline || state.runtimeMode !== 'local') {
    const cloudRedirect = `${window.location.origin}/`;
    if ($('ytRedirectUriInput')) $('ytRedirectUriInput').value = cloudRedirect;
    const savedClientId = localStorage.getItem(CLOUD_YT_CLIENT_KEY) || '';
    if (savedClientId && $('ytClientIdInput') && !$('ytClientIdInput').value) {
      $('ytClientIdInput').value = savedClientId;
    }

    const tok = loadCloudYtToken();
    if (tok) {
      state.youtube = { connected: true, configured: true, channelTitle: tok.channelTitle, channelId: tok.channelId, clientId: savedClientId, redirectUri: cloudRedirect, cloud: true };
      badge.className = 'badge badge-green';
      badge.textContent = `🟢 HP Terhubung: ${tok.channelTitle || 'YouTube'}`;
      $('btnConnectYouTube').textContent = '🔄 Perbarui Login YouTube';
      $('btnDisconnectYouTube').classList.remove('hidden');
      sidePill.innerHTML = `<span class="dot online"></span><span>YT HP: ${(tok.channelTitle || 'Connected').slice(0, 15)}</span>`;
      if (tok.channelTitle && (!state.project.channelHandle || state.project.channelHandle === '@ApexAIWealth')) {
        const cleanHandle = '@' + tok.channelTitle.split(',')[0].replace(/[^a-zA-Z0-9]/g, '').slice(0, 22);
        if (cleanHandle.length > 2) {
          state.project.channelHandle = cleanHandle;
          $('channelHandleInput').value = cleanHandle;
        }
      }
      syncRemoteYouTubeScheduledSlots();
    } else {
      state.youtube = { connected: false, configured: !!savedClientId, channelTitle: '', clientId: savedClientId, redirectUri: cloudRedirect, cloud: true };
      badge.className = 'badge badge-cyan';
      badge.textContent = '⚪ Hubungkan YouTube HP (Cukup Client ID)';
      $('btnConnectYouTube').textContent = '🔗 Hubungkan YouTube dari HP';
      $('btnDisconnectYouTube').classList.add('hidden');
      sidePill.innerHTML = `<span class="dot offline"></span><span>YT HP: Belum Login</span>`;
    }
    return;
  }
  try {
    const res = await fetchWithTimeout('/api/youtube/status', { cache: 'no-store' }, 3500);
    if (!res.ok) throw new Error('yt status error');
    const data = await res.json();
    state.youtube = data;
    if (data.redirectUri) $('ytRedirectUriInput').value = data.redirectUri;
    if (data.clientId && !$('ytClientIdInput').value) $('ytClientIdInput').value = data.clientId;

    const badge = $('ytConnectionBadge');
    if (data.connected) {
      badge.className = 'badge badge-green';
      badge.textContent = `🟢 Terhubung: ${data.channelTitle || 'YouTube'}`;
      $('btnConnectYouTube').textContent = '🔄 Ganti Channel';
      $('btnDisconnectYouTube').classList.remove('hidden');
      sidePill.innerHTML = `<span class="dot online"></span><span>YT: ${(data.channelTitle || 'Connected').slice(0, 18)}</span>`;

      if (data.channelTitle && (!state.project.channelHandle || state.project.channelHandle === '@ApexAIWealth')) {
        const cleanHandle = '@' + data.channelTitle.split(',')[0].replace(/[^a-zA-Z0-9]/g, '').slice(0, 22);
        if (cleanHandle.length > 2) {
          state.project.channelHandle = cleanHandle;
          $('channelHandleInput').value = cleanHandle;
        }
      }
      syncRemoteYouTubeScheduledSlots();
    } else {
      badge.className = 'badge badge-cyan';
      badge.textContent = '⚪ Belum Terhubung';
      $('btnConnectYouTube').textContent = '🔗 Hubungkan YouTube';
      $('btnDisconnectYouTube').classList.add('hidden');
      sidePill.innerHTML = `<span class="dot offline"></span><span>YT: Belum Terhubung</span>`;
    }
  } catch {
    badge.className = 'badge badge-cyan';
    badge.textContent = '⚪ Gagal Cek (Cek Server)';
    sidePill.innerHTML = `<span class="dot offline"></span><span>YT: Offline</span>`;
  }
}

function refreshMarketLocalizedUI() {
  const marketCode = $('marketSelect')?.value || state.project.marketCode || 'ID';
  const market = TARGET_MARKETS.find(m => m.code === marketCode) || TARGET_MARKETS[0];
  const isId = market.lang === 'id';
  state.project.marketCode = market.code;
  state.project.language = market.lang || 'en';

  // Perbarui daftar Niche sesuai bahasa pasar aktif (Indonesia vs Global)
  const prevNiche = $('nicheSelect')?.value || state.project.nicheId || HIGH_RPM_NICHES[0].id;
  if ($('nicheSelect')) {
    $('nicheSelect').innerHTML = HIGH_RPM_NICHES.map(n => {
      const label = isId
        ? `${n.nameId || n.name} (Viral ${n.viralSpeed}%)`
        : `${n.name} ($${n.rpmRange[0]}-$${n.rpmRange[1]} RPM)`;
      return `<option value="${n.id}">${label}</option>`;
    }).join('');
    $('nicheSelect').value = prevNiche;
  }

  if ($('btnQuickMarketID')) $('btnQuickMarketID').classList.toggle('active', isId);
  if ($('btnQuickMarketUS')) $('btnQuickMarketUS').classList.toggle('active', !isId);
  if ($('btnRobotAutoTrend')) {
    $('btnRobotAutoTrend').textContent = isId ? '🔥 Auto Tren ID' : `🔥 Auto Tren ${market.code}`;
  }
  if ($('btnScanLiveTrendsQuick')) {
    $('btnScanLiveTrendsQuick').textContent = isId ? '🔍 Tarik Tren Indonesia Live' : `🔍 Tarik Tren ${market.code} Live`;
  }
  if ($('topicInput')) {
    $('topicInput').placeholder = isId
      ? 'Contoh: 5 AI Gratis 2026 / Kisah Robot Kecil / Kejadian Lucu Otak Jam 2 Pagi...'
      : 'Example: 7 Free AI Tools in 2026 / The Tiny Paper Boat / Fun Facts...';
  }

  // Muat ide cepat sesuai bahasa pasar aktif
  renderQuickIdeas(HIGH_RPM_NICHES.flatMap(n => {
    const list = (isId && Array.isArray(n.sampleTopicsId) && n.sampleTopicsId.length > 0)
      ? n.sampleTopicsId
      : n.sampleTopics;
    return list.map(t => ({ topic: t, nicheId: n.id }));
  }));
}

function populateDropdowns() {
  $('marketSelect').innerHTML = TARGET_MARKETS.map(
    m => `<option value="${m.code}">${m.name}</option>`
  ).join('');
  $('marketSelect').value = state.project.marketCode || 'ID';

  if ($('personaSelect')) {
    $('personaSelect').innerHTML = NARRATION_PERSONAS.map(
      p => `<option value="${p.id}">${p.name}</option>`
    ).join('');
    $('personaSelect').value = state.project.personaId || 'auto-best';
  }
  $('subtitleStyleSelect').innerHTML = CAPTION_STYLES.map(
    c => `<option value="${c.id}">${c.name}</option>`
  ).join('');
  $('colorGradeSelect').innerHTML = COLOR_GRADES.map(
    g => `<option value="${g.id}">🎨 ${g.name}</option>`
  ).join('');
  $('bgmStyleSelect').innerHTML = BGM_STYLES.map(
    b => `<option value="${b.id}">${b.name}</option>`
  ).join('');
  if ($('dubLangSelect')) {
    $('dubLangSelect').innerHTML = DUBBING_LANGUAGES.map(
      l => `<option value="${l.code}">${l.name}</option>`
    ).join('');
  }
  if ($('remixStyleSelect')) {
    $('remixStyleSelect').innerHTML = REMIX_STYLES.map(
      r => `<option value="${r.id}">${r.name}</option>`
    ).join('');
  }

  refreshMarketLocalizedUI();
}

function renderQuickIdeas(items) {
  $('quickIdeasGrid').innerHTML = items.map(item => {
    const scoreTag = item.score ? `[${item.score}] ` : '';
    const icon = item.badge ? item.badge : (item.isNews ? '📰' : '⚡');
    return `<button class="trend-chip" data-niche="${item.nicheId || state.project.nicheId}" data-topic="${item.topic.replace(/"/g, '&quot;')}">${scoreTag}${icon} • ${item.topic}</button>`;
  }).join('');

  $('quickIdeasGrid').querySelectorAll('.trend-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      state.project.competitorBrief = null;
      state.project.topic = btn.dataset.topic;
      state.project.nicheId = btn.dataset.niche;
      state.project.name = btn.dataset.topic.slice(0, 44);
      $('topicInput').value = state.project.topic;
      $('nicheSelect').value = state.project.nicheId;
      $('projectTitleInput').value = state.project.name;
      toast('Topik dipilih! Klik "⚡ JALANKAN ROBOT AUTOPILOT" untuk langsung produksi.');
    });
  });
}

function hydrateSettingsUI() {
  $('cfgAiProvider').value = state.settings.aiProvider;
  $('cfgAiModel').value = state.settings.aiModel;
  $('cfgAiApiKey').value = state.settings.aiApiKey;
  $('ttsProviderSelect').value = state.settings.ttsProvider;
  $('bgmStyleSelect').value = state.project.bgmStyle;
  if ($('cfgVisualProvider')) $('cfgVisualProvider').value = state.settings.visualProvider || 'internet-first';
  if ($('robotVisualModeSelect')) $('robotVisualModeSelect').value = state.settings.visualProvider || 'internet-first';
  if ($('chkAutoCleanupUploaded')) $('chkAutoCleanupUploaded').checked = isAutoCleanupEnabled();
  $('cfgElevenKey').value = state.settings.elevenLabsApiKey;
  $('cfgOpenAiTtsKey').value = state.settings.openaiTtsApiKey;
  $('cfgPexelsKey').value = state.settings.pexelsApiKey;
  $('cfgPixabayKey').value = state.settings.pixabayApiKey;
  updateMovingVideoKeyTip();
}

function updateMovingVideoKeyTip() {
  const tip = $('movingVideoKeyTip');
  if (!tip) return;
  const hasPex = !!(state.settings.pexelsApiKey || '').trim();
  const hasPix = !!(state.settings.pixabayApiKey || '').trim();
  if (hasPex || hasPix) {
    const activeSrc = [hasPex ? 'Pexels HD' : '', hasPix ? 'Pixabay HD' : ''].filter(Boolean).join(' + ');
    tip.innerHTML = `<span style="color:#6ee7b7;">✅ <strong>Mesin Video Bergerak Aktif (${activeSrc}):</strong> Robot otomatis memanen klip .MP4 HD bergerak &amp; menyeleksinya lewat Juri AI Vision!</span>`;
  } else {
    tip.innerHTML = `💡 <strong>Ingin 100% Scene Video Bergerak (.MP4 HD)?</strong> Isi API Key gratis <strong>Pexels</strong> atau <strong>Pixabay</strong> (daftar 1 menit gratis) di <a href="#" id="lnkJumpPexelsSettings" style="color:#fde047;text-decoration:underline;font-weight:700;">⚙️ Tab 4 Pengaturan Robot</a> — tanpa itu, robot memakai video Wikimedia/NASA + foto HD bergerak (Ken Burns).`;
    const lnk = $('lnkJumpPexelsSettings');
    if (lnk) {
      lnk.addEventListener('click', e => {
        e.preventDefault();
        switchTab('settings');
        setTimeout(() => $('cfgPexelsKey')?.focus(), 180);
      });
    }
  }
}

function syncProjectInputs() {
  const mObj = TARGET_MARKETS.find(m => m.code === $('marketSelect').value) || TARGET_MARKETS[0];
  state.project.name = $('projectTitleInput').value.trim() || (mObj.lang === 'id' ? 'Proyek Konten Viral ID' : 'Global High-RPM Project');
  state.project.topic = $('topicInput').value.trim();
  state.project.nicheId = $('nicheSelect').value;
  state.project.marketCode = mObj.code;
  state.project.language = mObj.lang || 'en';
  if ($('personaSelect')) state.project.personaId = $('personaSelect').value || 'auto-best';
  if ($('chkMadeForKids')) state.project.madeForKids = !!$('chkMadeForKids').checked;
  state.project.sceneCount = Number($('sceneCountSelect').value) || 6;
  state.project.subtitle.style = $('subtitleStyleSelect').value;
  state.project.renderQuality = $('renderQualitySelect').value;
  const outMode = $('outputModeSelect').value;
  state.project.format = outMode === 'shorts' ? '9:16' : '16:9';
}

function rebuildChaptersInDescription() {
  let cursor = 0;
  const chapters = state.project.scenes.map(s => {
    const mm = String(Math.floor(cursor / 60)).padStart(2, '0');
    const ss = String(Math.floor(cursor % 60)).padStart(2, '0');
    cursor += getSceneSlotTiming(s).slotDuration;
    return `${mm}:${ss} - ${s.headline}`;
  }).join('\n');

  let desc = (state.project.seo.description || '')
    .replace(/\[Insert[^\]]*\]/gi, '')
    .replace(/https?:\/\/yourlink\.com[^\s]*/gi, '')
    .replace(/(?:^|\n)Timestamps:\s*\n(?:\d{1,2}:\d{2}[^\n]*\n?)+/gi, '\n')
    .trim();

  const regex = /⏱️ TIMESTAMPS \/ CHAPTERS:[\s\S]*?(?=\n\n|$)/;
  desc = regex.test(desc)
    ? desc.replace(regex, `⏱️ TIMESTAMPS / CHAPTERS:\n${chapters}`)
    : `${desc}\n\n⏱️ TIMESTAMPS / CHAPTERS:\n${chapters}`;
  state.project.seo.description = desc.replace(/\n{3,}/g, '\n\n').trim();
  $('seoDescriptionInput').value = state.project.seo.description;
}

// --- AUTONOMOUS ROBOT MASTER PIPELINE (Anti-Repetition + Live Breaking News RSS!) ---
async function pickLiveViralTopicForNiche(transformAngle = true) {
  const usedList = loadUsedTopics();
  const used = new Set(usedList);
  const niche = HIGH_RPM_NICHES.find(n => n.id === $('nicheSelect').value) || HIGH_RPM_NICHES[0];
  const marketCode = $('marketSelect').value || 'ID';
  const marketObj = TARGET_MARKETS.find(m => m.code === marketCode) || TARGET_MARKETS[0];
  const isId = marketObj.lang === 'id';
  const personaId = $('personaSelect')?.value || state.project.personaId || 'auto-best';

  let seedVariants;
  if (isId && Array.isArray(niche.seedKeywordsId) && niche.seedKeywordsId.length > 0) {
    seedVariants = niche.seedKeywordsId;
  } else {
    const baseKeyword = niche.name.replace(/^[^a-zA-Z0-9]+/, '').split(/[&,]/)[0].trim();
    seedVariants = [`${baseKeyword} 2026`, `best ${baseKeyword}`, `how ${baseKeyword}`, `why ${baseKeyword}`];
  }
  const chosenSeed = seedVariants[Math.floor(Math.random() * seedVariants.length)];
  try {
    const data = await fetchOverseasTrends(chosenSeed, marketCode);
    const newsList = Array.isArray(data.breakingNews) ? data.breakingNews : [];
    const ranked = scoreTrendOpportunities(data, niche.id, usedList);

    if (ranked.length > 0) {
      renderQuickIdeas(ranked.slice(0, 14));
      const topPick = ranked[Math.floor(Math.random() * Math.min(3, ranked.length))];
      let finalTopic = topPick.topic;
      let angleReason = '';

      if (transformAngle && state.settings.aiApiKey?.trim()) {
        const angled = await transformTrendIntoViralAngle(topPick.topic, niche.id, marketCode, newsList, state.settings, personaId);
        if (angled?.viralTopic) {
          finalTopic = angled.viralTopic;
          angleReason = angled.angleReason || '';
        }
      }

      return {
        topic: finalTopic,
        rawTrend: topPick.topic,
        trendScore: topPick.score,
        angleReason,
        newsContext: newsList.slice(0, 6),
        fromNews: topPick.isNews,
        sourceName: topPick.sourceName || topPick.badge,
      };
    }
  } catch {}

  const ownSamples = (isId && Array.isArray(niche.sampleTopicsId) && niche.sampleTopicsId.length > 0)
    ? niche.sampleTopicsId
    : niche.sampleTopics;
  const nicheFresh = ownSamples.filter(t => !used.has(t.trim().toLowerCase()));
  const allSamples = HIGH_RPM_NICHES.flatMap(n => (isId && n.sampleTopicsId?.length ? n.sampleTopicsId : n.sampleTopics))
    .filter(t => !used.has(t.trim().toLowerCase()));
  const pool = nicheFresh.length > 0 ? nicheFresh : (allSamples.length > 0 ? allSamples : ownSamples);
  return { topic: pool[Math.floor(Math.random() * pool.length)], newsContext: [], fromNews: false };
}

async function runFullRobot(autoRenderAndUpload = true) {
  try {
    syncProjectInputs();
    resetRobotStages();

    let liveNewsContext = [];
    // CRITICAL v6.1 FIX: Hormati 100% topik yang diketik user atau hasil Bedah & Kloning!
    // Robot HANYA memilih topik tren otomatis jika kotak Topik Konten benar-benar KOSONG.
    if (!state.project.topic) {
      setRobotStage('st-script', 'running', 'Scan Berita & Tren...');
      showBanner('🤖 1/5 • Robot Memindai Breaking News & Tren YouTube Hari Ini...', 'Mengambil berita aktual + tren pencarian', 8);
      const picked = await pickLiveViralTopicForNiche();
      state.project.topic = picked.topic;
      liveNewsContext = picked.newsContext || [];
      state.project.name = state.project.topic.slice(0, 44);
      $('topicInput').value = state.project.topic;
      $('projectTitleInput').value = state.project.name;
      toast(picked.fromNews
        ? `📰 Breaking News dipilih otomatis: "${state.project.topic}"`
        : `🔥 Tren YouTube baru dipilih: "${state.project.topic}"`);
    } else {
      // Jangan pernah menyuntikkan berita acak ke hasil Bedah Kompetitor, Komedi, Animasi 3D, atau Dongeng Anak (agar topik tidak melenceng!)
      const newsFriendlyNiches = new Set(['ai-wealth-tech', 'personal-finance', 'business-case-study', 'viral-trending-all', 'longevity-health']);
      const allowNews = !state.project.competitorBrief && newsFriendlyNiches.has(state.project.nicheId);
      if (allowNews) {
        setRobotStage('st-script', 'running', 'Riset Fakta Topik...');
        showBanner('🤖 1/5 • Mencari Fakta Relevan untuk Topikmu...', state.project.topic, 10);
        try {
          const trendData = await fetchOverseasTrends(state.project.topic, state.project.marketCode);
          const topicWords = Array.from(new Set(
            state.project.topic.toLowerCase().match(/[a-z0-9]{4,}/g) || []
          )).filter(w => !['yang', 'untuk', 'dengan', 'dalam', 'dari', 'pada', 'akan', 'bisa', 'cara', 'kenapa', 'fakta', 'rahasia', 'ternyata', 'that', 'with', 'from', 'about', 'this', 'what', 'when'].includes(w));
          liveNewsContext = (trendData.breakingNews || [])
            .filter(n => {
              const t = `${n.title || ''} ${n.summary || ''}`.toLowerCase();
              return topicWords.some(w => t.includes(w));
            })
            .slice(0, 4);
        } catch {}
      }
    }
    recordUsedTopic(state.project.topic);
    if (liveNewsContext.length > 0) {
      toast(`📰 ${liveNewsContext.length} berita aktual minggu ini disuntikkan ke narasi AI!`);
    }

    // Channel Feedback Loop: ambil pola 5 video terlaris dari channel sendiri
    let topWinners = [];
    if (state.runtimeMode === 'local' && state.youtube.connected) {
      try {
        const wRes = await fetch('/api/youtube/winners');
        if (wRes.ok) topWinners = (await wRes.json()).titles || [];
      } catch {}
    } else {
      const ytTok = loadCloudYtToken();
      if (ytTok?.accessToken) topWinners = await fetchTopChannelWinners(ytTok.accessToken);
    }

    // STAGE 1: Script, Hook Audit & SEO AI (Grounded in Live Breaking News + Channel Winners!)
    setRobotStage('st-script', 'running', 'Menulis & Audit Hook...');
    showBanner('🤖 1/5 • Otak Algoritma Menulis Script & Mengaudit Hook 3 Detik...', state.project.topic, 15);
    const blueprint = await generateFullContentBlueprint({
      topic: state.project.topic,
      nicheId: state.project.nicheId,
      marketCode: state.project.marketCode,
      format: state.project.format,
      sceneCount: state.project.sceneCount,
      tone: state.project.tone,
      personaId: state.project.personaId || 'auto-best',
      madeForKids: !!state.project.madeForKids,
      newsContext: liveNewsContext,
      topWinners,
      competitorBrief: state.project.competitorBrief || null,
    }, state.settings);

    const activeMarketObj = TARGET_MARKETS.find(m => m.code === state.project.marketCode) || TARGET_MARKETS[0];
    const activeLang = activeMarketObj.lang || 'en';
    state.project.language = activeLang;
    state.project.source = blueprint.source;
    state.project.algorithmAudit = blueprint.algorithmAudit || null;
    if (blueprint.warning) toast(`⚠️ ${blueprint.warning}`);
    state.project.topicBrief = blueprint.topicBrief || null;
    state.project.strategy = blueprint.strategy;
    state.project.scenes = blueprint.scenes;
    state.project.seo = { ...state.project.seo, ...blueprint.seo };
    state.project.thumbnail = {
      ...state.project.thumbnail,
      headline: blueprint.seo?.thumbnailHeadline || state.project.topic.split(' ').slice(0, 4).join(' ').toUpperCase(),
      subtext: blueprint.seo?.thumbnailSubtext || (activeLang === 'id' ? '95% BELUM TAHU' : '95% MISS THIS'),
      badge: blueprint.seo?.thumbnailBadge || (activeLang === 'id' ? 'FAKTA 2026' : '2026 SHIFT'),
      bgImageUrl: '',
    };
    const nicheObj = HIGH_RPM_NICHES.find(n => n.id === state.project.nicheId);
    if (nicheObj) state.project.bgmStyle = nicheObj.bgmStyle;
    setRobotStage('st-script', 'done', `${blueprint.scenes.length} Scene • Skor ${blueprint.algorithmAudit?.overall || 90}/100`);

    // STAGE 2 & 3: Parallel Voiceover + Realistic Visuals/B-Roll
    const scenes = state.project.scenes;
    const total = scenes.length;
    const isIndonesiaMode = state.project.marketCode === 'ID';
    const allowLocalInId = !!$('chkAllowLocalBrollInId')?.checked;
    const preferMovingVideo = $('chkPreferMovingVideo') ? !!$('chkPreferMovingVideo').checked : true;
    // Mode Indonesia: folder broll/ luar negeri dikunci mati kecuali user mengizinkan stok lokal sendiri
    const localBrollPool = (isIndonesiaMode && !allowLocalInId) ? [] : await fetchLocalBrollClips();
    setRobotStage('st-voice', 'running', `0/${total}`);
    setRobotStage('st-visual', 'running', `0/${total}`);

    let vDone = 0;
    let mDone = 0;
    const updatePar = () => {
      const pct = 22 + Math.round(((vDone + mDone) / (total * 2)) * 50);
      showBanner(`🤖 2-3/5 • Voice Studio (${vDone}/${total}) & Visual Realistis (${mDone}/${total})...`, 'Proses paralel kecepatan tinggi', pct);
    };

    const voiceJob = runParallelPool(scenes, 1, async sc => {
      try {
        const res = await synthesizeVoiceover(sc.narration, state.settings, activeLang);
        sc.audioUrl = res.url;
        sc.audioDuration = res.duration;
        sc.duration = res.duration;
        sc.audioProvider = res.provider;
      } catch (e) { console.warn('Voice err:', e); }
      vDone++;
      setRobotStage('st-voice', vDone === total ? 'done' : 'running', `${vDone}/${total} Selesai`);
      updatePar();
    });

    const usedBrollUrls = new Set();
    let veoWarnShown = false;
    const isLocalServer = state.serverOnline && state.runtimeMode === 'local';
    const visMode = state.settings.visualProvider || 'internet-first';
    const useHybridLocalFirst = visMode === 'broll-first' && (!isIndonesiaMode || allowLocalInId);
    if (visMode === 'broll-first' && isIndonesiaMode && !allowLocalInId) {
      toast('🇮🇩 Mode Indonesia: Stok broll/ luar negeri otomatis dinonaktifkan — centang "Izinkan broll/ lokal di Mode ID" jika punya stok video sendiri!');
    }
    if (useHybridLocalFirst && isLocalServer && Object.keys(state.brollVisionIndex || {}).length === 0) {
      await loadBrollVisionIndex();
    }

    const wantVisionGate = !!($('chkVisionVerifyInternet')?.checked && state.settings.aiApiKey?.trim() && state.settings.aiProvider === 'gemini');
    const wantStrictPrecision = $('chkStrictVisualPrecision') ? !!$('chkStrictVisualPrecision').checked : true;
    let totalRejectedCandidates = 0;

    // STAGE 3 (v6.3 PRO STRICT PRE-SELECTION VISION GATEKEEPER):
    // Seleksi & audit AI Vision bekerja LANGSUNG DI AWAL saat memilih setiap scene (membandingkan 5-6 kandidat nyata,
    // MENOLAK ketat semua kandidat <7/10, menulis ulang query & mencari ulang hingga 3 putaran SEBELUM diterima)!
    const visConcurrency = wantVisionGate ? 1 : 3;
    const visualJob = runParallelPool(scenes, visConcurrency, async (sc, i) => {
      try {
        if (useHybridLocalFirst && localBrollPool.length > 0 && i % 2 === 1) {
          const localClip = pickBestMatchingBroll(sc, localBrollPool, usedBrollUrls, true, 6);
          if (localClip) {
            sc.mediaUrl = localClip.url;
            sc.mediaType = localClip.type;
            sc.mediaSource = state.brollVisionIndex?.[localClip.url]?.sceneSummary ? '🧠 Vision B-Roll' : '🎥 Local B-Roll';
            sc.mediaBadge = state.brollVisionIndex?.[localClip.url]?.sceneSummary ? '🧠 VISION BROLL' : '🎥 LOCAL BROLL';
            sc.isInternetMedia = false;
            sc.selectionPassed = true;
            mDone++;
            setRobotStage('st-visual', mDone === total ? 'done' : 'running', `${mDone}/${total} Variasi`);
            updatePar();
            return;
          }
        }

        if (visMode === 'veo') {
          const vis = await fetchSceneVisual(sc, state.settings, state.project.format, {
            isLocalServer,
            marketCode: state.project.marketCode,
            saveToLocalBroll: false,
            verifyWithVision: wantVisionGate,
            strictPrecision: wantStrictPrecision,
          });
          if (vis.warning && !veoWarnShown) { veoWarnShown = true; toast(`💡 ${vis.warning}`); }
          if (vis.url) {
            sc.mediaUrl = vis.url;
            sc.mediaType = vis.type;
            sc.mediaSource = vis.source || 'Google Veo AI';
            sc.mediaBadge = vis.sourceBadge || '🎬 VEO AI';
            sc.isInternetMedia = true;
            sc.selectionPassed = true;
          }
        } else {
          // STRICT PRE-SELECTION GATEKEEPER (bekerja sejak awal pemilihan tiap scene!)
          const sel = await selectStrictVerifiedVisualForScene(sc, state.project, state.settings, {
            aspectRatio: state.project.format,
            maxRounds: wantVisionGate ? 3 : 1,
            verifyWithVision: wantVisionGate,
            preferMovingVideo,
            onStatus: st => {
              const phaseTxt = st.phase === 'judging'
                ? `Juri Vision menilai ${st.poolSize || 5} kandidat (R${st.round}/${st.maxRounds})`
                : (st.phase === 'rejected_retrying'
                  ? `Ditolak (<7/10) • cari ulang putaran ${Math.min(st.maxRounds, st.round + 1)}/${st.maxRounds}`
                  : `Mengumpulkan kandidat HD (R${st.round}/${st.maxRounds})`);
              setRobotStage('st-visual', 'running', `🛡️ S${i + 1}: ${phaseTxt.slice(0, 28)}`);
            },
          });
          totalRejectedCandidates += sel.rejected || 0;
          if (i === 0 && sc.mediaUrl && sc.mediaType === 'image') {
            state.project.thumbnail.bgImageUrl = sc.mediaUrl;
          }
          if (!sc.mediaUrl && localBrollPool.length > 0) {
            const backupClip = pickBestMatchingBroll(sc, localBrollPool, usedBrollUrls, true, 0);
            if (backupClip) {
              sc.mediaUrl = backupClip.url;
              sc.mediaType = backupClip.type;
              sc.mediaSource = 'Backup Local B-Roll (Offline)';
              sc.mediaBadge = '🎥 BACKUP BROLL';
              sc.isInternetMedia = false;
            }
          }
        }
      } catch (e) { console.warn('Visual selection err:', e); }
      mDone++;
      const passedSoFar = scenes.filter(s => s.selectionPassed !== false && !!s.mediaUrl).length;
      setRobotStage('st-visual', mDone === total ? 'done' : 'running', `🛡️ ${passedSoFar}/${total} Lolos Seleksi`);
      updatePar();
    });

    await Promise.all([voiceJob, visualJob]);

    // STAGE 3.5 (STRICT PRE-RENDER QUALITY GATE):
    // Jika masih ada scene yang gagal lolos seleksi (<7/10 atau kosong), jalankan 1 putaran penyelamatan ketat otomatis!
    let failedScenes = scenes.filter(s => !s.mediaUrl || (typeof s.directorScore === 'number' && s.directorScore < 7));
    if (failedScenes.length > 0 && wantVisionGate) {
      setRobotStage('st-visual', 'running', `🛡️ Penyelamatan ${failedScenes.length} scene...`);
      showBanner(
        `🛡️ 3.5/5 • Gerbang Kualitas Menyelamatkan ${failedScenes.length} Scene yang Ditolak...`,
        'Mencari ulang kandidat baru & menilai ulang ketat sebelum video diizinkan render',
        76
      );
      for (const sc of failedScenes) {
        const rescue = await selectStrictVerifiedVisualForScene(sc, state.project, state.settings, {
          aspectRatio: state.project.format,
          maxRounds: 2,
          rejectCurrentUrl: true,
          verifyWithVision: true,
          preferMovingVideo,
        });
        totalRejectedCandidates += rescue.rejected || 0;
      }
      failedScenes = scenes.filter(s => !s.mediaUrl || (typeof s.directorScore === 'number' && s.directorScore < 7));
    }

    const scoredScenes = scenes.filter(s => typeof s.directorScore === 'number');
    const avgDirScore = scoredScenes.length > 0
      ? Number((scoredScenes.reduce((acc, s) => acc + s.directorScore, 0) / scoredScenes.length).toFixed(1))
      : null;

    if (wantVisionGate && scoredScenes.length > 0) {
      if (failedScenes.length === 0) {
        setRobotStage('st-visual', 'done', `🛡️ 100% Lolos (${avgDirScore}/10 • tolak ${totalRejectedCandidates})`);
        toast(`🛡️ Seleksi Ketat Selesai: ${total}/${total} scene LOLOS Juri Vision (rata-rata ${avgDirScore}/10 • ${totalRejectedCandidates} kandidat meleset ditolak otomatis)!`);
      } else {
        setRobotStage('st-visual', '', `⚠️ ${total - failedScenes.length}/${total} Lolos (${failedScenes.length} Ditolak)`);
      }
    } else {
      const inetCount = scenes.filter(s => s.isInternetMedia).length;
      const vidCount = scenes.filter(s => s.mediaType === 'video').length;
      setRobotStage('st-visual', 'done', `${inetCount}/${total} Visual Siap`);
      toast(`🌐 ${inetCount}/${total} scene segar diambil langsung dari Internet (${vidCount} video HD bergerak)!`);
    }

    // Auto-pick best passed image scene for High-CTR Thumbnail background (never leave stale/blank thumbnail!)
    const bestThumbScene = scenes
      .filter(s => s.mediaUrl && s.mediaType === 'image' && s.selectionPassed !== false)
      .sort((a, b) => (b.directorScore || 0) - (a.directorScore || 0))[0]
      || scenes.find(s => s.mediaUrl && s.mediaType === 'image');
    if (bestThumbScene?.mediaUrl) {
      state.project.thumbnail.bgImageUrl = bestThumbScene.mediaUrl;
    }

    // STAGE 4: YPP Monetization Shield Auto-Sanitize + Chapters + Thumbnail
    sanitizeProjectForMonetization(state.project);
    rebuildChaptersInDescription();
    renderAllViews();
    await refreshThumbnail();
    await videoEngine.loadProject(state.project, state.videoMode);

    // STRICT PRE-RENDER GATE: JANGAN PERNAH auto-render / auto-upload jika masih ada scene yang DITOLAK Juri (<7/10)!
    if (autoRenderAndUpload && wantVisionGate && failedScenes.length > 0) {
      setRobotStage('st-render', '', `⏸️ Ditahan (${failedScenes.length} Scene <7/10)`);
      setRobotStage('st-upload', '', 'Menunggu Koreksi Scene');
      hideBanner();
      switchTab('studio');
      toast(`🛡️ GERBANG KUALITAS AKTIF: ${failedScenes.length} scene masih ditolak Juri Vision (<7/10) — Render & Auto-Upload ditahan otomatis agar video tidak meleset! Klik "🧠 Seleksi Ketat" atau upload media pada scene bertanda merah di Tab 2.`);
      return;
    }

    if (!autoRenderAndUpload) {
      setRobotStage('st-render', 'done', 'Siap Review');
      setRobotStage('st-upload', '', 'Menunggu Klik');
      hideBanner();
      switchTab('studio');
      toast(failedScenes.length > 0
        ? `⚠️ Proyek siap direview, tapi ${failedScenes.length} scene ditolak Juri (<7/10). Perbaiki scene merah dulu sebelum Render!`
        : '🤖 Robot selesai menyiapkan proyek (semua scene lolos seleksi ketat)! Silakan review lalu klik Render.');
      return;
    }

    // FULL HANDS-FREE RENDER + AUTO-UPLOAD!
    const outMode = $('outputModeSelect').value;
    const modesToRun = outMode === 'both' ? ['full', 'shorts'] : (outMode === 'shorts' ? ['shorts'] : ['full']);
    switchTab('studio');

    let uploadOkCount = 0;
    let uploadFailCount = 0;
    let lastUploadErr = '';
    for (let mIdx = 0; mIdx < modesToRun.length; mIdx++) {
      const m = modesToRun[mIdx];
      setRobotStage('st-render', 'running', `Render ${m === 'shorts' ? 'Shorts 9:16' : 'Long 16:9'}...`);
      showBanner(`🤖 4/5 • Merender ${m === 'shorts' ? 'Shorts 9:16' : 'YouTube 16:9'}...`, 'Natural Cinema LUT + Broadcast Mastering + YPP Shield', 75 + mIdx * 10);
      const entry = await executeRender(m, false);

      if (entry && state.youtube.connected) {
        setRobotStage('st-upload', 'running', `Upload ${m === 'shorts' ? 'Shorts' : 'Long'}...`);
        showBanner(`🤖 5/5 • Auto-Upload ke YouTube (Waktu Emas)...`, `${entry.dateStr} • ${entry.timeWib}`, 92);
        const upRes = await uploadQueueItemToYouTube(entry.id);
        if (upRes?.ok) {
          uploadOkCount++;
        } else {
          uploadFailCount++;
          lastUploadErr = upRes?.error || 'Upload gagal';
        }
      }
    }

    setRobotStage('st-render', 'done', 'Render 100%');
    hideBanner();
    if (!state.youtube.connected) {
      setRobotStage('st-upload', '', 'Siap di Antrean');
      toast('✅ ROBOT SELESAI RENDER! Hubungkan YouTube di Tab 3 untuk Auto-Upload otomatis.');
    } else if (uploadOkCount > 0 && uploadFailCount === 0) {
      setRobotStage('st-upload', 'done', 'Terjadwal di YouTube ✅');
      toast('🎉 ROBOT SELESAI 100%! Video + Thumbnail sudah terupload & terjadwal otomatis di Waktu Emas YouTube!');
    } else if (uploadOkCount > 0 && uploadFailCount > 0) {
      setRobotStage('st-upload', '', `${uploadOkCount} Sukses, ${uploadFailCount} Gagal`);
      toast(`⚠️ ${uploadOkCount} video terupload, ${uploadFailCount} gagal (${lastUploadErr}). Cek Tab 3!`);
    } else {
      setRobotStage('st-upload', '', '❌ Upload Gagal (Cek Tab 3)');
      toast(`❌ Video selesai dirender, tetapi Auto-Upload GAGAL: ${lastUploadErr}`);
    }
  } catch (err) {
    hideBanner();
    toast(`Robot error: ${err.message}`);
  }
}

// --- v6.5 PRO: SAFE RE-UPLOAD & AUTO-REMIX PIPELINE (100% Transformative & Aman YPP) ---
async function runSafeRemixPipeline() {
  if (!state.remixSourceUrl || !state.remixSourceFile) {
    toast('🎬 Pilih dulu file video sumber (.MP4 / .WebM) pada tombol "🎬 Pilih Video Sumber"!');
    $('inputRemixSourceVideo')?.click();
    return;
  }

  const btn = $('btnRunSafeRemix');
  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ Memproses Safe Remix...';
  }

  try {
    syncProjectInputs();
    resetRobotStages();

    const activeMarketObj = TARGET_MARKETS.find(m => m.code === state.project.marketCode) || TARGET_MARKETS[0];
    const activeLang = activeMarketObj.lang || 'en';
    const remixOut = $('remixFormatSelect')?.value || 'shorts';
    const remixFormat = remixOut === 'long' ? '16:9' : '9:16';
    const segCount = Math.max(4, Math.min(8, Number($('remixSegmentCountSelect')?.value) || 6));
    const remixStyleId = $('remixStyleSelect')?.value || 'educational-commentary';
    const customAngle = ($('remixAngleInput')?.value || '').trim();
    const autoRenderUpload = !!$('chkRemixAutoRender')?.checked;

    // 1. Ekstrak segmen & keyframe dari video sumber (audio asli otomatis MUTE 100%)
    setRobotStage('st-visual', 'running', `Memotong ${segCount} segmen...`);
    showBanner(
      `♻️ 1/4 • Memotong ${segCount} Segmen Video & Membaca Frame Visual...`,
      `${state.remixSourceFile.name} (Audio asli dimatikan 100%)`,
      15
    );
    const extracted = await extractRemixSegmentsFromVideo(state.remixSourceUrl, segCount, 440);
    setRobotStage('st-visual', 'done', `${extracted.segments.length} Klip (${extracted.sourceDuration}s)`);

    // 2. AI Vision membaca seluruh potongan adegan & menulis narasi 100% original + SEO baru
    setRobotStage('st-script', 'running', 'AI Vision Menulis Narasi Baru...');
    showBanner(
      '♻️ 2/4 • AI Vision Melihat Isi Video & Menulis Narasi Transformatif Baru...',
      '100% kalimat baru, bebas klise AI, aman AdSense & YPP',
      38
    );
    const bp = await generateSafeRemixBlueprintFromVideo(extracted, {
      sourceVideoUrl: state.remixSourceUrl,
      sourceFilename: state.remixSourceFile.name,
      remixStyleId,
      marketCode: state.project.marketCode,
      format: remixFormat,
      customAngle,
      madeForKids: !!state.project.madeForKids,
    }, state.settings);

    state.project.topic = bp.topic;
    state.project.name = bp.topic.slice(0, 44);
    state.project.language = activeLang;
    state.project.format = remixFormat;
    state.project.source = bp.source;
    state.project.algorithmAudit = bp.algorithmAudit;
    state.project.scenes = bp.scenes;
    state.project.seo = { ...state.project.seo, ...bp.seo };
    state.project.colorGrade = state.project.colorGrade === 'none' ? 'teal-orange' : (state.project.colorGrade || 'teal-orange');
    state.project.thumbnail = {
      ...state.project.thumbnail,
      headline: bp.seo?.thumbnailHeadline || bp.topic.split(' ').slice(0, 4).join(' ').toUpperCase(),
      subtext: bp.seo?.thumbnailSubtext || (activeLang === 'id' ? 'BEDAH DETAIL BARU' : 'FULL BREAKDOWN'),
      badge: bp.seo?.thumbnailBadge || (activeLang === 'id' ? 'ANALISIS BARU' : 'NEW ANGLE'),
      bgImageUrl: bp.heroThumbDataUrl || '',
    };
    setRobotStage('st-script', 'done', `${bp.scenes.length} Narasi Baru • Skor ${bp.algorithmAudit?.overall || 90}/100`);

    // 3. Rekam Voiceover Baru (Audio Asli 100% MUTE!)
    const scenes = state.project.scenes;
    setRobotStage('st-voice', 'running', `0/${scenes.length}`);
    for (let i = 0; i < scenes.length; i++) {
      showBanner(
        `♻️ 3/4 • Merekam Suara Narator Baru (${i + 1}/${scenes.length})...`,
        `Audio asli dimatikan → diganti suara ${activeLang.toUpperCase()} original`,
        48 + Math.round(((i + 1) / scenes.length) * 32)
      );
      try {
        const vRes = await synthesizeVoiceover(scenes[i].narration, state.settings, activeLang);
        scenes[i].audioUrl = vRes.url;
        scenes[i].audioDuration = vRes.duration;
        scenes[i].duration = vRes.duration;
        scenes[i].audioProvider = vRes.provider;
      } catch (e) {
        console.warn('Remix voice err:', e);
      }
      setRobotStage('st-voice', i + 1 === scenes.length ? 'done' : 'running', `${i + 1}/${scenes.length} Suara Baru`);
    }

    // 4. Finalisasi YPP Shield, Chapters, Thumbnail & Studio Preview
    sanitizeProjectForMonetization(state.project);
    rebuildChaptersInDescription();
    state.videoMode = remixOut === 'long' ? 'full' : 'shorts';
    $('btnModeLong')?.classList.toggle('active', state.videoMode === 'full');
    $('btnModeShorts')?.classList.toggle('active', state.videoMode === 'shorts');
    renderAllViews();
    await refreshThumbnail();
    await videoEngine.loadProject(state.project, state.videoMode);

    if (!autoRenderUpload) {
      setRobotStage('st-render', 'done', 'Siap Review & Render');
      setRobotStage('st-upload', '', 'Menunggu Klik');
      hideBanner();
      switchTab('studio');
      toast(`♻️ Safe Remix Selesai! ${scenes.length} potongan video bergerak + narasi & suara baru + subtitle + thumbnail siap direview & dirender!`);
      return;
    }

    // Auto Render + Auto-Upload Waktu Emas
    const modesToRun = remixOut === 'both' ? ['full', 'shorts'] : (remixOut === 'long' ? ['full'] : ['shorts']);
    switchTab('studio');
    let okCount = 0;
    let failCount = 0;
    let lastErr = '';
    for (let mIdx = 0; mIdx < modesToRun.length; mIdx++) {
      const m = modesToRun[mIdx];
      setRobotStage('st-render', 'running', `Render Remix ${m === 'shorts' ? 'Shorts 9:16' : 'Long 16:9'}...`);
      showBanner(`♻️ 4/4 • Merender Safe Remix ${m === 'shorts' ? 'Shorts 9:16' : 'Long 16:9'}...`, 'Render ulang penuh + Audio baru + Subtitle + LUT + YPP Shield', 82 + mIdx * 7);
      const entry = await executeRender(m, false);
      if (entry && state.youtube.connected) {
        setRobotStage('st-upload', 'running', `Upload Remix ${m === 'shorts' ? 'Shorts' : 'Long'}...`);
        showBanner('🚀 Auto-Upload Safe Remix ke YouTube (Waktu Emas)...', `${entry.dateStr} • ${entry.timeWib}`, 94);
        const upRes = await uploadQueueItemToYouTube(entry.id);
        if (upRes?.ok) okCount++;
        else { failCount++; lastErr = upRes?.error || 'Upload gagal'; }
      }
    }
    setRobotStage('st-render', 'done', 'Remix Render 100%');
    hideBanner();
    if (!state.youtube.connected) {
      setRobotStage('st-upload', '', 'Siap di Antrean');
      toast('✅ Safe Remix selesai dirender! Hubungkan YouTube di Tab 3 untuk Auto-Upload.');
    } else if (okCount > 0 && failCount === 0) {
      setRobotStage('st-upload', 'done', 'Terjadwal di YouTube ✅');
      toast('🎉 SAFE REMIX SUKSES 100%! Video hasil transformasi penuh sudah terjadwal di Waktu Emas YouTube!');
    } else {
      setRobotStage('st-upload', '', '❌ Upload Gagal (Cek Tab 3)');
      toast(`⚠️ Render Safe Remix sukses, namun upload gagal: ${lastErr}`);
    }
  } catch (err) {
    hideBanner();
    toast(`Safe Remix gagal: ${err.message}`);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '♻️ PROSES SAFE REMIX';
    }
  }
}

// --- Render & Auto-Bundle Upload-Ready Package ---
async function executeRender(mode, autoUploadIfStandalone = true) {
  const rejectedCount = (state.project.scenes || []).filter(s => !s.mediaUrl || (typeof s.directorScore === 'number' && s.directorScore < 7)).length;
  if (rejectedCount > 0 && autoUploadIfStandalone) {
    toast(`⚠️ Perhatian: ${rejectedCount} scene masih berstatus Ditolak Juri (<7/10). Disarankan klik "🛡️ Seleksi Ketat" dulu agar hasil video maksimal!`);
  }
  $('renderProgressCard').classList.remove('hidden');
  $('renderOutputBox').classList.add('hidden');
  $('btnRenderLong').disabled = true;
  $('btnRenderShorts').disabled = true;

  try {
    const label = mode === 'shorts' ? 'Shorts 9:16' : 'YouTube 16:9';
    const result = await videoEngine.renderVideoExport(mode, (pct, curr, tot) => {
      $('renderStatusLabel').textContent = `Merender ${label} (${curr.toFixed(1)}s / ${tot.toFixed(1)}s)...`;
      $('renderPctLabel').textContent = `${pct}%`;
      $('renderProgressBar').style.width = `${pct}%`;
    });

    const slug = sanitizeSlug(state.project.name);
    const filename = `${slug}_${mode === 'shorts' ? 'shorts_9x16' : 'long_16x9'}.${result.ext}`;
    const thumbFilename = `${slug}_thumbnail.jpg`;
    const srtFilename = `${slug}.srt`;

    const videoUrl = URL.createObjectURL(result.blob);
    $('renderedVideoPreview').src = videoUrl;
    $('btnDownloadRenderedVideo').href = videoUrl;
    $('btnDownloadRenderedVideo').download = filename;

    await saveBlobToDisk(slug, filename, result.blob);
    const cues = buildTimedSubtitles(videoEngine.activeScenes, state.project.subtitle.wordsPerChunk);
    await saveBlobToDisk(slug, srtFilename, exportSRT(cues));
    await saveBlobToDisk(slug, `${slug}.vtt`, exportVTT(cues));

    await refreshThumbnail();
    let renderedThumbBlob = null;
    await new Promise(resolve => {
      $('thumbnailCanvas').toBlob(async blob => {
        renderedThumbBlob = blob || null;
        if (blob) await saveBlobToDisk(slug, thumbFilename, blob);
        resolve();
      }, 'image/jpeg', 0.90);
    });

    const { entry } = addUploadReadyBundleToQueue(state.project, {
      mode,
      folder: slug,
      videoFilename: filename,
      thumbnailFilename: thumbFilename,
      srtFilename,
      madeForKids: !!state.project.madeForKids,
      stage: 'ready_to_upload',
    });
    // Persist binary Blobs into BOTH RAM & IndexedDB so Mobile OAuth Redirect / Reload NEVER loses rendered videos!
    const mediaPack = {
      videoBlob: result.blob,
      thumbBlob: renderedThumbBlob,
      mimeType: result.mimeType || 'video/webm',
    };
    state.cloudBlobs.set(entry.id, mediaPack);
    await saveQueueMediaToIdb(entry.id, mediaPack);

    // Free decoded image/poster caches right after render to keep phone RAM light
    videoEngine.imageCache.clear();
    videoEngine.videoPosterCache.clear();

    state.lastRenderedBundle = entry;
    $('renderGoldenTimeInfo').innerHTML = `⏰ <strong>Waktu Emas (${entry.market}):</strong> ${entry.dateStr} • ${entry.timeWib} • <strong>${videoEngine.totalDuration.toFixed(1)}s</strong>`;
    $('btnOpenExportsFromRender').dataset.folder = slug;
    $('renderOutputBox').classList.remove('hidden');

    renderScheduleQueue();
    renderVideoSummary();
    loadExportsLibrary();

    if (autoUploadIfStandalone && $('chkFullAutoRenderUpload')?.checked && state.youtube.connected) {
      await uploadQueueItemToYouTube(entry.id);
    }
    return entry;
  } catch (err) {
    toast(`Render gagal: ${err.message}`);
    return null;
  } finally {
    $('renderProgressCard').classList.add('hidden');
    $('btnRenderLong').disabled = false;
    $('btnRenderShorts').disabled = false;
  }
}

const activeUploadProgress = new Map();

function updateLiveUploadUI(itemId, info) {
  if (!info) {
    activeUploadProgress.delete(itemId);
  } else {
    activeUploadProgress.set(itemId, info);
  }
  const bar = document.getElementById(`upBar_${itemId}`);
  const txt = document.getElementById(`upTxt_${itemId}`);
  if (bar && info) bar.style.width = `${Math.max(2, Math.min(100, info.pct || 0))}%`;
  if (txt && info) txt.textContent = info.label || '';
  if (info?.robotStageLabel) {
    setRobotStage('st-upload', 'running', info.robotStageLabel);
  }
}

function uploadBlobWithXhrProgress(uploadUrl, blob, mimeType, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const startTime = Date.now();
    let lastProgressAt = Date.now();
    let lastLoaded = 0;

    // Watchdog: jika 50 detik berturut-turut tidak ada 1 byte pun terkirim, hentikan agar tidak hang selamanya
    const stallTimer = setInterval(() => {
      if (Date.now() - lastProgressAt > 50000) {
        clearInterval(stallTimer);
        try { xhr.abort(); } catch {}
        reject(new Error('Koneksi upload HP macet >50 detik. Pastikan sinyal stabil & layar HP tidak terkunci, lalu klik Upload lagi.'));
      }
    }, 5000);

    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', mimeType || 'video/webm');

    xhr.upload.onprogress = evt => {
      const total = evt.lengthComputable && evt.total > 0 ? evt.total : blob.size;
      const loaded = evt.loaded || 0;
      if (loaded > lastLoaded) {
        lastLoaded = loaded;
        lastProgressAt = Date.now();
      }
      const elapsedSec = Math.max(0.25, (Date.now() - startTime) / 1000);
      const speedBps = loaded / elapsedSec;
      const pct = Math.min(99, Math.round((loaded / Math.max(1, total)) * 100));
      const remainSec = speedBps > 1000 ? Math.max(1, Math.round((total - loaded) / speedBps)) : 0;
      if (onProgress) {
        onProgress({ pct, loaded, total, speedBps, remainSec });
      }
    };

    xhr.onload = () => {
      clearInterval(stallTimer);
      let json = {};
      try { json = JSON.parse(xhr.responseText || '{}'); } catch {}
      if (xhr.status >= 200 && xhr.status < 300 && json.id) {
        resolve(json);
      } else {
        reject(new Error(json?.error?.message || `Upload YouTube gagal (HTTP ${xhr.status})`));
      }
    };

    xhr.onerror = () => {
      clearInterval(stallTimer);
      reject(new Error('Koneksi terputus saat mengupload video ke YouTube. Cek jaringan HP lalu coba lagi.'));
    };

    xhr.onabort = () => {
      clearInterval(stallTimer);
    };

    xhr.send(blob);
  });
}

const inFlightUploadIds = new Set();
let lastRemoteSlotSyncAt = 0;

async function syncRemoteYouTubeScheduledSlots(force = false) {
  if (!state.youtube.connected) return;
  if (!force && Date.now() - lastRemoteSlotSyncAt < 300000) return;
  lastRemoteSlotSyncAt = Date.now();
  try {
    if (state.runtimeMode === 'local') {
      const res = await fetchWithTimeout('/api/youtube/scheduled-slots', { cache: 'no-store' }, 6000);
      if (res.ok) {
        const d = await res.json();
        if (Array.isArray(d.slots)) setRemoteOccupiedSlots(d.slots);
      }
    } else {
      const tok = loadCloudYtToken();
      if (!tok?.accessToken) return;
      const chRes = await fetchWithTimeout(
        'https://www.googleapis.com/youtube/v3/channels?part=contentDetails&mine=true',
        { headers: { Authorization: `Bearer ${tok.accessToken}` } },
        6000
      );
      if (!chRes.ok) return;
      const chData = await chRes.json();
      const uploadsId = chData?.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
      if (!uploadsId) return;
      const plRes = await fetchWithTimeout(
        `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${encodeURIComponent(uploadsId)}&maxResults=12`,
        { headers: { Authorization: `Bearer ${tok.accessToken}` } },
        6000
      );
      if (!plRes.ok) return;
      const plData = await plRes.json();
      const ids = (plData?.items || []).map(x => x?.contentDetails?.videoId).filter(Boolean);
      if (ids.length === 0) return;
      const vRes = await fetchWithTimeout(
        `https://www.googleapis.com/youtube/v3/videos?part=status&id=${encodeURIComponent(ids.join(','))}`,
        { headers: { Authorization: `Bearer ${tok.accessToken}` } },
        6000
      );
      if (!vRes.ok) return;
      const vData = await vRes.json();
      const futureSlots = (vData?.items || [])
        .map(v => v?.status?.publishAt)
        .filter(iso => iso && new Date(iso).getTime() > Date.now());
      setRemoteOccupiedSlots(futureSlots);
    }
  } catch {}
}

function formatYouTubeUploadError(rawMessage, httpStatus = 0) {
  let msg = String(rawMessage || '').trim();
  let parsedCode = httpStatus;
  let reason = '';
  try {
    const j = JSON.parse(msg);
    if (j?.error) {
      parsedCode = j.error.code || parsedCode;
      reason = j.error.errors?.[0]?.reason || j.error.status || '';
      msg = j.error.message || msg;
    }
  } catch {}
  const low = `${msg} ${reason}`.toLowerCase();
  if (parsedCode === 429 || /quota|uploadlimitexceeded|videouploads|resource_exhausted|too many requests/.test(low)) {
    return {
      fatalForDaemon: true,
      code: 429,
      message: 'Kuota upload harian YouTube API habis (reset jam 15:00 WIB besok). Auto-Upload Worker dijeda otomatis agar tidak membakar kuota.',
    };
  }
  if (parsedCode === 401 || /unauthenticated|invalid credentials|expired|kedaluwarsa|habis/.test(low)) {
    return {
      fatalForDaemon: true,
      code: 401,
      message: 'Sesi login YouTube HP habis (60 menit). Klik "🔄 Perbarui Login YouTube" di Tab 3 lalu klik Upload ulang.',
    };
  }
  if (parsedCode === 403 || /forbidden|insufficient|signuprequired|youtubeSignupRequired/.test(low)) {
    return {
      fatalForDaemon: true,
      code: 403,
      message: `Izin YouTube ditolak (403): pastikan akun Google punya Channel YouTube aktif & domain ${window.location.origin}/ sudah didaftarkan di Google Cloud Console.`,
    };
  }
  if (parsedCode === 400 && /publishat|schedule|invalid/.test(low)) {
    return {
      fatalForDaemon: false,
      code: 400,
      message: `Jadwal/Metadata ditolak YouTube (400): ${msg.slice(0, 140)}`,
    };
  }
  return {
    fatalForDaemon: false,
    code: parsedCode || 500,
    message: msg.slice(0, 200) || `Upload YouTube gagal (HTTP ${parsedCode || '?'})`,
  };
}

function pauseAutoUploadDaemon(reasonToast = '') {
  if (state.autoUploadDaemonTimer) {
    clearInterval(state.autoUploadDaemonTimer);
    state.autoUploadDaemonTimer = null;
  }
  if ($('chkAutoUploadDaemon')) $('chkAutoUploadDaemon').checked = false;
  if (reasonToast) toast(reasonToast);
}

async function uploadQueueItemToYouTube(itemId) {
  if (inFlightUploadIds.has(itemId)) return { ok: false, error: 'Upload video ini sedang berlangsung.' };
  const items = loadScheduleQueue();
  const item = items.find(x => x.id === itemId);
  if (!item || !item.folder || !item.videoFilename) return { ok: false, error: 'Data antrean video tidak valid.' };
  if (!state.youtube.connected) {
    sessionStorage.setItem(PENDING_UPLOAD_KEY, itemId);
    toast('Hubungkan Channel YouTube dulu di Tab 3 — setelah login, upload otomatis lanjut!');
    switchTab('upload');
    return { ok: false, error: 'Channel YouTube belum terhubung.' };
  }

  inFlightUploadIds.add(itemId);
  item.stage = 'uploading';
  item.lastError = '';
  saveScheduleQueue(items);
  renderScheduleQueue();

  try {
    // Sync real scheduled slots on YouTube so PC & HP never double-book the exact same Golden Time!
    await syncRemoteYouTubeScheduledSlots();

    let publishIso = item.publishAtIso;
    // v6.2: Always lock the EARLIEST free Golden Time of the target market at the moment of upload
    // (DST-aware local clock, avoiding collisions with queue + uploadHistory + live YouTube channel slots!)
    const manualStillValid = item.manualSlot && publishIso && new Date(publishIso).getTime() >= Date.now() + 20 * 60 * 1000;
    if (!manualStillValid) {
      const fresh = computeNextGoldenPrimeSlot(item.market || 'ID', items, 1, item.id);
      publishIso = fresh.publishAtIso;
      item.publishAtIso = publishIso;
      item.dateStr = fresh.dateStr;
      item.timeWib = fresh.timeWib;
    }

    let uploadData = null;

    if (state.runtimeMode !== 'local') {
      // DIRECT CLOUD / HP RESUMABLE UPLOAD STRAIGHT TO YOUTUBE DATA API v3!
      const tok = loadCloudYtToken();
      if (!tok?.accessToken) {
        sessionStorage.setItem(PENDING_UPLOAD_KEY, itemId);
        await refreshYouTubeStatus();
        const err401 = new Error('Sesi login YouTube HP habis (60 menit). Klik "Hubungkan YouTube dari HP" di Tab 3 — setelah login, upload otomatis lanjut!');
        err401.httpStatus = 401;
        throw err401;
      }
      let mediaPack = state.cloudBlobs.get(item.id);
      if (!mediaPack?.videoBlob) {
        mediaPack = await loadQueueMediaFromIdb(item.id);
        if (mediaPack?.videoBlob) state.cloudBlobs.set(item.id, mediaPack);
      }
      if (!mediaPack?.videoBlob) {
        throw new Error('File video tidak ditemukan di memori/IndexedDB HP. Silakan klik Render ulang lalu langsung Upload.');
      }

      const uploadLang = item.language || (item.market === 'ID' ? 'id' : 'en');
      const isItemKids = !!item.madeForKids;
      const snippet = {
        title: String(item.title || 'APEX Viral Video').slice(0, 100),
        description: String(item.description || ''),
        tags: Array.isArray(item.tags) ? item.tags.slice(0, 30) : [],
        categoryId: '22',
        defaultLanguage: uploadLang,
        defaultAudioLanguage: uploadLang,
      };
      const statusObj = {
        privacyStatus: 'private',
        publishAt: publishIso,
        selfDeclaredMadeForKids: isItemKids,
      };

      // Step 1 (v6.2 ZERO DOUBLE-QUOTA FIX):
      // Initiate Resumable Session via /api/youtube/cloud-upload FIRST (EXACTLY 1 video_insert API call!).
      // Server-side Cloudflare Pages Function always reads Google's `Location` header cleanly without browser CORS exposure loss!
      let uploadUrl = '';
      let bridgeUnavailable = false;
      try {
        const fnRes = await fetchWithTimeout('/api/youtube/cloud-upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'init_upload',
            accessToken: tok.accessToken,
            title: snippet.title,
            description: snippet.description,
            tags: snippet.tags,
            language: uploadLang,
            madeForKids: isItemKids,
            publishAtIso: publishIso,
            categoryId: '22',
            mimeType: mediaPack.mimeType || 'video/webm',
            fileSize: mediaPack.videoBlob.size,
          }),
        }, 18000);
        if (fnRes.status === 404 || fnRes.status === 405) {
          bridgeUnavailable = true;
        } else {
          const fnData = await fnRes.json().catch(() => ({}));
          if (!fnRes.ok || !fnData.uploadUrl) {
            if (fnRes.status === 401) {
              clearCloudYtToken();
              await refreshYouTubeStatus();
            }
            const err = new Error(fnData.error || `Gagal memulai upload YouTube (${fnRes.status})`);
            err.httpStatus = fnRes.status;
            throw err;
          }
          uploadUrl = fnData.uploadUrl;
        }
      } catch (e) {
        if (e.httpStatus || /429|401|403|400|kuota|quota/i.test(String(e.message || ''))) throw e;
        bridgeUnavailable = true;
      }

      // Only try direct browser init if /api/youtube/cloud-upload endpoint itself is unreachable (offline/static preview)
      if (!uploadUrl && bridgeUnavailable) {
        const directInit = await fetch(
          'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${tok.accessToken}`,
              'Content-Type': 'application/json; charset=UTF-8',
              'X-Upload-Content-Type': mediaPack.mimeType || 'video/webm',
              'X-Upload-Content-Length': String(mediaPack.videoBlob.size),
            },
            body: JSON.stringify({ snippet, status: statusObj }),
          }
        );
        if (!directInit.ok) {
          if (directInit.status === 401) {
            clearCloudYtToken();
            await refreshYouTubeStatus();
          }
          const err = new Error(await directInit.text());
          err.httpStatus = directInit.status;
          throw err;
        }
        uploadUrl = directInit.headers.get('location') || directInit.headers.get('Location') || '';
        if (!uploadUrl) {
          throw new Error('Browser tidak bisa membaca header Location YouTube. Pastikan API Cloudflare Pages /api/youtube/cloud-upload aktif.');
        }
      }

      // Step 2: Upload binary video via XHR with Live Progress Bar + Mobile WakeLock!
      const totalMb = (mediaPack.videoBlob.size / 1048576).toFixed(1);
      updateLiveUploadUI(item.id, {
        pct: 3,
        label: `🚀 Mulai upload ${totalMb} MB ke YouTube... (jangan kunci layar HP)`,
        robotStageLabel: `Upload 0% (${totalMb} MB)`,
      });
      toast(`🚀 Mengupload ${totalMb} MB langsung ke YouTube (tahan layar HP tetap menyala)...`);

      let uploadWakeLock = null;
      try {
        if ('wakeLock' in navigator) uploadWakeLock = await navigator.wakeLock.request('screen');
      } catch {}

      let putJson = null;
      try {
        putJson = await uploadBlobWithXhrProgress(
          uploadUrl,
          mediaPack.videoBlob,
          mediaPack.mimeType || 'video/webm',
          ({ pct, loaded, total, speedBps, remainSec }) => {
            const sentMb = (loaded / 1048576).toFixed(1);
            const totMb = (total / 1048576).toFixed(1);
            const speedStr = speedBps >= 1048576
              ? `${(speedBps / 1048576).toFixed(2)} MB/s`
              : `${Math.round(speedBps / 1024)} KB/s`;
            const etaStr = remainSec > 0 ? ` • sisa ~${remainSec} dtk` : '';
            updateLiveUploadUI(item.id, {
              pct,
              label: `🚀 ${pct}% (${sentMb}/${totMb} MB) • ${speedStr}${etaStr}`,
              robotStageLabel: `Upload ${pct}% (${speedStr})`,
            });
          }
        );
      } finally {
        try { if (uploadWakeLock) await uploadWakeLock.release(); } catch {}
      }

      // Step 3: Upload Thumbnail JPEG (graceful, never fails video upload)
      updateLiveUploadUI(item.id, {
        pct: 99,
        label: '🖼️ Memasang Thumbnail...',
        robotStageLabel: 'Pasang Thumbnail...',
      });
      if (mediaPack.thumbBlob) {
        const thumbMime = mediaPack.thumbBlob.type || 'image/jpeg';
        await fetchWithTimeout(
          `https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(putJson.id)}&uploadType=media`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${tok.accessToken}`,
              'Content-Type': thumbMime,
            },
            body: mediaPack.thumbBlob,
          },
          12000
        ).catch(() => {});
      }
      updateLiveUploadUI(item.id, null);

      state.cloudBlobs.delete(item.id);
      await deleteQueueMediaFromIdb(item.id);

      uploadData = {
        ok: true,
        videoId: putJson.id,
        studioUrl: `https://studio.youtube.com/video/${putJson.id}/edit`,
        ytConfirmedPublishAt: putJson?.status?.publishAt || null,
        ytPrivacyStatus: putJson?.status?.privacyStatus || null,
      };
    } else {
      const res = await fetch('/api/youtube/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folder: item.folder,
          videoFilename: item.videoFilename,
          thumbnailFilename: item.thumbnailFilename || '',
          title: item.title,
          description: item.description || '',
          tags: item.tags || [],
          pinnedComment: item.pinnedComment || '',
          language: item.language || (item.market === 'ID' ? 'id' : 'en'),
          madeForKids: !!item.madeForKids,
          publishAtIso: publishIso,
          categoryId: '22',
          cleanupAfterUpload: isAutoCleanupEnabled(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        const err = new Error(data.error || `Upload failed (${res.status})`);
        err.httpStatus = res.status;
        throw err;
      }
      uploadData = data;
    }

    const isMobileOrCloud = state.runtimeMode !== 'local' || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');
    const autoClean = isMobileOrCloud || isAutoCleanupEnabled();
    // Simpan jejak slot jadwal & link ke Riwayat ringan (agar Waktu Emas video berikutnya tidak bentrok!)
    addUploadHistoryRecord(item, uploadData, autoClean || !!uploadData.cleanedLocalFiles);

    // Selalu bersihkan blob dari RAM & IndexedDB setelah sukses upload
    state.cloudBlobs.delete(item.id);
    await deleteQueueMediaFromIdb(item.id);

    if (autoClean) {
      // Hapus item selesai dari antrean aktif agar daftar tetap 100% bersih (terutama di HP!)
      const remaining = items.filter(x => x.id !== item.id);
      saveScheduleQueue(remaining);

      if (state.lastRenderedBundle?.id === item.id) {
        const previewEl = $('renderedVideoPreview');
        if (previewEl?.src?.startsWith('blob:')) {
          try { URL.revokeObjectURL(previewEl.src); } catch {}
          previewEl.removeAttribute('src');
        }
        $('renderOutputBox')?.classList.add('hidden');
        state.lastRenderedBundle = null;
      }
      loadExportsLibrary();
    } else {
      item.stage = 'scheduled_on_youtube';
      item.youtubeVideoId = uploadData.videoId;
      item.youtubeStudioUrl = uploadData.studioUrl;
      item.ytConfirmedPublishAt = uploadData.ytConfirmedPublishAt || null;
      item.lastError = '';
      saveScheduleQueue(items);
    }

    renderScheduleQueue();
    renderUploadHistory();
    renderVideoSummary();
    if (uploadData.ytConfirmedPublishAt) {
      const freedMb = uploadData.freedBytes ? ` (${(uploadData.freedBytes / 1048576).toFixed(1)} MB dibersihkan)` : '';
      toast(autoClean
        ? `✅ Sukses Terjadwal di YouTube (${item.dateStr} ${item.timeWib}) & otomatis dibersihkan dari layar!${freedMb}`
        : `✅ YouTube MENGKONFIRMASI jadwal tayang: ${item.dateStr} ${item.timeWib}`);
    } else {
      toast(autoClean
        ? `✅ Video terupload & otomatis dibersihkan dari layar!`
        : `⚠️ Video terupload (${item.dateStr} ${item.timeWib}), cek jadwal di YouTube Studio.`);
    }
    return { ok: true, videoId: uploadData.videoId, ytConfirmedPublishAt: uploadData.ytConfirmedPublishAt || null };
  } catch (err) {
    updateLiveUploadUI(item.id, null);
    const parsedErr = formatYouTubeUploadError(err.message, err.httpStatus || 0);
    item.stage = 'upload_failed';
    item.lastError = parsedErr.message;
    saveScheduleQueue(items);
    renderScheduleQueue();
    if (parsedErr.fatalForDaemon) {
      pauseAutoUploadDaemon();
    }
    toast(`❌ Upload YouTube gagal: ${parsedErr.message}`);
    return { ok: false, error: parsedErr.message, code: parsedErr.code };
  } finally {
    inFlightUploadIds.delete(itemId);
  }
}

let batchUploadInFlight = false;
async function runBatchAutoUploadQueue(silentIfEmpty = false) {
  if (batchUploadInFlight) return;
  if (!state.youtube.connected) { if (!silentIfEmpty) toast('Hubungkan YouTube dulu di atas.'); return; }
  // Background worker ONLY picks 'ready_to_upload' (NEVER retries 'upload_failed' endlessly to protect daily YouTube quota!)
  const candidates = loadScheduleQueue().filter(i =>
    i.stage === 'ready_to_upload'
    && i.videoFilename
    && i.folder
  );
  const ready = [];
  for (const c of candidates) {
    if (state.runtimeMode === 'local') {
      ready.push(c);
    } else if (state.cloudBlobs.has(c.id)) {
      ready.push(c);
    } else {
      const idbPack = await loadQueueMediaFromIdb(c.id);
      if (idbPack?.videoBlob) {
        state.cloudBlobs.set(c.id, idbPack);
        ready.push(c);
      }
    }
  }
  if (ready.length === 0) { if (!silentIfEmpty) toast('Tidak ada video baru yang siap diupload.'); return; }
  batchUploadInFlight = true;
  try {
    for (const item of ready) {
      const res = await uploadQueueItemToYouTube(item.id);
      if (!res?.ok && (res?.code === 429 || res?.code === 401 || res?.code === 403)) break;
    }
  } finally {
    batchUploadInFlight = false;
  }
}

async function cleanupAllUploadedVideos() {
  const items = loadScheduleQueue();
  const uploadedItems = items.filter(i =>
    i.stage === 'scheduled_on_youtube' || i.stage === 'published' || !!i.youtubeVideoId
  );

  if (uploadedItems.length === 0) {
    toast('✨ Semua antrean sudah bersih — tidak ada video terupload yang tersisa.');
    return;
  }

  let freedBytes = 0;
  let deletedDiskCount = 0;

  // 1. Bersihkan file dari disk PC exports/ jika mode lokal aktif
  if (state.serverOnline && state.runtimeMode === 'local') {
    try {
      const res = await fetchWithTimeout('/api/exports/cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: uploadedItems.map(x => ({ folder: x.folder || '', videoFilename: x.videoFilename || '' })),
        }),
      }, 8000);
      if (res.ok) {
        const d = await res.json();
        deletedDiskCount = d.deletedFiles || 0;
        freedBytes = d.freedBytes || 0;
      }
    } catch {}
  }

  // 2. Arsipkan ke Riwayat + hapus blob dari RAM & IndexedDB + hapus dari antrean aktif
  for (const it of uploadedItems) {
    addUploadHistoryRecord(it, { videoId: it.youtubeVideoId, studioUrl: it.youtubeStudioUrl }, true);
    state.cloudBlobs.delete(it.id);
    await deleteQueueMediaFromIdb(it.id);
  }

  const remaining = items.filter(i => !(i.stage === 'scheduled_on_youtube' || i.stage === 'published' || !!i.youtubeVideoId));
  saveScheduleQueue(remaining);
  renderScheduleQueue();
  renderUploadHistory();
  loadExportsLibrary();

  const mb = freedBytes > 0 ? ` • ${(freedBytes / 1048576).toFixed(1)} MB ruang disk dibebaskan (${deletedDiskCount} file)` : '';
  toast(`🧹 ${uploadedItems.length} video yang sudah terupload berhasil dibersihkan!${mb}`);
}

function renderUploadHistory() {
  const wrap = $('uploadHistoryList');
  const countEl = $('uploadHistoryCountText');
  if (!wrap) return;
  const histCard = wrap.closest('.card');
  const isMobileOrCloud = state.runtimeMode !== 'local' || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');
  const list = loadUploadHistory();

  // v6.2 HP CLEAN VIEW: Di HP/Cloud, video yang sudah sukses terupload TIDAK ditampilkan lagi agar layar bersih!
  if (isMobileOrCloud) {
    if (histCard) histCard.classList.add('hidden');
    return;
  }
  if (histCard) histCard.classList.remove('hidden');

  if (countEl) countEl.textContent = `${list.length} video berhasil tayang/terjadwal (arsip ringan)`;
  if (list.length === 0) {
    wrap.innerHTML = '<div class="empty-state-sm">Belum ada riwayat upload. Video yang sukses diupload akan otomatis dipindah ke sini dan file mentahnya dibersihkan.</div>';
    return;
  }
  wrap.innerHTML = list.map(h => `
    <div class="history-row">
      <span class="badge badge-green">✅ TERUPLOAD</span>
      <div>
        <strong>${h.title}</strong>
        <div class="hint-text">${h.platform} • Market ${h.market} • ${h.dateStr} ${h.timeWib || ''} ${h.cleanedFiles ? '• 🧹 File dibersihkan' : ''}</div>
      </div>
      <div class="btn-row">
        ${h.studioUrl ? `<a class="btn btn-secondary btn-sm" href="${h.studioUrl}" target="_blank" style="text-decoration:none;">🎬 Studio</a>` : ''}
        ${h.watchUrl ? `<a class="btn btn-ghost btn-sm" href="${h.watchUrl}" target="_blank" style="text-decoration:none;">▶ Tonton</a>` : ''}
      </div>
    </div>
  `).join('');
}


// --- Render All Views ---
function renderAllViews() {
  $('projectTitleInput').value = state.project.name;
  $('sidebarProjectName').textContent = state.project.name;
  $('aiSourceBadge').textContent = state.project.source || 'Smart Local Engine';
  $('topicInput').value = state.project.topic;
  $('nicheSelect').value = state.project.nicheId;
  $('marketSelect').value = state.project.marketCode;
  if ($('personaSelect')) $('personaSelect').value = state.project.personaId || 'auto-best';
  if ($('chkMadeForKids')) $('chkMadeForKids').checked = !!state.project.madeForKids;
  $('sceneCountSelect').value = String(state.project.sceneCount);
  $('subtitleStyleSelect').value = state.project.subtitle.style;
  $('renderQualitySelect').value = state.project.renderQuality;
  $('colorGradeSelect').value = state.project.colorGrade;
  $('chkFilmGrain').checked = state.project.filmGrain !== false;
  $('chkEnableSfx').checked = state.project.enableSfx !== false;
  $('chkShowHeadlines').checked = state.project.showHeadlines === true;
  $('chkCinemaBars').checked = !!state.project.cinemaBars;
  $('channelHandleInput').value = state.project.channelHandle || '@ApexAIWealth';

  $('selectedTitleInput').value = state.project.seo?.selectedTitle || state.project.topic;
  $('seoDescriptionInput').value = state.project.seo?.description || '';
  if ($('pinnedCommentInput')) $('pinnedCommentInput').value = state.project.seo?.pinnedComment || '';
  if ($('abTitlesContainer')) {
    const abList = state.project.seo?.titles || [];
    $('abTitlesContainer').innerHTML = abList.map((t, idx) => `
      <button class="trend-chip btn-pick-ab" data-title="${String(t.text || '').replace(/"/g, '&quot;')}">
        <strong>#${idx + 1} (${t.ctrScore || 90}%)</strong> ${t.text}
      </button>
    `).join('');
    $('abTitlesContainer').querySelectorAll('.btn-pick-ab').forEach(btn => {
      btn.addEventListener('click', () => {
        state.project.seo.selectedTitle = btn.dataset.title;
        $('selectedTitleInput').value = btn.dataset.title;
        renderVideoSummary();
        updateAlgorithmTelemetryUI();
        toast('✅ Judul viral diterapkan!');
      });
    });
  }
  $('thumbHeadlineInput').value = state.project.thumbnail?.headline || '';
  $('thumbSubtextInput').value = state.project.thumbnail?.subtext || '';

  updateAlgorithmTelemetryUI();
  renderVideoSummary();
  renderCompactScenes();
  renderScheduleQueue();
  renderUploadHistory();
  refreshThumbnail();
}

function renderVideoSummary() {
  const fullDur = state.project.scenes.reduce((s, x) => s + getSceneSlotTiming(x).slotDuration, 0);
  const shortPool = state.project.scenes.filter(s => s.includeInShorts);
  const pool = shortPool.length > 0 ? shortPool : state.project.scenes;
  let shortDur = 0;
  let shortCount = 0;
  for (const sc of pool) {
    const d = getSceneSlotTiming(sc).slotDuration;
    if (shortCount === 0 || shortDur + d <= 58) { shortDur += d; shortCount++; }
  }
  const realCount = state.project.scenes.filter(s => !!s.mediaUrl).length;
  const vidCount = state.project.scenes.filter(s => s.mediaType === 'video').length;
  const inetCount = state.project.scenes.filter(s => s.isInternetMedia).length;
  const uniqueUrls = new Set(state.project.scenes.map(s => s.mediaUrl).filter(Boolean)).size;
  const varietyPct = realCount > 0 ? Math.round((uniqueUrls / realCount) * 100) : 100;
  const nextGolden = computeNextGoldenPrimeSlot(state.project.marketCode || 'US', loadScheduleQueue());

  $('renderSummaryBox').innerHTML = `
    <div>📺 <strong>Long 16:9:</strong> ${state.project.scenes.length} scene • <strong>${fullDur.toFixed(1)}s</strong> (${vidCount} Video HD, ${inetCount} Internet)</div>
    <div>🌐 <strong>Variasi Scene:</strong> <span class="variety-pill">${varietyPct}% Unik • ${inetCount}/${state.project.scenes.length} Segar dari Internet</span></div>
    <div>📱 <strong>Shorts 9:16:</strong> ${shortCount} scene • <strong>${shortDur.toFixed(1)}s</strong> <span class="badge badge-green">≤58s OK</span></div>
    <div>⏰ <strong>Waktu Emas (${state.project.marketCode}):</strong> ${nextGolden.displayLabel}</div>
  `;

  const audit = auditMonetizationCompliance(state.project);
  $('sidebarYppScore').textContent = `${audit.score}/100`;
  $('sidebarYppBar').style.width = `${audit.score}%`;
  const badge = $('monetizationShieldScore');
  badge.className = audit.readyForMonetization ? 'badge badge-green' : 'badge badge-gold';
  badge.textContent = audit.readyForMonetization ? `${audit.score}/100 • AMAN` : `${audit.score}/100 • SANITASI`;
  $('monetizationShieldChecks').innerHTML = audit.checks.slice(0, 4).map(c => `<div>${c.pass ? '✅' : '⚠️'} ${c.name}</div>`).join('');
}

function renderCompactScenes() {
  const container = $('scenesContainer');
  container.innerHTML = state.project.scenes.map((s, idx) => {
    let thumb = `<div class="scene-thumb-placeholder">⏳ Belum ada visual</div>`;
    const visionInfo = s.mediaUrl ? state.brollVisionIndex?.[s.mediaUrl] : null;
    if (s.mediaUrl && s.mediaType === 'video') {
      // CRITICAL PERF FIX: Never autoplay 6 background <video> decoders inside scene cards!
      // preload="metadata" + #t=<clipStartSec> shows the exact sliced segment frame with 0% CPU/GPU decode overhead!
      const previewSec = Number(s.clipStartSec || 0) > 0.1 ? Number(s.clipStartSec).toFixed(1) : '0.5';
      const previewSrc = s.mediaUrl.includes('#') ? s.mediaUrl : `${s.mediaUrl}#t=${previewSec}`;
      const tagLabel = s.mediaBadge || (visionInfo ? '🧠 VISION VIDEO' : (s.isInternetMedia ? '🎬 VIDEO HD' : '🎥 VIDEO'));
      thumb = `<video src="${previewSrc}" muted preload="metadata" playsinline></video><span class="media-type-tag">${tagLabel}</span>`;
    } else if (s.mediaUrl) {
      const imgTag = s.mediaBadge || '🎨 AI CINEMA';
      thumb = `<img src="${s.mediaUrl}" alt="Scene ${idx + 1}" /><span class="media-type-tag">${imgTag}</span>`;
    }
    const hasDirScore = typeof s.directorScore === 'number';
    const dirBadge = hasDirScore
      ? (s.directorScore >= 7
        ? `<span class="badge badge-green" title="${(s.directorReason || '').replace(/"/g, '&quot;')}">🛡️ Lolos ${s.directorScore}/10</span>`
        : `<span class="badge badge-gold" style="background:rgba(239,68,68,0.22);color:#fca5a5;border-color:rgba(239,68,68,0.65);" title="${(s.directorReason || '').replace(/"/g, '&quot;')}">🚫 Ditolak ${s.directorScore}/10</span>`)
      : '';
    const rejNote = s.rejectedCandidatesCount > 0 ? ` (tolak ${s.rejectedCandidatesCount} kandidat)` : '';
    const diagText = (s.directorReason || s.directorVisible || visionInfo?.sceneSummary || '') + rejNote;
    const visionHint = diagText
      ? `<div style="font-size:10.5px;color:${hasDirScore && s.directorScore < 7 ? '#fca5a5' : '#67e8f9'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${diagText.replace(/"/g, '&quot;')}">🧠 ${diagText}</div>`
      : '';
    return `
      <div class="compact-scene-card" style="${hasDirScore && s.directorScore < 7 ? 'border-color:rgba(239,68,68,0.65);box-shadow:0 0 0 1px rgba(239,68,68,0.3);' : ''}">
        <div class="scene-thumb-box">${thumb}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;font-size:12px;">
          <strong>Scene ${idx + 1}</strong>
          <div style="display:flex;gap:4px;align-items:center;">
            ${dirBadge}
            <span class="badge badge-cyan">${s.audioDuration ? s.audioDuration + 's' : s.duration + 's'}</span>
          </div>
        </div>
        <div style="font-size:11.5px;color:#cbd5e1;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${s.narration}</div>
        ${visionHint}
        <div class="btn-row" style="flex-wrap:wrap;">
          <button class="btn btn-gold btn-sm btn-director-fix-vis" data-idx="${idx}" title="Seleksi Ketat 5-6 kandidat baru via Juri AI Vision & tolak <7/10">🛡️ Seleksi Ketat</button>
          <button class="btn btn-ghost btn-sm btn-force-ai-vis" data-idx="${idx}" title="Buat langsung visual AI Cinema 100% sesuai kalimat scene ini">🎨 AI Pas</button>
          <button class="btn btn-secondary btn-sm btn-reroll-vis" data-idx="${idx}" title="Cari ulang kandidat baru (lolos seleksi Vision)">🔄</button>
          <label class="btn btn-ghost btn-sm" style="cursor:pointer;">
            📁
            <input type="file" accept="video/mp4,video/webm,image/*" class="hidden input-one-media" data-idx="${idx}" />
          </label>
        </div>
      </div>
    `;
  }).join('');

  const runOneSceneVisual = async (btn, forceAiOnly = false) => {
    const idx = Number(btn.dataset.idx);
    btn.disabled = true;
    btn.textContent = '⏳';
    const isLocalServer = state.serverOnline && state.runtimeMode === 'local';
    const wantVisionVerify = !!($('chkVisionVerifyInternet')?.checked && state.settings.aiApiKey?.trim() && state.settings.aiProvider === 'gemini');
    const wantStrictPrecision = $('chkStrictVisualPrecision') ? !!$('chkStrictVisualPrecision').checked : true;
    const sc = state.project.scenes[idx];
    if (sc && !sc.topicContext) sc.topicContext = state.project.topic;

    if (!forceAiOnly && wantVisionVerify) {
      const preferMovingVideo = $('chkPreferMovingVideo') ? !!$('chkPreferMovingVideo').checked : true;
      const sel = await selectStrictVerifiedVisualForScene(sc, state.project, state.settings, {
        aspectRatio: state.project.format,
        maxRounds: 3,
        rejectCurrentUrl: true,
        verifyWithVision: true,
        preferMovingVideo,
      });
      toast(sel.passed
        ? `🛡️ Scene ${idx + 1} LOLOS Seleksi Ketat (${sel.score ?? '?'}/10 • tolak ${sel.rejected || 0} kandidat)!`
        : `🚫 Scene ${idx + 1} belum lolos ≥7/10 setelah ${sel.rounds} putaran (skor ${sel.score}/10). Coba klik 🛡️ Seleksi Ketat lagi atau upload foto/video.`);
    } else {
      const vis = await fetchSceneVisual(sc, state.settings, state.project.format, {
        isLocalServer,
        marketCode: state.project.marketCode,
        saveToLocalBroll: false,
        verifyWithVision: wantVisionVerify,
        strictPrecision: wantStrictPrecision,
        forceAiOnly,
      });
      if (vis.url) {
        sc.mediaUrl = vis.url;
        sc.mediaType = vis.type;
        sc.mediaSource = vis.source || '';
        sc.mediaBadge = vis.sourceBadge || (vis.type === 'video' ? '🌐 INTERNET HD' : '🎨 AI PRESISI');
        sc.isInternetMedia = true;
        if (vis.visionInfo) state.brollVisionIndex[vis.url] = vis.visionInfo;
      }
    }
    renderAllViews();
    videoEngine.loadProject(state.project, state.videoMode);
  };

  container.querySelectorAll('.btn-reroll-vis').forEach(btn => btn.addEventListener('click', () => runOneSceneVisual(btn, false)));
  container.querySelectorAll('.btn-force-ai-vis').forEach(btn => btn.addEventListener('click', () => runOneSceneVisual(btn, true)));
  container.querySelectorAll('.btn-director-fix-vis').forEach(btn => btn.addEventListener('click', async () => {
    const idx = Number(btn.dataset.idx);
    if (!state.settings.aiApiKey?.trim()) {
      toast('Isi Gemini API Key di ⚙️ Pengaturan Robot agar Juri Seleksi Ketat AI Vision bisa bekerja.');
      return;
    }
    btn.disabled = true;
    btn.textContent = '⏳ Seleksi...';
    try {
      const sc = state.project.scenes[idx];
      const res = await selfCorrectSceneVisual(sc, state.project, state.settings, { forceReplace: true, maxRounds: 3 });
      renderAllViews();
      videoEngine.loadProject(state.project, state.videoMode);
      toast(res.passed
        ? `🛡️ Scene ${idx + 1} LOLOS Seleksi Ketat! Skor baru: ${res.score}/10 (menolak ${res.rejected || 0} kandidat meleset)`
        : `🚫 Scene ${idx + 1} masih di bawah 7/10 (${res.score}/10) — ${sc.directorReason || 'coba klik ulang atau upload media sendiri'}`);
    } catch (err) {
      toast(`Seleksi scene gagal: ${err.message}`);
    } finally {
      btn.disabled = false;
      btn.textContent = '🛡️ Seleksi Ketat';
    }
  }));

  container.querySelectorAll('.input-one-media').forEach(el => el.addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const idx = Number(e.target.dataset.idx);
    state.project.scenes[idx].mediaUrl = URL.createObjectURL(file);
    state.project.scenes[idx].mediaType = file.type.startsWith('video/') ? 'video' : 'image';
    renderAllViews();
    videoEngine.loadProject(state.project, state.videoMode);
    toast(`Media terpasang ke Scene ${idx + 1}!`);
  }));
}

function renderScheduleQueue() {
  const isMobileOrCloud = state.runtimeMode !== 'local' || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');
  let items = loadScheduleQueue();
  if (isMobileOrCloud) {
    // Di HP/Cloud: otomatis sembunyikan/bersihkan semua video yang sudah sukses terupload
    const filtered = items.filter(i => !(i.stage === 'scheduled_on_youtube' || i.stage === 'published' || !!i.youtubeVideoId));
    if (filtered.length !== items.length) {
      saveScheduleQueue(filtered);
      items = filtered;
    }
  }
  $('scheduleCountText').textContent = `${items.length} video menunggu upload`;
  const wrap = $('scheduleQueueList');
  if (items.length === 0) {
    wrap.innerHTML = '<div class="empty-state-sm">Antrean bersih! Jalankan Robot Autopilot di Tab 1 untuk memproduksi video baru (video yang sukses diupload otomatis hilang dari layar).</div>';
    return;
  }

  wrap.innerHTML = items.map(item => {
    const up = activeUploadProgress.get(item.id);
    const isUp = item.stage === 'uploading' || !!up;
    const isFailed = item.stage === 'upload_failed';
    return `
    <div class="schedule-row" style="${isFailed ? 'border-color:rgba(239,68,68,0.45);' : ''}">
      <strong>📅 ${item.dateStr}</strong>
      <span class="badge badge-cyan">${item.timeWib}</span>
      <div>
        <strong>${item.title}</strong>
        <div class="hint-text">${item.platform} • Market ${item.market} ${item.videoFilename ? `• 🎥 ${item.videoFilename}` : ''}</div>
        ${isUp ? `
          <div class="upload-live-box">
            <div class="upload-live-txt" id="upTxt_${item.id}">${up?.label || '🚀 Menghubungkan ke server YouTube...'}</div>
            <div class="upload-live-track"><div class="upload-live-fill" id="upBar_${item.id}" style="width:${up?.pct || 4}%;"></div></div>
          </div>
        ` : ''}
        ${isFailed && item.lastError ? `<div class="hint-text" style="color:#fca5a5;margin-top:4px;">❌ ${item.lastError}</div>` : ''}
        ${item.ytConfirmedPublishAt ? `<div class="hint-text" style="color:#34d399;">⏰ Dikonfirmasi YouTube: ${new Date(item.ytConfirmedPublishAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' })} WIB</div>` : ''}
        ${item.youtubeStudioUrl ? `<a class="badge badge-green" href="${item.youtubeStudioUrl}" target="_blank" style="text-decoration:none;margin-top:4px;">🔗 Buka di YouTube Studio</a>` : ''}
      </div>
      <select class="sched-stage-sel" data-id="${item.id}">
        ${UPLOAD_STAGES.map(st => `<option value="${st.id}" ${st.id === item.stage ? 'selected' : ''}>${st.label}</option>`).join('')}
      </select>
      <div class="btn-row">
        ${item.videoFilename && !item.youtubeVideoId ? `<button class="btn btn-primary btn-sm btn-yt-up" data-id="${item.id}" ${isUp ? 'disabled' : ''}>${isUp ? '⏳ Mengupload...' : (isFailed ? '🔄 Upload Ulang' : '🚀 Upload')}</button>` : ''}
        <button class="btn btn-danger btn-sm btn-del-sc" data-id="${item.id}">🗑️</button>
      </div>
    </div>
  `;
  }).join('');

  wrap.querySelectorAll('.sched-stage-sel').forEach(sel => sel.addEventListener('change', e => {
    const all = loadScheduleQueue();
    const f = all.find(x => x.id === e.target.dataset.id);
    if (f) { f.stage = e.target.value; saveScheduleQueue(all); }
  }));
  wrap.querySelectorAll('.btn-yt-up').forEach(b => b.addEventListener('click', () => uploadQueueItemToYouTube(b.dataset.id)));
  wrap.querySelectorAll('.btn-del-sc').forEach(b => b.addEventListener('click', async () => {
    state.cloudBlobs.delete(b.dataset.id);
    await deleteQueueMediaFromIdb(b.dataset.id);
    saveScheduleQueue(loadScheduleQueue().filter(x => x.id !== b.dataset.id));
    renderScheduleQueue();
  }));
}

// --- Review Modal & Exports Shelf ---
async function openExportsFolderInOS(folder = '') {
  if (!state.serverOnline || state.runtimeMode !== 'local') { toast('Tersedia di Mode PC Lokal.'); return; }
  await fetch(`/api/exports/open?folder=${encodeURIComponent(folder)}`, { method: 'POST' });
}

function openMediaReviewModal(file) {
  videoEngine.pause();
  pauseAllDomMedia();
  state.currentReviewFolder = file.folder || '';
  $('reviewModalTitle').textContent = `🎬 Review: ${file.name}`;
  $('reviewModalPath').textContent = file.fullPath || file.url;
  $('btnReviewDownload').href = file.url;
  $('btnReviewDownload').download = file.name;

  const ext = (file.name || '').split('.').pop().toLowerCase();
  const stage = $('reviewModalStage');
  if (['webm', 'mp4', 'mov'].includes(ext)) {
    stage.innerHTML = `<video id="activeReviewMedia" src="${file.url}" controls autoplay playsinline></video>`;
  } else if (['png', 'jpg', 'jpeg'].includes(ext)) {
    stage.innerHTML = `<img src="${file.url}" alt="${file.name}" />`;
  } else {
    stage.innerHTML = `<audio id="activeReviewMedia" src="${file.url}" controls autoplay></audio>`;
  }
  $('mediaReviewModal').classList.remove('hidden');
}

function closeMediaReviewModal() {
  const m = $('activeReviewMedia');
  if (m && typeof m.pause === 'function') try { m.pause(); } catch {}
  $('reviewModalStage').innerHTML = '';
  $('mediaReviewModal').classList.add('hidden');
}

async function loadExportsLibrary() {
  const shelf = $('renderedVideosShelf');
  if (!state.serverOnline || state.runtimeMode !== 'local') {
    shelf.innerHTML = '<div class="empty-state-sm">Di Mode Cloud HP, video hasil render langsung ter-download ke memori HP!</div>';
    return;
  }
  try {
    const res = await fetch('/api/exports');
    const data = await res.json();
    if (data.exportsDir) $('exportsPathHint').textContent = `Lokasi simpan: ${data.exportsDir}`;
    const files = (data.files || []).filter(f => /\.(webm|mp4|png|jpe?g)$/i.test(f.name));
    if (files.length === 0) {
      shelf.innerHTML = '<div class="empty-state-sm">Belum ada video hasil render. Jalankan Robot Autopilot!</div>';
      return;
    }
    shelf.innerHTML = files.map((f, idx) => {
      const size = f.sizeBytes > 1048576 ? `${(f.sizeBytes / 1048576).toFixed(2)} MB` : `${(f.sizeBytes / 1024).toFixed(0)} KB`;
      const isVid = /\.(webm|mp4)$/i.test(f.name);
      return `
        <div class="export-item">
          <div style="display:flex;justify-content:space-between;"><span class="badge badge-cyan">${isVid ? '🎥 VIDEO' : '🖼️ THUMB'}</span><small>${size}</small></div>
          <strong>${f.name}</strong>
          <div class="btn-row" style="margin-top:6px;">
            <button class="btn btn-gold btn-sm btn-play-exp" data-idx="${idx}">▶ Play Review</button>
            <a class="btn btn-secondary btn-sm" href="${f.url}" download="${f.name}">⬇️</a>
            <button class="btn btn-ghost btn-sm btn-dir-exp" data-folder="${f.folder}">📂</button>
          </div>
        </div>
      `;
    }).join('');
    shelf.querySelectorAll('.btn-play-exp').forEach(b => b.addEventListener('click', () => openMediaReviewModal(files[Number(b.dataset.idx)])));
    shelf.querySelectorAll('.btn-dir-exp').forEach(b => b.addEventListener('click', () => openExportsFolderInOS(b.dataset.folder)));
  } catch {}
}

async function refreshThumbnail() {
  await renderThumbnailCanvas($('thumbnailCanvas'), {
    ...state.project.thumbnail,
    language: state.project.language,
    marketCode: state.project.marketCode,
  });
}

function switchTab(tabName) {
  document.querySelectorAll('.nav-item, .mob-nav-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.tab === tabName));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${tabName}`));
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (tabName === 'studio') {
    videoEngine.loadProject(state.project, state.videoMode).then(() => updateTimelineUI(videoEngine.currentTime, videoEngine.totalDuration));
    loadExportsLibrary();
    refreshThumbnail();
  }
  if (tabName === 'upload') {
    refreshYouTubeStatus();
    renderScheduleQueue();
    renderUploadHistory();
  }
}

function updateTimelineUI(curr, total) {
  $('timelineScrubber').max = Math.max(0.1, total);
  $('timelineScrubber').value = curr;
  $('timecodeDisplay').textContent = `${formatClock(curr)} / ${formatClock(total)}`;
}

// --- Bind All Events ---
function bindAllEvents() {
  document.querySelectorAll('.nav-item, .mob-nav-btn').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));

  // PWA Install
  let deferredPwaPrompt = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPwaPrompt = e; });
  $('btnInstallPwa').addEventListener('click', async () => {
    if (deferredPwaPrompt) { deferredPwaPrompt.prompt(); deferredPwaPrompt = null; }
    else toast('📲 Di HP: buka https://apex-content-engine.pages.dev → menu Chrome/Safari → pilih "Add to Home Screen"!');
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

  // Robot Triggers
  const triggerRobot = () => runFullRobot($('chkFullAutoRenderUpload').checked);
  $('btnRunRobotHero').addEventListener('click', triggerRobot);
  $('btnTopRunRobot').addEventListener('click', triggerRobot);
  $('btnGeneratePreviewOnly').addEventListener('click', () => runFullRobot(false));

  // v6.5 PRO: Safe Re-Upload & Auto-Remix Studio
  if ($('inputRemixSourceVideo')) {
    $('inputRemixSourceVideo').addEventListener('change', e => {
      const f = e.target.files?.[0];
      if (!f) return;
      if (state.remixSourceUrl) {
        try { URL.revokeObjectURL(state.remixSourceUrl); } catch {}
      }
      state.remixSourceFile = f;
      state.remixSourceUrl = URL.createObjectURL(f);
      const mb = (f.size / 1048576).toFixed(1);
      if ($('remixSelectedFileLabel')) {
        $('remixSelectedFileLabel').value = `🎬 ${f.name} (${mb} MB)`;
      }
      toast(`🎬 Video sumber siap di-Remix: ${f.name} (${mb} MB). Klik "♻️ PROSES SAFE REMIX"!`);
    });
  }
  if ($('btnRunSafeRemix')) {
    $('btnRunSafeRemix').addEventListener('click', () => runSafeRemixPipeline());
  }

  $('btnRobotAutoTrend').addEventListener('click', async () => {
    const mLbl = $('marketSelect').value === 'ID' ? 'Indonesia' : $('marketSelect').value;
    toast(`🔍 Robot memindai Breaking News & Tren YouTube ${mLbl}...`);
    state.project.competitorBrief = null;
    const picked = await pickLiveViralTopicForNiche();
    const topic = picked?.topic || '';
    state.project.topic = topic;
    state.project.name = topic.slice(0, 44);
    $('topicInput').value = topic;
    $('projectTitleInput').value = state.project.name;
    if (picked?.angleReason && $('algoTipsBox')) {
      $('algoTipsBox').innerHTML = `🚀 <strong>Sudut Pandang Viral (Skor Tren ${picked.trendScore || 90}/100):</strong> ${picked.angleReason}`;
    }
    toast(picked?.fromNews
      ? `🚀 Tren Terbaik [${picked.trendScore || 90}] (${picked.sourceName || 'Live Trend'}): "${topic}"`
      : `🔥 Topik Tren Teratas [${picked.trendScore || 88}]: "${topic}"`);
  });

  $('btnScanLiveTrendsQuick').addEventListener('click', async () => {
    const mLbl = $('marketSelect').value === 'ID' ? 'Indonesia' : $('marketSelect').value;
    toast(`🔍 Menarik Breaking News & tren YouTube ${mLbl}...`);
    await pickLiveViralTopicForNiche();
    toast(`✅ Daftar ide Breaking News (📰) & Tren ${mLbl} (⚡) diperbarui!`);
  });

  const applyQuickMarket = code => {
    $('marketSelect').value = code;
    refreshMarketLocalizedUI();
    renderVideoSummary();
    toast(code === 'ID'
      ? '🇮🇩 Mode Indonesia aktif: Skrip, Suara Narator, Tren Live, & Waktu Emas WIB otomatis menyesuaikan!'
      : '🇺🇸 Mode Global High-RPM aktif: Skrip Bahasa Inggris, Tren US, & Waktu Emas New York aktif!');
  };
  if ($('btnQuickMarketID')) $('btnQuickMarketID').addEventListener('click', () => applyQuickMarket('ID'));
  if ($('btnQuickMarketUS')) $('btnQuickMarketUS').addEventListener('click', () => applyQuickMarket('US'));

  $('projectTitleInput').addEventListener('input', e => { state.project.name = e.target.value; $('sidebarProjectName').textContent = e.target.value; });
  $('topicInput').addEventListener('input', () => { state.project.competitorBrief = null; });
  $('nicheSelect').addEventListener('change', e => {
    state.project.nicheId = e.target.value;
    const nObj = HIGH_RPM_NICHES.find(n => n.id === e.target.value);
    if (nObj) {
      state.project.madeForKids = !!nObj.defaultMadeForKids;
      if ($('chkMadeForKids')) $('chkMadeForKids').checked = state.project.madeForKids;
      if (nObj.defaultMadeForKids) {
        toast('🧸 Mode Khusus Anak (COPPA) & Visual Animasi 3D diaktifkan otomatis agar 100% aman untuk anak!');
      } else if (nObj.visualStyle === 'animation-3d') {
        toast('🎬 Mode Animasi 3D Storytelling aktif (target semua umur — iklan penuh & kolom komentar tetap aktif)!');
      }
    }
  });
  $('marketSelect').addEventListener('change', () => {
    refreshMarketLocalizedUI();
    renderVideoSummary();
  });
  if ($('personaSelect')) {
    $('personaSelect').addEventListener('change', e => {
      state.project.personaId = e.target.value;
      if (e.target.value === 'kids-magical' && $('chkMadeForKids')) {
        $('chkMadeForKids').checked = true;
        state.project.madeForKids = true;
      }
    });
  }
  if ($('chkMadeForKids')) {
    $('chkMadeForKids').addEventListener('change', e => {
      state.project.madeForKids = !!e.target.checked;
      renderVideoSummary();
      toast(e.target.checked
        ? '🧸 COPPA Khusus Anak AKTIF: Filter ramah anak ketat aktif & komentar otomatis disesuaikan.'
        : '🌎 Target Umum / Semua Umur AKTIF: Iklan personalisasi penuh & Pinned Comment aktif.');
    });
  }
  $('subtitleStyleSelect').addEventListener('change', e => { state.project.subtitle.style = e.target.value; });
  if ($('robotVisualModeSelect')) {
    $('robotVisualModeSelect').addEventListener('change', e => {
      state.settings.visualProvider = e.target.value;
      if ($('cfgVisualProvider')) $('cfgVisualProvider').value = e.target.value;
      saveSettingsToStorage();
      const msgMap = {
        'internet-first': '🌐 Mode Internet-First Cinema aktif — 100% variasi segar langsung dari Internet sesuai narasi!',
        'ai-only': '🎨 Mode 100% AI Photorealistic Cinema aktif — visual unik dibuat khusus tiap scene!',
        'veo': '🎬 Mode Google Veo AI Video dipilih (memakai Gemini Key + Billing aktif).',
        'broll-first': '🎥 Mode Hybrid (Stok broll/ + Internet Anti-Duplikat) dipilih.',
      };
      toast(msgMap[e.target.value] || msgMap['internet-first']);
    });
  }
  $('renderQualitySelect').addEventListener('change', e => { state.project.renderQuality = e.target.value; });

  // Studio & Preview
  videoEngine.onTimeUpdate = (c, t) => updateTimelineUI(c, t);
  videoEngine.onPlaybackEnd = () => { $('btnPlayPause').textContent = '▶ Play Preview'; };

  $('btnModeLong').addEventListener('click', async () => {
    state.videoMode = 'full';
    $('btnModeLong').classList.add('active');
    $('btnModeShorts').classList.remove('active');
    videoEngine.pause();
    await videoEngine.loadProject(state.project, 'full');
    updateTimelineUI(0, videoEngine.totalDuration);
  });
  $('btnModeShorts').addEventListener('click', async () => {
    state.videoMode = 'shorts';
    $('btnModeShorts').classList.add('active');
    $('btnModeLong').classList.remove('active');
    videoEngine.pause();
    await videoEngine.loadProject(state.project, 'shorts');
    updateTimelineUI(0, videoEngine.totalDuration);
  });

  $('colorGradeSelect').addEventListener('change', e => { state.project.colorGrade = e.target.value; videoEngine.renderFrame(videoEngine.currentTime); renderVideoSummary(); });
  $('chkFilmGrain').addEventListener('change', e => { state.project.filmGrain = e.target.checked; videoEngine.renderFrame(videoEngine.currentTime); renderVideoSummary(); });
  $('chkEnableSfx').addEventListener('change', e => { state.project.enableSfx = e.target.checked; });
  $('chkShowHeadlines').addEventListener('change', e => { state.project.showHeadlines = e.target.checked; videoEngine.renderFrame(videoEngine.currentTime); });
  $('chkCinemaBars').addEventListener('change', e => { state.project.cinemaBars = e.target.checked; videoEngine.renderFrame(videoEngine.currentTime); });
  $('channelHandleInput').addEventListener('input', e => { state.project.channelHandle = e.target.value; videoEngine.renderFrame(videoEngine.currentTime); renderVideoSummary(); });

  $('btnAutoSanitizeMonetization').addEventListener('click', async () => {
    const btn = $('btnAutoSanitizeMonetization');
    btn.disabled = true;
    btn.textContent = '⏳ Memoles...';
    try {
      const res = await aiPolishNarrativeForPolicyAndRetention(state.project, state.settings);
      state.project.algorithmAudit = res.algorithmAudit;
      rebuildChaptersInDescription();
      renderAllViews();
      videoEngine.renderFrame(videoEngine.currentTime);
      toast(res.aiPolished
        ? `🛡️ AI Policy Doctor selesai! Narasi bebas pelanggaran & klise AI (Skor Viral ${res.algorithmAudit.overall}/100, YPP ${res.complianceAudit.score}/100)!`
        : `🛡️ Filter Anti-Tolak Monetisasi aktif 100% (${res.deterministicFixes} perbaikan otomatis)!`);
    } catch {
      sanitizeProjectForMonetization(state.project);
      renderAllViews();
      toast('🛡️ Filter Anti-Tolak Monetisasi aktif 100%!');
    } finally {
      btn.disabled = false;
      btn.textContent = '✨ Auto-Amankan';
    }
  });

  $('btnPlayPause').addEventListener('click', async () => {
    if (videoEngine.isPlaying || videoEngine.isLoadingPlay) {
      videoEngine.pause();
      $('btnPlayPause').textContent = '▶ Play Preview';
    } else {
      $('btnPlayPause').textContent = '⏳ Memuat...';
      await videoEngine.loadProject(state.project, state.videoMode);
      await videoEngine.play();
      $('btnPlayPause').textContent = videoEngine.isPlaying ? '⏸ Pause' : '▶ Play Preview';
    }
  });
  $('timelineScrubber').addEventListener('input', e => videoEngine.seek(Number(e.target.value)));

  // Global Single-Audio Guard (Zero Double Audio!)
  document.addEventListener('play', e => {
    if (e.target instanceof HTMLMediaElement && !e.target.muted) {
      videoEngine.pause();
      $('btnPlayPause').textContent = '▶ Play Preview';
      document.querySelectorAll('audio, video').forEach(el => { if (el !== e.target && !el.muted) try { el.pause(); } catch {} });
    }
  }, true);

  $('btnRenderLong').addEventListener('click', () => executeRender('full', true));
  $('btnRenderShorts').addEventListener('click', () => executeRender('shorts', true));
  $('btnPlayRenderedReview').addEventListener('click', () => {
    const v = $('renderedVideoPreview');
    if (v?.src) { videoEngine.pause(); pauseAllDomMedia(); v.currentTime = 0; v.play().catch(() => {}); }
  });
  $('btnAutoUploadLastRender').addEventListener('click', () => {
    if (state.lastRenderedBundle) uploadQueueItemToYouTube(state.lastRenderedBundle.id);
  });
  $('btnOpenExportsFromRender').addEventListener('click', () => openExportsFolderInOS($('btnOpenExportsFromRender').dataset.folder || ''));
  $('btnOpenExportsFolder').addEventListener('click', () => openExportsFolderInOS(''));
  $('btnRefreshRenderedList').addEventListener('click', loadExportsLibrary);

  // Bulk B-Roll (Supports HP Memory Card / SD Card Pool + Persistent Mobile Gemini Vision Cache!)
  $('inputBulkBrollUpload').addEventListener('change', async e => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const mobCache = loadMobileVisionCache();
    const added = files.map(f => {
      const url = URL.createObjectURL(f);
      const sig = `${f.name}_${f.size}`;
      if (mobCache[sig]) state.brollVisionIndex[url] = mobCache[sig];
      return {
        name: f.name,
        folder: 'sdcard_hp',
        searchText: f.name,
        type: f.type.startsWith('video/') ? 'video' : 'image',
        sizeBytes: f.size,
        url,
      };
    });
    state.mobileBrollPool = [...added, ...state.mobileBrollPool].slice(0, 80);

    const used = new Set();
    state.project.scenes.forEach(sc => {
      const c = pickBestMatchingBroll(sc, state.mobileBrollPool, used, false, 0);
      if (c) {
        sc.mediaUrl = c.url;
        sc.mediaType = c.type;
      }
    });
    await updateBrollVisionStatusUI();
    renderAllViews();
    videoEngine.loadProject(state.project, state.videoMode);
    toast(`📱 ${files.length} video Memori Card dimuat ke stok B-Roll HP (100% offline, 0 kuota) & otomatis dipakai Autopilot!`);
    e.target.value = '';
  });

  $('btnApplyLocalBrollPool').addEventListener('click', async () => {
    const clips = await fetchLocalBrollClips();
    if (!clips.length) { toast('Folder broll/ masih kosong! Klik "📁 Buka broll/" untuk memasukkan video .mp4 stok kamu.'); return; }
    const used = new Set();
    state.project.scenes.forEach(sc => {
      const c = pickBestMatchingBroll(sc, clips, used);
      if (c) {
        sc.mediaUrl = c.url;
        sc.mediaType = c.type;
      }
    });
    renderAllViews();
    videoEngine.loadProject(state.project, state.videoMode);
    toast(`🧠 ${clips.length} klip folder broll/ dicocokkan otomatis dengan narasi tiap scene!`);
  });

  // --- Persistent SD Card / Memori Card Folder Handle (IndexedDB) for HP & Mobile PWA ---
  const openSdCardHandleDb = () => new Promise((resolve, reject) => {
    try {
      const req = indexedDB.open('apex_sdcard_broll_db', 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('handles')) req.result.createObjectStore('handles'); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    } catch (e) { reject(e); }
  });
  const saveSdCardDirHandle = async handle => {
    try {
      const db = await openSdCardHandleDb();
      const tx = db.transaction('handles', 'readwrite');
      tx.objectStore('handles').put(handle, 'brollDir');
    } catch {}
  };
  const loadSdCardDirHandle = async () => {
    try {
      const db = await openSdCardHandleDb();
      return await new Promise(resolve => {
        const tx = db.transaction('handles', 'readonly');
        const r = tx.objectStore('handles').get('brollDir');
        r.onsuccess = () => resolve(r.result || null);
        r.onerror = () => resolve(null);
      });
    } catch { return null; }
  };

  const scanDirectoryHandleClips = async (dirHandle, folderLabel = 'sdcard_broll', depth = 0) => {
    const found = [];
    if (depth > 2) return found;
    for await (const [name, entry] of dirHandle.entries()) {
      if (entry.kind === 'directory') {
        const sub = await scanDirectoryHandleClips(entry, name, depth + 1);
        found.push(...sub);
      } else if (entry.kind === 'file' && /\.(mp4|webm|mov|m4v)$/i.test(name)) {
        try {
          const f = await entry.getFile();
          if (f.size >= 50 * 1024) {
            found.push({ file: f, folder: folderLabel, name: f.name });
          }
        } catch {}
      }
      if (found.length >= 120) break;
    }
    return found;
  };

  const applyMobileFileListToPool = async fileItems => {
    if (!fileItems.length) return;
    const mobCache = loadMobileVisionCache();
    const added = fileItems.map(({ file, folder }) => {
      const url = URL.createObjectURL(file);
      const sig = `${file.name}_${file.size}`;
      if (mobCache[sig]) state.brollVisionIndex[url] = mobCache[sig];
      return {
        name: file.name,
        folder: folder || 'sdcard_hp',
        searchText: `${folder || ''} ${file.name}`.trim(),
        type: file.type?.startsWith('image/') ? 'image' : 'video',
        sizeBytes: file.size,
        url,
      };
    });
    state.mobileBrollPool = [...added, ...state.mobileBrollPool].slice(0, 120);
    const used = new Set();
    state.project.scenes.forEach(sc => {
      const c = pickBestMatchingBroll(sc, state.mobileBrollPool, used, false, 0);
      if (c) {
        sc.mediaUrl = c.url;
        sc.mediaType = c.type;
      }
    });
    await updateBrollVisionStatusUI();
    renderAllViews();
    videoEngine.loadProject(state.project, state.videoMode);
  };

  const openBrollDir = async () => {
    if (state.serverOnline && state.runtimeMode === 'local') {
      await fetch('/api/broll/open', { method: 'POST' });
      toast('📁 Folder broll/ terbuka — taruh klip .mp4 di sini agar otomatis dipakai Robot!');
      return;
    }
    // On HP / Cloud: Try persistent SD Card / Memori Card Folder Picker (File System Access API) first!
    if (typeof window.showDirectoryPicker === 'function') {
      try {
        let dirHandle = await loadSdCardDirHandle();
        if (dirHandle) {
          const perm = await dirHandle.requestPermission({ mode: 'read' }).catch(() => 'denied');
          if (perm !== 'granted') dirHandle = null;
        }
        if (!dirHandle) {
          dirHandle = await window.showDirectoryPicker({ id: 'apex-broll-sdcard', mode: 'read' });
          await saveSdCardDirHandle(dirHandle);
        }
        toast('📂 Memindai folder broll/ di Memori Card...');
        const items = await scanDirectoryHandleClips(dirHandle, dirHandle.name || 'sdcard_broll', 0);
        if (items.length > 0) {
          await applyMobileFileListToPool(items);
          toast(`📱 Tersambung ke folder "${dirHandle.name}" (${items.length} video .MP4 siap dipakai & disimpan untuk 1-tap berikutnya)!`);
          return;
        }
        toast(`⚠️ Tidak ditemukan file .mp4 di dalam folder "${dirHandle.name}".`);
        return;
      } catch (e) {
        if (e?.name === 'AbortError') return;
      }
    }
    // Fallback for Android Chrome builds without showDirectoryPicker: open multi-video picker directly
    toast('📱 Pilih semua file .MP4 dari folder broll/ di Memori Card HP kamu...');
    $('inputBulkBrollUpload').click();
  };
  $('btnOpenBrollFolder').addEventListener('click', openBrollDir);
  $('btnOpenBrollFolderSettings').addEventListener('click', openBrollDir);
  if ($('btnAnalyzeBrollVision')) $('btnAnalyzeBrollVision').addEventListener('click', runBrollVisionAnalyzer);
  if ($('btnAnalyzeBrollVisionSettings')) $('btnAnalyzeBrollVisionSettings').addEventListener('click', runBrollVisionAnalyzer);

  if ($('btnAuditAutoCorrectScenes')) {
    $('btnAuditAutoCorrectScenes').addEventListener('click', async () => {
      if (!state.settings.aiApiKey?.trim() || state.settings.aiProvider !== 'gemini') {
        toast('Masukkan Gemini API Key di ⚙️ Pengaturan Robot agar Juri Seleksi Ketat AI Vision bisa mengaudit & menyeleksi ulang semua scene.');
        return;
      }
      const btn = $('btnAuditAutoCorrectScenes');
      btn.disabled = true;
      btn.textContent = '⏳ Seleksi Ketat...';
      try {
        const isLocalServer = state.serverOnline && state.runtimeMode === 'local';
        const auditSum = await auditAndAutoCorrectAllScenes(state.project, state.settings, {
          isLocalServer,
          forceReaudit: true,
          maxRounds: 3,
          onProgress: ({ index, total, phase }) => {
            const pct = Math.round(((index + 1) / Math.max(1, total)) * 100);
            const label = phase === 'corrected' ? 'Menyeleksi Ulang Ketat' : (phase === 'failed' ? 'Menolak Kandidat Meleset' : 'Mengaudit');
            showBanner(
              `🛡️ Juri AI Vision ${label} Scene ${index + 1}/${total}...`,
              'Membandingkan 5-6 kandidat nyata per scene & menolak semua yang <7/10',
              pct
            );
          },
        });
        hideBanner();
        renderAllViews();
        videoEngine.loadProject(state.project, state.videoMode);
        toast(`🛡️ Seleksi Ketat Selesai: ${auditSum.finalPassed}/${auditSum.total} scene LOLOS (rata-rata ${auditSum.avgScore}/10 • ${auditSum.corrected} diperbaiki • ${auditSum.totalRejected || 0} kandidat ditolak)!`);
      } catch (err) {
        hideBanner();
        toast(`Seleksi ketat gagal: ${err.message}`);
      } finally {
        btn.disabled = false;
        btn.textContent = '🛡️ Seleksi Ketat Semua Scene';
      }
    });
  }

  $('btnFetchAllVisuals').addEventListener('click', async () => {
    let done = 0;
    const isLocalServer = state.serverOnline && state.runtimeMode === 'local';
    const wantVisionVerify = !!($('chkVisionVerifyInternet')?.checked && state.settings.aiApiKey?.trim() && state.settings.aiProvider === 'gemini');
    await runParallelPool(state.project.scenes, wantVisionVerify ? 1 : 3, async (sc, i) => {
      if (!sc.topicContext) sc.topicContext = state.project.topic;
      if (wantVisionVerify) {
        const preferMovingVideo = $('chkPreferMovingVideo') ? !!$('chkPreferMovingVideo').checked : true;
        await selectStrictVerifiedVisualForScene(sc, state.project, state.settings, {
          aspectRatio: state.project.format,
          maxRounds: 3,
          rejectCurrentUrl: true,
          verifyWithVision: true,
          preferMovingVideo,
        });
        if (i === 0 && sc.mediaUrl && sc.mediaType === 'image') state.project.thumbnail.bgImageUrl = sc.mediaUrl;
      } else {
        const wantStrictPrecision = $('chkStrictVisualPrecision') ? !!$('chkStrictVisualPrecision').checked : true;
        const vis = await fetchSceneVisual(sc, state.settings, state.project.format, { isLocalServer, marketCode: state.project.marketCode, saveToLocalBroll: false, verifyWithVision: false, strictPrecision: wantStrictPrecision });
        if (vis.url) {
          sc.mediaUrl = vis.url;
          sc.mediaType = vis.type;
          sc.mediaSource = vis.source || '';
          sc.mediaBadge = vis.sourceBadge || (vis.type === 'video' ? '🌐 INTERNET HD' : '🎨 AI CINEMA');
          sc.isInternetMedia = true;
          if (i === 0 && vis.type === 'image') state.project.thumbnail.bgImageUrl = vis.url;
        }
      }
      done++;
      showBanner(`🛡️ Seleksi Ketat Visual Baru (${done}/${state.project.scenes.length})...`, sc.stockKeyword, Math.round((done / state.project.scenes.length) * 100));
    });
    hideBanner();
    renderAllViews();
    videoEngine.loadProject(state.project, state.videoMode);
  });

  // Thumbnail & SEO Quick Controls
  $('thumbHeadlineInput').addEventListener('input', e => { state.project.thumbnail.headline = e.target.value; refreshThumbnail(); });
  $('thumbSubtextInput').addEventListener('input', e => { state.project.thumbnail.subtext = e.target.value; refreshThumbnail(); });
  $('selectedTitleInput').addEventListener('input', e => { state.project.seo.selectedTitle = e.target.value; renderVideoSummary(); updateAlgorithmTelemetryUI(); });
  if ($('pinnedCommentInput')) {
    $('pinnedCommentInput').addEventListener('input', e => { state.project.seo.pinnedComment = e.target.value; });
  }
  if ($('btnRunAutoDub')) {
    $('btnRunAutoDub').addEventListener('click', async () => {
      const targetLang = $('dubLangSelect').value;
      if (!state.project.scenes?.length) { toast('Buat script dulu sebelum dubbing.'); return; }
      $('btnRunAutoDub').disabled = true;
      showBanner(`🌐 Auto-Dubbing ke bahasa ${targetLang.toUpperCase()}...`, 'Menerjemahkan naskah, subtitle, SEO & merekam ulang suara', 15);
      try {
        const translated = await translateProjectToLanguage(state.project, targetLang, state.settings);
        state.project.language = targetLang;
        state.project.seo.selectedTitle = translated.selectedTitle || state.project.seo.selectedTitle;
        state.project.seo.description = translated.description || state.project.seo.description;
        state.project.seo.pinnedComment = translated.pinnedComment || state.project.seo.pinnedComment;
        state.project.seo.shortsCaption = translated.shortsCaption || state.project.seo.shortsCaption;
        state.project.thumbnail.headline = translated.thumbnailHeadline || state.project.thumbnail.headline;
        state.project.thumbnail.subtext = translated.thumbnailSubtext || state.project.thumbnail.subtext;

        const scenes = state.project.scenes;
        for (let i = 0; i < scenes.length; i++) {
          if (translated.scenes?.[i]) {
            scenes[i].headline = translated.scenes[i].headline || scenes[i].headline;
            scenes[i].narration = translated.scenes[i].narration || scenes[i].narration;
          }
          showBanner(`🌐 Merekam Suara ${targetLang.toUpperCase()} (${i + 1}/${scenes.length})...`, scenes[i].headline, 30 + Math.round(((i + 1) / scenes.length) * 65));
          const vRes = await synthesizeVoiceover(scenes[i].narration, state.settings, targetLang);
          scenes[i].audioUrl = vRes.url;
          scenes[i].audioDuration = vRes.duration;
          scenes[i].duration = vRes.duration;
        }
        rebuildChaptersInDescription();
        renderAllViews();
        await videoEngine.loadProject(state.project, state.videoMode);
        toast(`🎉 Auto-Dubbing ${targetLang.toUpperCase()} selesai! Siap Render & Upload.`);
      } catch (err) {
        toast(`Dubbing gagal: ${err.message}`);
      } finally {
        hideBanner();
        $('btnRunAutoDub').disabled = false;
      }
    });
  }
  $('seoDescriptionInput').addEventListener('input', e => { state.project.seo.description = e.target.value; });
  $('btnDownloadThumb').addEventListener('click', () => {
    $('thumbnailCanvas').toBlob(b => {
      if (b) downloadBlob(b, `${sanitizeSlug(state.project.name)}_thumb.png`);
      else toast('⚠️ Gagal mengekspor thumbnail — coba klik Refresh Thumbnail dulu.');
    }, 'image/png');
  });
  $('btnDownloadSrt').addEventListener('click', () => {
    const cues = buildTimedSubtitles(state.project.scenes, state.project.subtitle.wordsPerChunk);
    downloadBlob(new Blob([exportSRT(cues)], { type: 'text/plain;charset=utf-8' }), `${sanitizeSlug(state.project.name)}.srt`);
  });
  document.querySelectorAll('.copy-btn').forEach(b => b.addEventListener('click', () => { navigator.clipboard.writeText($(b.dataset.copy).value); toast('Disalin!'); }));

  // YouTube OAuth & Auto-Upload Daemon (Supports BOTH Local PC & Mobile HP Cloud!)
  $('btnConnectYouTube').addEventListener('click', async () => {
    const clientId = $('ytClientIdInput').value.trim();
    const clientSecret = $('ytClientSecretInput').value.trim();

    if (state.runtimeMode !== 'local') {
      if (!clientId) {
        toast('Isi Google OAuth Client ID dulu (di HP tidak butuh Client Secret).');
        return;
      }
      localStorage.setItem(CLOUD_YT_CLIENT_KEY, clientId);
      const redirectUri = `${window.location.origin}/`;
      const scope = 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly';
      const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=${encodeURIComponent(scope)}&include_granted_scopes=true&prompt=select_account`;
      window.location.href = authUrl;
      return;
    }

    if (!clientId || !clientSecret) { toast('Isi Client ID & Client Secret dulu.'); return; }
    const res = await fetch('/api/youtube/oauth/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clientId, clientSecret }) });
    const data = await res.json();
    if (data.authUrl) window.open(data.authUrl, '_blank');
    else toast(data.error || 'Gagal OAuth');
  });
  $('btnDisconnectYouTube').addEventListener('click', async () => {
    if (state.runtimeMode !== 'local') {
      clearCloudYtToken();
      await refreshYouTubeStatus();
      toast('Koneksi YouTube HP diputuskan.');
      return;
    }
    await fetch('/api/youtube/disconnect', { method: 'POST' });
    await refreshYouTubeStatus();
    toast('Koneksi YouTube diputuskan.');
  });
  $('btnBatchAutoUploadQueue').addEventListener('click', () => runBatchAutoUploadQueue(false));
  if ($('chkAutoCleanupUploaded')) {
    $('chkAutoCleanupUploaded').addEventListener('change', e => {
      localStorage.setItem(AUTO_CLEANUP_PREF_KEY, String(e.target.checked));
      toast(e.target.checked
        ? '🧹 Auto-Bersihkan AKTIF: video & antrean otomatis dihapus begitu sukses upload ke YouTube!'
        : '📦 Auto-Bersihkan nonaktif: file hasil render akan tetap disimpan di disk/antrean.');
    });
  }
  if ($('btnCleanupUploaded')) $('btnCleanupUploaded').addEventListener('click', cleanupAllUploadedVideos);
  if ($('btnCleanupExportsUploaded')) $('btnCleanupExportsUploaded').addEventListener('click', cleanupAllUploadedVideos);
  if ($('btnClearUploadHistory')) {
    $('btnClearUploadHistory').addEventListener('click', () => {
      clearUploadHistory();
      renderUploadHistory();
      toast('🗑️ Riwayat upload dibersihkan.');
    });
  }
  $('chkAutoUploadDaemon').addEventListener('change', e => {
    if (state.autoUploadDaemonTimer) { clearInterval(state.autoUploadDaemonTimer); state.autoUploadDaemonTimer = null; }
    if (e.target.checked) {
      toast('🤖 Auto-Upload Worker AKTIF (cek otomatis tiap 30 detik)!');
      runBatchAutoUploadQueue(true);
      state.autoUploadDaemonTimer = setInterval(() => { if (state.youtube.connected) runBatchAutoUploadQueue(true); }, 30000);
    }
  });

  // Settings & Backup
  $('btnSaveSettings').addEventListener('click', () => {
    const cleanKey = v => String(v || '').replace(/[\s\u200B-\u200D\uFEFF]+/g, '').trim();
    state.settings.aiProvider = $('cfgAiProvider').value;
    state.settings.aiModel = ($('cfgAiModel').value.trim().replace(/\s+/g, '-')) || 'gemini-3.1-flash-lite';
    $('cfgAiModel').value = state.settings.aiModel;
    state.settings.aiApiKey = cleanKey($('cfgAiApiKey').value);
    $('cfgAiApiKey').value = state.settings.aiApiKey;
    state.settings.ttsProvider = $('ttsProviderSelect').value;
    if ($('cfgVisualProvider')) state.settings.visualProvider = $('cfgVisualProvider').value;
    if ($('robotVisualModeSelect')) $('robotVisualModeSelect').value = state.settings.visualProvider;
    state.settings.elevenLabsApiKey = cleanKey($('cfgElevenKey').value);
    state.settings.openaiTtsApiKey = cleanKey($('cfgOpenAiTtsKey').value);
    state.settings.pexelsApiKey = cleanKey($('cfgPexelsKey').value);
    state.settings.pixabayApiKey = cleanKey($('cfgPixabayKey').value);
    state.project.bgmStyle = $('bgmStyleSelect').value;
    saveSettingsToStorage();
    updateMovingVideoKeyTip();
    $('settingsSavedMsg').textContent = '✅ Tersimpan!';
    toast('Pengaturan Robot berhasil disimpan!');
  });
  $('bgmStyleSelect').addEventListener('change', e => { state.project.bgmStyle = e.target.value; });

  $('btnExportProjectJson').addEventListener('click', () => {
    const clean = JSON.parse(JSON.stringify(state.project));
    clean.scenes.forEach(s => { if (s.mediaUrl?.startsWith('blob:')) s.mediaUrl = ''; if (s.audioUrl?.startsWith('blob:')) s.audioUrl = ''; });
    downloadBlob(new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' }), `${sanitizeSlug(clean.name)}.apex.json`);
  });
  $('inputImportProjectJson').addEventListener('change', async e => {
    const f = e.target.files?.[0];
    if (!f) return;
    try { state.project = { ...createDefaultProject(), ...JSON.parse(await f.text()) }; renderAllViews(); toast('Proyek di-restore!'); } catch { toast('File tidak valid.'); }
  });

  // Review Modal
  $('btnCloseReviewModal').addEventListener('click', closeMediaReviewModal);
  $('reviewModalBackdrop').addEventListener('click', closeMediaReviewModal);
  $('btnReviewOpenFolder').addEventListener('click', () => openExportsFolderInOS(state.currentReviewFolder));
  $('btnReviewReplay').addEventListener('click', () => {
    const m = $('activeReviewMedia');
    if (m && typeof m.play === 'function') { m.currentTime = 0; m.play().catch(() => {}); }
  });
}

async function init() {
  try {
    populateDropdowns();
    injectAlgorithmTelemetryCard();
    hydrateSettingsUI();
    bindAllEvents();
    const returnedFromYtOAuth = await handleCloudYouTubeOAuthReturn();
    await checkServerHealth();
    if (returnedFromYtOAuth) {
      switchTab('upload');
      const pendingId = sessionStorage.getItem(PENDING_UPLOAD_KEY);
      if (pendingId) {
        sessionStorage.removeItem(PENDING_UPLOAD_KEY);
        toast('🚀 Melanjutkan auto-upload video dari IndexedDB...');
        await uploadQueueItemToYouTube(pendingId);
      }
    }
    // Seed pratinjau awal secara INSTAN (0ms lokal tanpa membakar kuota Gemini saat baru buka halaman!)
    const initNiche = HIGH_RPM_NICHES.find(n => n.id === state.project.nicheId) || HIGH_RPM_NICHES[0];
    if (state.project.marketCode === 'ID' && initNiche.sampleTopicsId?.[0]) {
      state.project.topic = initNiche.sampleTopicsId[0];
      state.project.name = state.project.topic.slice(0, 44);
    }
    const bp = await generateFullContentBlueprint({
      topic: state.project.topic,
      nicheId: state.project.nicheId,
      marketCode: state.project.marketCode,
      format: '16:9',
      sceneCount: 6,
      tone: state.project.tone,
      personaId: state.project.personaId || 'auto-best',
      madeForKids: !!state.project.madeForKids,
    }, { ...state.settings, aiProvider: 'local' });
    state.project.source = state.settings.aiApiKey?.trim()
      ? `${(state.settings.aiProvider || 'gemini').toUpperCase()} Ready`
      : bp.source;
    state.project.algorithmAudit = bp.algorithmAudit || null;
    state.project.scenes = bp.scenes;
    state.project.seo = { ...state.project.seo, ...bp.seo };
    state.project.thumbnail.headline = bp.seo?.thumbnailHeadline || state.project.thumbnail.headline;
    state.project.thumbnail.subtext = bp.seo?.thumbnailSubtext || state.project.thumbnail.subtext;
    sanitizeProjectForMonetization(state.project);
    rebuildChaptersInDescription();
    renderAllViews();
  } catch (err) {
    console.error('APEX Init Error:', err);
    if ($('serverStatusPill')) {
      $('serverStatusPill').innerHTML = `<span class="dot offline"></span><span>Error Init (Refresh)</span>`;
    }
    toast(`Error startup: ${err.message}`);
  }
}

init();
