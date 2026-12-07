import {
  HIGH_RPM_NICHES,
  TARGET_MARKETS,
  analyzeAlgorithmScore,
  auditMonetizationCompliance,
  estimateMonetization,
  sanitizeProjectForMonetization,
} from './niches.js';
import {
  fetchOverseasTrends,
  generateFullContentBlueprint,
  fetchSceneVisual,
  analyzeCompetitorVideo,
  translateProjectToLanguage,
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
import { THUMBNAIL_PRESETS, renderThumbnailCanvas } from './thumbnail-engine.js';
import {
  PRIME_SLOTS_WIB,
  UPLOAD_STAGES,
  addProjectToSchedule,
  addUploadReadyBundleToQueue,
  computeNextGoldenPrimeSlot,
  deleteCloudProject,
  exportScheduleCSV,
  generateAutoWeeklyPlan,
  getCloudProjects,
  loadScheduleQueue,
  saveCloudProject,
  saveScheduleQueue,
} from './pro-tools.js';

const SETTINGS_KEY = 'apex_content_engine_settings_v2';

const state = {
  serverOnline: false,
  runtimeMode: 'local', // 'local' | 'cloud'
  localVoices: [],
  videoMode: 'full', // 'full' (16:9) | 'shorts' (9:16)
  lastCompetitor: null,
  lastRenderedBundle: null,
  youtube: { connected: false, configured: false, channelTitle: '', clientId: '', redirectUri: '' },
  autoUploadDaemonTimer: null,
  settings: loadSettings(),
  project: createEmptyProject(),
};

const videoEngine = new VideoStudioEngine(document.getElementById('videoCanvas'));
let activeTestAudio = null;

function loadSettings() {
  const defaults = {
    aiProvider: 'local',
    aiModel: 'gemini-2.5-flash',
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
    visualProvider: 'auto',
  };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
  } catch {
    return defaults;
  }
}

function saveSettingsToStorage() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
}

function createEmptyProject() {
  return {
    id: `proj_${Date.now()}`,
    name: 'AI Tools Global Wealth Blueprint',
    topic: HIGH_RPM_NICHES[0].sampleTopics[0],
    nicheId: HIGH_RPM_NICHES[0].id,
    marketCode: 'US',
    language: 'en',
    format: '16:9',
    sceneCount: 6,
    tone: 'Cinematic natural documentary storytelling with high suspense',
    renderQuality: 'hd',
    colorGrade: 'natural-cinema',
    filmGrain: true,
    cinemaBars: false,
    enableSfx: true,
    monetizationShield: true,
    channelHandle: '@ApexGlobalStudio',
    showHeadlines: true,
    showWaveform: true,
    bgmStyle: 'tech-pulse',
    bgmVolume: 0.22,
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
    strategy: {},
    scenes: [],
    seo: {
      titles: [],
      selectedTitle: '',
      description: '',
      tags: [],
      hashtags: [],
      pinnedComment: '',
      shortsCaption: '',
    },
  };
}

const $ = id => document.getElementById(id);

function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  $('toastContainer').appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function sanitizeSlug(str) {
  return (str || 'apex_project')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 40) || 'apex_project';
}

function showAutopilot(title, sub, pct) {
  $('autopilotBanner').classList.remove('hidden');
  $('autopilotTitle').textContent = title;
  $('autopilotSub').textContent = sub;
  $('autopilotPct').textContent = `${pct}%`;
}

function hideAutopilot() {
  $('autopilotBanner').classList.add('hidden');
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
  const res = await fetch(
    `/api/export/save?folder=${encodeURIComponent(folder)}&filename=${encodeURIComponent(filename)}`,
    { method: 'POST', body }
  );
  if (!res.ok) return null;
  return await res.json();
}

// --- Server / Cloud Health Detection ---
async function checkServerHealth() {
  const pill = $('serverStatusPill');
  try {
    const res = await fetch('/api/health');
    if (!res.ok) throw new Error('offline');
    const data = await res.json();
    state.serverOnline = true;
    state.runtimeMode = data.mode === 'cloud' ? 'cloud' : 'local';
    state.localVoices = data.voices || [];

    if (state.runtimeMode === 'local' && !state.settings.localVoice && state.localVoices.length > 0) {
      state.settings.localVoice = state.localVoices[0].name;
    }
    if (state.runtimeMode === 'cloud' && state.settings.ttsProvider === 'local') {
      state.settings.ttsProvider = 'multilang';
    }

    const label = state.runtimeMode === 'cloud'
      ? `Cloud Online (${data.region || 'Netlify Edge'})`
      : `Local PC Engine (${state.localVoices.length} Voices)`;
    pill.innerHTML = `<span class="dot online"></span><span>${label}</span>`;
    $('runtimeModeText').textContent = state.runtimeMode === 'cloud'
      ? `Cloud Online Active — ${data.engine} (Proyek disimpan di Cloud Browser Storage + Backup JSON)`
      : `Local PC Studio Active — ${data.engine} (Proyek & Export langsung tersimpan ke harddisk + siap deploy ke Netlify!)`;

    hydrateSettingsUI();
    loadSavedProjectsList();
    loadExportsLibrary();
    refreshYouTubeStatus();
  } catch {
    state.serverOnline = false;
    state.runtimeMode = 'cloud';
    pill.innerHTML = `<span class="dot offline"></span><span>API Offline</span>`;
    $('runtimeModeText').textContent = 'API Bridge tidak terdeteksi — jalankan Start-ApexEngine.bat atau deploy ke Netlify.';
  }
}

function populateStaticDropdowns() {
  $('nicheSelect').innerHTML = HIGH_RPM_NICHES.map(
    n => `<option value="${n.id}">${n.name} ($${n.rpmRange[0]}-$${n.rpmRange[1]} RPM)</option>`
  ).join('');

  $('marketSelect').innerHTML = TARGET_MARKETS.map(
    m => `<option value="${m.code}">${m.name}</option>`
  ).join('');

  $('bgmStyleSelect').innerHTML = BGM_STYLES.map(
    b => `<option value="${b.id}">${b.name}</option>`
  ).join('');

  $('subtitleStyleSelect').innerHTML = CAPTION_STYLES.map(
    c => `<option value="${c.id}">${c.name} — ${c.desc}</option>`
  ).join('');

  $('thumbPresetSelect').innerHTML = THUMBNAIL_PRESETS.map(
    p => `<option value="${p.id}">${p.name}</option>`
  ).join('');

  $('colorGradeSelect').innerHTML = COLOR_GRADES.map(
    g => `<option value="${g.id}">🎨 ${g.name}</option>`
  ).join('');

  $('dubLanguageSelect').innerHTML = DUBBING_LANGUAGES.map(
    l => `<option value="${l.code}">${l.name} — ${l.rpmNote}</option>`
  ).join('');

  // Default schedule date = tomorrow
  $('schedDateInput').value = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  updateSchedulePeakSlots();

  $('nicheCardsGrid').innerHTML = HIGH_RPM_NICHES.map(n => `
    <div class="niche-card">
      <div class="niche-card-top">
        <h4>${n.name}</h4>
        <span class="badge badge-gold">$${n.rpmRange[0]}-$${n.rpmRange[1]} RPM</span>
      </div>
      <div class="niche-meta">⚡ Viral Speed: <strong>${n.viralSpeed}/100</strong> • ⏱️ ${n.bestLength}</div>
      <div class="niche-meta">💰 ${n.monetization[0]}</div>
      ${n.sampleTopics.map(t => `<button class="sample-topic-btn" data-niche="${n.id}" data-topic="${t.replace(/"/g, '&quot;')}">▶ ${t}</button>`).join('')}
    </div>
  `).join('');

  document.querySelectorAll('.sample-topic-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.project.nicheId = btn.dataset.niche;
      state.project.topic = btn.dataset.topic;
      state.project.name = btn.dataset.topic.slice(0, 44);
      $('nicheSelect').value = state.project.nicheId;
      $('topicInput').value = state.project.topic;
      $('projectTitleInput').value = state.project.name;
      updateMonetizationCalc();
      toast('Topik High-RPM dipilih! Klik "Buat Semua Konten Otomatis" untuk mulai.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

function updateSchedulePeakSlots() {
  const slots = PRIME_SLOTS_WIB[state.project.marketCode] || PRIME_SLOTS_WIB.US;
  $('schedTimeSelect').innerHTML = slots.map(s => `<option value="${s}">${s}</option>`).join('');
}

function populateVoiceDropdown() {
  const provider = $('ttsProviderSelect').value;
  const sel = $('voiceSelect');
  if (provider === 'elevenlabs') {
    sel.innerHTML = ELEVENLABS_VOICES.map(v => `<option value="${v.id}">${v.name}</option>`).join('');
    sel.value = state.settings.elevenLabsVoice || ELEVENLABS_VOICES[0].id;
  } else if (provider === 'openai') {
    sel.innerHTML = OPENAI_VOICES.map(v => `<option value="${v.id}">${v.name}</option>`).join('');
    sel.value = state.settings.openaiVoice || OPENAI_VOICES[0].id;
  } else if (provider === 'multilang') {
    sel.innerHTML = DUBBING_LANGUAGES.map(l => `<option value="${l.code}">${l.name}</option>`).join('');
    sel.value = state.project.language || 'en';
  } else {
    const voices = state.localVoices.length > 0
      ? state.localVoices
      : [{ name: 'Microsoft David Desktop', culture: 'en-US', gender: 'Male' }, { name: 'Microsoft Zira Desktop', culture: 'en-US', gender: 'Female' }];
    sel.innerHTML = voices.map(v => `<option value="${v.name}">${v.name} (${v.culture} • ${v.gender})</option>`).join('');
    if (state.settings.localVoice) sel.value = state.settings.localVoice;
  }
}

function hydrateSettingsUI() {
  $('cfgAiProvider').value = state.settings.aiProvider;
  $('cfgAiModel').value = state.settings.aiModel;
  $('cfgAiApiKey').value = state.settings.aiApiKey;
  $('cfgElevenKey').value = state.settings.elevenLabsApiKey;
  $('cfgOpenAiTtsKey').value = state.settings.openaiTtsApiKey;
  $('cfgPexelsKey').value = state.settings.pexelsApiKey;
  $('cfgPixabayKey').value = state.settings.pixabayApiKey;
  $('cfgVisualProvider').value = state.settings.visualProvider;

  $('ttsProviderSelect').value = state.settings.ttsProvider;
  $('voiceSpeedSlider').value = state.settings.voiceSpeed;
  $('voiceSpeedLabel').textContent = `${Number(state.settings.voiceSpeed).toFixed(2)}x`;
  populateVoiceDropdown();
}

function updateMonetizationCalc() {
  const longViews = Number($('calcLongSlider').value);
  const shortViews = Number($('calcShortSlider').value);
  $('calcLongLabel').textContent = longViews.toLocaleString('en-US');
  $('calcShortLabel').textContent = shortViews.toLocaleString('en-US');

  const est = estimateMonetization(state.project.nicheId, state.project.marketCode, longViews, shortViews);
  $('monetizationKpis').innerHTML = `
    <div class="kpi-box">
      <small>Estimasi RPM Efektif</small>
      <strong>$${est.effectiveRpm}</strong>
      <span>Per 1,000 Views</span>
    </div>
    <div class="kpi-box">
      <small>Total Estimasi / Bulan</small>
      <strong>$${est.totalUsd.toLocaleString('en-US')}</strong>
      <span>≈ Rp ${(est.totalIdr / 1000000).toFixed(1)} Juta/bln</span>
    </div>
    <div class="kpi-box">
      <small>Breakdown Pendapatan</small>
      <strong>$${est.longUsd.toLocaleString('en-US')}</strong>
      <span>Long + $${est.shortUsd} Shorts + $${est.affiliateUsd} Aff</span>
    </div>
  `;
  $('peakTimesBox').innerHTML = `⏰ <strong>Jam Upload Emas Target ${state.project.marketCode} (Konversi WIB):</strong> ${est.peakTimesWIB.join(' • ')}`;
  updateSchedulePeakSlots();
}

// --- Core Blueprint & Autopilot Pipeline ---
async function runGenerateBlueprint() {
  syncProjectInputsFromForm();
  showAutopilot('Menganalisis Algoritma & Menyusun Blueprint...', `Target: ${state.project.marketCode} • Topik: ${state.project.topic}`, 25);

  const blueprint = await generateFullContentBlueprint({
    topic: state.project.topic,
    nicheId: state.project.nicheId,
    marketCode: state.project.marketCode,
    format: state.project.format,
    sceneCount: state.project.sceneCount,
    tone: state.project.tone,
  }, state.settings);

  state.project.language = 'en';
  state.project.source = blueprint.source;
  state.project.strategy = blueprint.strategy;
  state.project.scenes = blueprint.scenes;
  state.project.seo = { ...state.project.seo, ...blueprint.seo };
  state.project.thumbnail = {
    ...state.project.thumbnail,
    headline: blueprint.seo?.thumbnailHeadline || state.project.topic.split(' ').slice(0, 4).join(' ').toUpperCase(),
    subtext: blueprint.seo?.thumbnailSubtext || '95% MISS THIS',
    badge: blueprint.seo?.thumbnailBadge || 'EXPOSED',
  };

  const nicheObj = HIGH_RPM_NICHES.find(n => n.id === state.project.nicheId);
  if (nicheObj) state.project.bgmStyle = nicheObj.bgmStyle;

  if (blueprint.warning) toast(blueprint.warning);
  renderAllViews();
  hideAutopilot();
  toast(`Blueprint & ${state.project.scenes.length} scene berhasil dibuat!`);
}

async function runFullAutopilot() {
  try {
    syncProjectInputsFromForm();
    showAutopilot('1/4 • Membaca Algoritma & Menulis Script Global...', state.project.topic, 15);
    const blueprint = await generateFullContentBlueprint({
      topic: state.project.topic,
      nicheId: state.project.nicheId,
      marketCode: state.project.marketCode,
      format: state.project.format,
      sceneCount: state.project.sceneCount,
      tone: state.project.tone,
    }, state.settings);

    state.project.language = 'en';
    state.project.source = blueprint.source;
    state.project.strategy = blueprint.strategy;
    state.project.scenes = blueprint.scenes;
    state.project.seo = { ...state.project.seo, ...blueprint.seo };
    state.project.thumbnail = {
      ...state.project.thumbnail,
      headline: blueprint.seo?.thumbnailHeadline || state.project.topic.split(' ').slice(0, 4).join(' ').toUpperCase(),
      subtext: blueprint.seo?.thumbnailSubtext || '95% MISS THIS',
      badge: blueprint.seo?.thumbnailBadge || 'EXPOSED',
    };
    const nicheObj = HIGH_RPM_NICHES.find(n => n.id === state.project.nicheId);
    if (nicheObj) state.project.bgmStyle = nicheObj.bgmStyle;
    renderAllViews();

    const total = state.project.scenes.length;
    for (let i = 0; i < total; i++) {
      const pct = 25 + Math.round(((i + 1) / total) * 35);
      showAutopilot(`2/4 • Merekam Voiceover Studio (${i + 1}/${total})...`, state.project.scenes[i].label, pct);
      try {
        const res = await synthesizeVoiceover(state.project.scenes[i].narration, state.settings, state.project.language);
        state.project.scenes[i].audioUrl = res.url;
        state.project.scenes[i].audioDuration = res.duration;
        state.project.scenes[i].duration = res.duration;
        state.project.scenes[i].audioProvider = res.provider;
      } catch (e) {
        console.warn('Voice scene error:', e);
      }
    }

    for (let i = 0; i < total; i++) {
      const pct = 62 + Math.round(((i + 1) / total) * 28);
      showAutopilot(`3/4 • Mengambil Video B-Roll / Cinema Visual (${i + 1}/${total})...`, state.project.scenes[i].stockKeyword, pct);
      if (state.settings.visualProvider !== 'procedural') {
        const vis = await fetchSceneVisual(state.project.scenes[i], state.settings, state.project.format);
        if (vis.url) {
          state.project.scenes[i].mediaUrl = vis.url;
          state.project.scenes[i].mediaType = vis.type;
          if (i === 0 && vis.type === 'image' && !state.project.thumbnail.bgImageUrl) {
            state.project.thumbnail.bgImageUrl = vis.url;
          }
        }
      }
    }

    showAutopilot('4/4 • Menyinkronkan Subtitle, Chapters, LUT Cinema & Thumbnail...', 'Hampir selesai!', 95);
    rebuildChaptersInDescription();
    renderAllViews();
    await videoEngine.loadProject(state.project, state.videoMode);
    await refreshThumbnail();
    hideAutopilot();

    toast('🚀 Autopilot Selesai! Video Natural Cinema siap dipreview & dirender!');
    switchTab('video');
  } catch (err) {
    hideAutopilot();
    toast(`Error Autopilot: ${err.message}`);
  }
}

// --- Multi-Language Auto-Dubbing Pipeline ---
async function runMultiLanguageDubbing() {
  const targetLang = $('dubLanguageSelect').value;
  const langObj = DUBBING_LANGUAGES.find(l => l.code === targetLang) || DUBBING_LANGUAGES[0];

  try {
    showAutopilot(`1/2 • Menerjemahkan Script, Subtitle & SEO ke ${langObj.name}...`, 'Lokalisasi natural untuk audiens global', 25);
    const localized = await translateProjectToLanguage(state.project, targetLang, state.settings);

    state.project.language = targetLang;
    state.project.seo.selectedTitle = localized.selectedTitle || state.project.seo.selectedTitle;
    state.project.seo.description = localized.description || state.project.seo.description;
    state.project.seo.pinnedComment = localized.pinnedComment || state.project.seo.pinnedComment;
    state.project.seo.shortsCaption = localized.shortsCaption || state.project.seo.shortsCaption;
    state.project.thumbnail.headline = localized.thumbnailHeadline || state.project.thumbnail.headline;
    state.project.thumbnail.subtext = localized.thumbnailSubtext || state.project.thumbnail.subtext;

    localized.scenes.forEach((ts, idx) => {
      if (state.project.scenes[idx]) {
        state.project.scenes[idx].headline = ts.headline || state.project.scenes[idx].headline;
        state.project.scenes[idx].narration = ts.narration || state.project.scenes[idx].narration;
      }
    });

    const total = state.project.scenes.length;
    for (let i = 0; i < total; i++) {
      const pct = 40 + Math.round(((i + 1) / total) * 55);
      showAutopilot(`2/2 • Merekam Dubbing ${langObj.code.toUpperCase()} (${i + 1}/${total})...`, state.project.scenes[i].headline, pct);
      try {
        const res = await synthesizeVoiceover(state.project.scenes[i].narration, state.settings, targetLang);
        state.project.scenes[i].audioUrl = res.url;
        state.project.scenes[i].audioDuration = res.duration;
        state.project.scenes[i].duration = res.duration;
        state.project.scenes[i].audioProvider = res.provider;
      } catch (err) {
        console.warn('Dub scene voice error:', err);
      }
    }

    rebuildChaptersInDescription();
    renderAllViews();
    await videoEngine.loadProject(state.project, state.videoMode);
    await refreshThumbnail();
    hideAutopilot();
    toast(`🌍 Proyek berhasil di-dubbing penuh ke ${langObj.name}! Siap render video versi internasional.`);
  } catch (err) {
    hideAutopilot();
    toast(`Dubbing gagal: ${err.message}`);
  }
}

// --- Render All UI Views ---
function syncProjectInputsFromForm() {
  state.project.name = $('projectTitleInput').value.trim() || 'Untitled Project';
  state.project.topic = $('topicInput').value.trim() || HIGH_RPM_NICHES[0].sampleTopics[0];
  state.project.nicheId = $('nicheSelect').value;
  state.project.marketCode = $('marketSelect').value;
  state.project.format = $('formatSelect').value;
  state.project.sceneCount = Number($('sceneCountSelect').value) || 6;
  state.project.tone = $('toneSelect').value;
}

function renderAllViews() {
  $('projectTitleInput').value = state.project.name;
  $('sidebarProjectName').textContent = state.project.name;
  $('aiSourceBadge').textContent = state.project.source || 'Smart Local Engine';
  $('langBadge').textContent = (state.project.language || 'en').toUpperCase();
  $('topicInput').value = state.project.topic;
  $('nicheSelect').value = state.project.nicheId;
  $('marketSelect').value = state.project.marketCode;
  $('formatSelect').value = state.project.format;
  $('sceneCountSelect').value = String(state.project.sceneCount);
  $('toneSelect').value = state.project.tone;
  $('bgmStyleSelect').value = state.project.bgmStyle;
  $('bgmVolumeSlider').value = state.project.bgmVolume;
  $('bgmVolumeLabel').textContent = `${Math.round(state.project.bgmVolume * 100)}%`;

  $('subtitleStyleSelect').value = state.project.subtitle.style;
  $('subtitleColorInput').value = state.project.subtitle.highlightColor;
  $('wordsPerChunkSlider').value = state.project.subtitle.wordsPerChunk;
  $('wordsPerChunkLabel').textContent = `${state.project.subtitle.wordsPerChunk} kata`;
  $('subScaleSlider').value = state.project.subtitle.fontScale;
  $('subScaleLabel').textContent = `${Math.round(state.project.subtitle.fontScale * 100)}%`;
  $('subPosSlider').value = state.project.subtitle.verticalPosition;
  $('subPosLabel').textContent = `${Math.round(state.project.subtitle.verticalPosition * 100)}%`;

  $('renderQualitySelect').value = state.project.renderQuality;
  $('colorGradeSelect').value = state.project.colorGrade || 'natural-cinema';
  $('chkShowHeadlines').checked = state.project.showHeadlines !== false;
  $('chkShowWaveform').checked = state.project.showWaveform !== false;
  $('chkFilmGrain').checked = state.project.filmGrain !== false;
  $('chkCinemaBars').checked = !!state.project.cinemaBars;
  $('chkEnableSfx').checked = state.project.enableSfx !== false;
  $('chkEnableSfxAudio').checked = state.project.enableSfx !== false;
  if ($('chkMonetizationShield')) $('chkMonetizationShield').checked = state.project.monetizationShield !== false;
  if ($('channelHandleInput')) $('channelHandleInput').value = state.project.channelHandle || '@ApexGlobalStudio';

  updateMonetizationCalc();
  renderAlgorithmScore();
  renderScenesEditor();
  renderVoiceTracks();
  renderSubtitlesPreview();
  renderSeoPanel();
  renderVideoSummary();
  renderScheduleQueue();
  refreshThumbnail();
}

function renderAlgorithmScore() {
  const score = analyzeAlgorithmScore(state.project);
  $('sidebarViralScore').textContent = `${score.overall}/100`;
  $('sidebarViralBar').style.width = `${score.overall}%`;

  $('algorithmScoreDashboard').innerHTML = `
    <div class="score-tile"><strong>${score.overall}</strong><span>Skor Viral Total</span></div>
    <div class="score-tile"><strong>${score.ctrScore}</strong><span>CTR Judul</span></div>
    <div class="score-tile"><strong>${score.hookScore}</strong><span>Retensi Hook 3 Detik</span></div>
    <div class="score-tile"><strong>${score.pacingScore}</strong><span>Ritme Pacing (${score.avgSceneSec}s/scene)</span></div>
    <div class="score-tile"><strong style="color:${score.safetyScore >= 90 ? '#10b981' : '#f43f5e'}">${score.safetyScore}</strong><span>Keamanan AdSense</span></div>
  `;
  $('algorithmTipsBox').innerHTML = `<strong>🧠 Rekomendasi Optimasi Algoritma:</strong><br>${score.tips.map(t => `• ${t}`).join('<br>')}`;
}

function renderScenesEditor() {
  const scenes = state.project.scenes;
  const totalSec = scenes.reduce((s, x) => s + (Number(x.audioDuration) || Number(x.duration) || 5), 0);
  const shortsCount = scenes.filter(s => s.includeInShorts).length;
  $('sceneSummaryBadge').textContent = `${scenes.length} Scenes • ${totalSec.toFixed(1)}s • ${shortsCount} Klip Shorts`;

  const container = $('scenesContainer');
  container.innerHTML = scenes.map((s, idx) => {
    let mediaPreview = `<div class="scene-thumb-placeholder">🎬 Procedural Cinema<br><small>${s.motion}</small></div>`;
    if (s.mediaUrl && s.mediaType === 'video') {
      mediaPreview = `<video src="${s.mediaUrl}" muted loop autoplay playsinline></video><span class="media-type-tag">🎥 VIDEO B-ROLL</span>`;
    } else if (s.mediaUrl) {
      mediaPreview = `<img src="${s.mediaUrl}" alt="Scene ${idx + 1}" /><span class="media-type-tag">🖼️ CINEMA PHOTO</span>`;
    }

    return `
    <div class="scene-card" data-index="${idx}">
      <div class="scene-media-col">
        <div class="scene-thumb-box" style="border-color:${s.accentColor || '#06b6d4'}">
          ${mediaPreview}
        </div>
        <div class="btn-row">
          <button class="btn btn-secondary btn-sm full-width btn-gen-vis" data-idx="${idx}">🎥 Auto B-Roll / Visual</button>
          <label class="btn btn-ghost btn-sm full-width" style="cursor:pointer;">
            📁 Upload Video/Foto
            <input type="file" accept="image/*,video/mp4,video/webm" class="hidden input-scene-media" data-idx="${idx}" />
          </label>
        </div>
      </div>

      <div>
        <div class="scene-fields-grid">
          <div class="field">
            <label>Label Scene</label>
            <input type="text" class="sc-label" data-idx="${idx}" value="${(s.label || '').replace(/"/g, '&quot;')}" />
          </div>
          <div class="field">
            <label>Headline Layar (Kinetic Text)</label>
            <input type="text" class="sc-headline" data-idx="${idx}" value="${(s.headline || '').replace(/"/g, '&quot;')}" />
          </div>
          <div class="field">
            <label>Kamera Motion & Durasi</label>
            <div class="input-group">
              <select class="sc-motion" data-idx="${idx}">
                <option value="zoom-in" ${s.motion === 'zoom-in' ? 'selected' : ''}>Organic Zoom In</option>
                <option value="zoom-out" ${s.motion === 'zoom-out' ? 'selected' : ''}>Organic Zoom Out</option>
                <option value="pan-right" ${s.motion === 'pan-right' ? 'selected' : ''}>Cinema Pan Right</option>
                <option value="pan-left" ${s.motion === 'pan-left' ? 'selected' : ''}>Cinema Pan Left</option>
              </select>
              <input type="number" step="0.5" min="2" max="45" class="sc-dur" data-idx="${idx}" value="${Number(s.audioDuration || s.duration || 5).toFixed(1)}" style="max-width:78px;" title="Durasi (detik)" />
            </div>
          </div>
        </div>

        <div class="field" style="margin-top:10px;">
          <label>Narasi Voiceover (${(state.project.language || 'en').toUpperCase()} — dibaca otomatis oleh Voice & Subtitle)</label>
          <textarea rows="2" class="sc-narration" data-idx="${idx}">${s.narration || ''}</textarea>
        </div>

        <div class="field" style="margin-top:8px;">
          <label>Visual Prompt / Kata Kunci B-Roll</label>
          <input type="text" class="sc-prompt" data-idx="${idx}" value="${(s.visualPrompt || '').replace(/"/g, '&quot;')}" />
        </div>

        <div class="scene-footer-row">
          <div class="btn-row">
            <label class="checkbox-pill">
              <input type="checkbox" class="sc-shorts" data-idx="${idx}" ${s.includeInShorts ? 'checked' : ''} />
              📱 Masuk Shorts (9:16)
            </label>
            <input type="color" class="sc-color" data-idx="${idx}" value="${s.accentColor || '#06b6d4'}" style="width:42px;height:30px;padding:2px;" title="Warna Aksen Scene" />
            ${s.audioUrl ? `<span class="badge badge-green">🎙️ Audio ${s.audioDuration}s</span>` : `<span class="badge badge-cyan">Belum ada audio</span>`}
          </div>
          <div class="btn-row">
            <button class="btn btn-secondary btn-sm btn-gen-one-voice" data-idx="${idx}">🎙️ Rekam Suara</button>
            <button class="btn btn-danger btn-sm btn-del-scene" data-idx="${idx}">🗑️</button>
          </div>
        </div>
      </div>
    </div>
  `;
  }).join('');

  container.querySelectorAll('.sc-label').forEach(el => el.addEventListener('input', e => { state.project.scenes[e.target.dataset.idx].label = e.target.value; }));
  container.querySelectorAll('.sc-headline').forEach(el => el.addEventListener('input', e => { state.project.scenes[e.target.dataset.idx].headline = e.target.value; }));
  container.querySelectorAll('.sc-motion').forEach(el => el.addEventListener('change', e => { state.project.scenes[e.target.dataset.idx].motion = e.target.value; }));
  container.querySelectorAll('.sc-dur').forEach(el => el.addEventListener('change', e => {
    const val = Math.max(2, Number(e.target.value) || 5);
    const sc = state.project.scenes[e.target.dataset.idx];
    sc.duration = val;
    if (!sc.audioUrl) sc.audioDuration = 0;
    renderSubtitlesPreview();
    renderAlgorithmScore();
    renderVideoSummary();
  }));
  container.querySelectorAll('.sc-narration').forEach(el => el.addEventListener('input', e => {
    const sc = state.project.scenes[e.target.dataset.idx];
    sc.narration = e.target.value;
    if (!sc.audioUrl) {
      const words = sc.narration.split(/\s+/).filter(Boolean).length;
      sc.duration = Math.max(3, Math.round((words / 2.6) * 10) / 10);
    }
    renderAlgorithmScore();
    renderSubtitlesPreview();
  }));
  container.querySelectorAll('.sc-prompt').forEach(el => el.addEventListener('input', e => {
    const sc = state.project.scenes[e.target.dataset.idx];
    sc.visualPrompt = e.target.value;
    sc.stockKeyword = e.target.value.split(' ').slice(0, 3).join(' ');
  }));
  container.querySelectorAll('.sc-shorts').forEach(el => el.addEventListener('change', e => {
    state.project.scenes[e.target.dataset.idx].includeInShorts = e.target.checked;
    renderScenesEditor();
    renderVideoSummary();
  }));
  container.querySelectorAll('.sc-color').forEach(el => el.addEventListener('input', e => { state.project.scenes[e.target.dataset.idx].accentColor = e.target.value; }));

  // Support BOTH Video (.mp4/.webm) and Image upload per scene!
  container.querySelectorAll('.input-scene-media').forEach(el => el.addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const idx = Number(e.target.dataset.idx);
    const isVid = file.type.startsWith('video/');
    state.project.scenes[idx].mediaUrl = URL.createObjectURL(file);
    state.project.scenes[idx].mediaType = isVid ? 'video' : 'image';
    renderScenesEditor();
    videoEngine.loadProject(state.project, state.videoMode);
    toast(`${isVid ? 'Video B-Roll' : 'Gambar'} terpasang ke Scene ${idx + 1}!`);
  }));

  container.querySelectorAll('.btn-gen-vis').forEach(btn => btn.addEventListener('click', async () => {
    const idx = Number(btn.dataset.idx);
    btn.disabled = true;
    btn.textContent = '⏳ Memproses...';
    const vis = await fetchSceneVisual(state.project.scenes[idx], state.settings, state.project.format);
    if (vis.url) {
      state.project.scenes[idx].mediaUrl = vis.url;
      state.project.scenes[idx].mediaType = vis.type;
      toast(`Visual (${vis.source}) terpasang di Scene ${idx + 1}`);
    } else {
      toast('Menggunakan Procedural Cinema Backdrop.');
    }
    renderScenesEditor();
    videoEngine.loadProject(state.project, state.videoMode);
  }));

  container.querySelectorAll('.btn-gen-one-voice').forEach(btn => btn.addEventListener('click', async () => {
    const idx = Number(btn.dataset.idx);
    btn.disabled = true;
    btn.textContent = '⏳ Merekam...';
    try {
      const res = await synthesizeVoiceover(state.project.scenes[idx].narration, state.settings, state.project.language);
      state.project.scenes[idx].audioUrl = res.url;
      state.project.scenes[idx].audioDuration = res.duration;
      state.project.scenes[idx].duration = res.duration;
      state.project.scenes[idx].audioProvider = res.provider;
      toast(`Voice Scene ${idx + 1} selesai (${res.duration}s via ${res.provider})`);
      renderAllViews();
      videoEngine.loadProject(state.project, state.videoMode);
    } catch (err) {
      toast(`Gagal sintesis suara: ${err.message}`);
      btn.disabled = false;
      btn.textContent = '🎙️ Rekam Suara';
    }
  }));

  container.querySelectorAll('.btn-del-scene').forEach(btn => btn.addEventListener('click', () => {
    if (state.project.scenes.length <= 1) { toast('Minimal harus ada 1 scene.'); return; }
    state.project.scenes.splice(Number(btn.dataset.idx), 1);
    renderAllViews();
  }));
}

function renderVoiceTracks() {
  const list = $('voiceTracksList');
  list.innerHTML = state.project.scenes.map((s, idx) => `
    <div class="voice-track-row">
      <div>
        <strong>Scene ${idx + 1}</strong>
        <div class="hint-text">${s.audioDuration ? `${s.audioDuration}s • ${s.audioProvider || 'Audio'}` : `Est. ${s.duration}s (Belum direkam)`}</div>
      </div>
      <div style="font-size:12.5px;color:#cbd5e1;">${s.narration}</div>
      <div>
        ${s.audioUrl ? `<audio controls src="${s.audioUrl}"></audio>` : `<span class="badge badge-cyan">Belum ada track audio</span>`}
      </div>
      <button class="btn btn-secondary btn-sm btn-track-rec" data-idx="${idx}">🎙️ Rekam</button>
    </div>
  `).join('');

  list.querySelectorAll('.btn-track-rec').forEach(btn => btn.addEventListener('click', async () => {
    const idx = Number(btn.dataset.idx);
    btn.disabled = true;
    btn.textContent = '⏳...';
    try {
      const res = await synthesizeVoiceover(state.project.scenes[idx].narration, state.settings, state.project.language);
      state.project.scenes[idx].audioUrl = res.url;
      state.project.scenes[idx].audioDuration = res.duration;
      state.project.scenes[idx].duration = res.duration;
      state.project.scenes[idx].audioProvider = res.provider;
      renderAllViews();
      videoEngine.loadProject(state.project, state.videoMode);
      toast(`Audio Scene ${idx + 1} siap (${res.duration}s)`);
    } catch (err) {
      toast(err.message);
      btn.disabled = false;
      btn.textContent = '🎙️ Rekam';
    }
  }));
}

function renderSubtitlesPreview() {
  const cues = buildTimedSubtitles(state.project.scenes, state.project.subtitle.wordsPerChunk);
  $('subtitleCueCount').textContent = `${cues.length} segmen subtitle tersinkronisasi otomatis`;
  $('subtitleTableWrap').innerHTML = cues.length === 0
    ? '<div class="empty-state-sm">Belum ada teks narasi.</div>'
    : cues.map(c => `
      <div class="sub-cue-row">
        <span class="sub-cue-time">${c.start.toFixed(2)}s → ${c.end.toFixed(2)}s</span>
        <span>${c.text}</span>
      </div>
    `).join('');
}

function renderSeoPanel() {
  const seo = state.project.seo || {};
  const titles = seo.titles || [];
  $('viralTitlesList').innerHTML = titles.map(t => `
    <div class="title-option ${t.text === seo.selectedTitle ? 'selected' : ''}" data-title="${t.text.replace(/"/g, '&quot;')}">
      <span>${t.text}</span>
      <span class="badge badge-green">CTR ${t.ctrScore || 90}%</span>
    </div>
  `).join('');

  $('viralTitlesList').querySelectorAll('.title-option').forEach(el => {
    el.addEventListener('click', () => {
      state.project.seo.selectedTitle = el.dataset.title;
      $('selectedTitleInput').value = el.dataset.title;
      renderSeoPanel();
      renderAlgorithmScore();
    });
  });

  $('selectedTitleInput').value = seo.selectedTitle || state.project.topic;
  $('seoDescriptionInput').value = seo.description || '';
  $('seoTagsInput').value = Array.isArray(seo.tags) ? seo.tags.join(', ') : (seo.tags || '');
  $('pinnedCommentInput').value = seo.pinnedComment || '';
  $('shortsCaptionInput').value = seo.shortsCaption || '';

  $('thumbPresetSelect').value = state.project.thumbnail.preset;
  $('thumbBadgeInput').value = state.project.thumbnail.badge;
  $('thumbHeadlineInput').value = state.project.thumbnail.headline;
  $('thumbSubtextInput').value = state.project.thumbnail.subtext;
}

function rebuildChaptersInDescription() {
  let cursor = 0;
  const chapters = state.project.scenes.map(s => {
    const mm = String(Math.floor(cursor / 60)).padStart(2, '0');
    const ss = String(Math.floor(cursor % 60)).padStart(2, '0');
    cursor += getSceneSlotTiming(s).slotDuration;
    return `${mm}:${ss} - ${s.headline}`;
  }).join('\n');

  const desc = state.project.seo.description || '';
  const regex = /⏱️ TIMESTAMPS \/ CHAPTERS:[\s\S]*?(?=\n\n|$)/;
  if (regex.test(desc)) {
    state.project.seo.description = desc.replace(regex, `⏱️ TIMESTAMPS / CHAPTERS:\n${chapters}`);
  } else {
    state.project.seo.description = `${desc}\n\n⏱️ TIMESTAMPS / CHAPTERS:\n${chapters}`;
  }
  $('seoDescriptionInput').value = state.project.seo.description;
}

function renderVideoSummary() {
  const fullDur = state.project.scenes.reduce((s, x) => s + getSceneSlotTiming(x).slotDuration, 0);
  const shortCandidates = state.project.scenes.filter(s => s.includeInShorts);
  const shortPool = shortCandidates.length > 0 ? shortCandidates : state.project.scenes;
  let shortDur = 0;
  let shortCount = 0;
  for (const sc of shortPool) {
    const d = getSceneSlotTiming(sc).slotDuration;
    if (shortCount === 0 || shortDur + d <= 58) {
      shortDur += d;
      shortCount++;
    }
  }
  const voiced = state.project.scenes.filter(s => !!s.audioUrl).length;
  const brollVids = state.project.scenes.filter(s => s.mediaType === 'video').length;
  const nextGolden = computeNextGoldenPrimeSlot(state.project.marketCode || 'US', loadScheduleQueue());

  $('renderSummaryBox').innerHTML = `
    <div>📺 <strong>Long-Form (16:9 Auto-Durasi):</strong> ${state.project.scenes.length} scene • <strong>${fullDur.toFixed(1)}s</strong> (${brollVids} Video B-Roll)</div>
    <div>📱 <strong>Shorts (9:16 Auto ≤58s):</strong> ${shortCount} scene • <strong>${shortDur.toFixed(1)}s</strong> <span class="badge badge-green">Shorts Compliant</span></div>
    <div>🎙️ <strong>Voice Sync (Anti-Double):</strong> ${voiced}/${state.project.scenes.length} scene • Bahasa: <strong>${(state.project.language || 'en').toUpperCase()}</strong></div>
    <div>⏰ <strong>Waktu Emas Berikutnya (${state.project.marketCode}):</strong> ${nextGolden.displayLabel}</div>
  `;

  // Live Monetization Shield Compliance Audit
  const audit = auditMonetizationCompliance(state.project);
  const badge = $('monetizationShieldScore');
  if (badge) {
    badge.className = audit.readyForMonetization ? 'badge badge-green' : 'badge badge-gold';
    badge.textContent = audit.readyForMonetization
      ? `${audit.score}/100 • AMAN MONETISASI`
      : `${audit.score}/100 • PERLU SANITASI`;
  }
  const checksEl = $('monetizationShieldChecks');
  if (checksEl) {
    checksEl.innerHTML = audit.checks.map(c => `
      <div>${c.pass ? '✅' : '⚠️'} <strong>${c.name}:</strong> ${c.detail}</div>
    `).join('');
  }
}

// --- YouTube Official OAuth & Golden-Time Auto-Uploader ---
async function refreshYouTubeStatus() {
  if (!state.serverOnline || state.runtimeMode !== 'local') {
    if ($('ytConnectionBadge')) $('ytConnectionBadge').textContent = '☁️ Mode Cloud (Siap Download & Manual/API Upload)';
    return;
  }
  try {
    const res = await fetch('/api/youtube/status');
    const data = await res.json();
    state.youtube = data;
    if ($('ytRedirectUriInput') && data.redirectUri) $('ytRedirectUriInput').value = data.redirectUri;
    if ($('ytClientIdInput') && data.clientId && !$('ytClientIdInput').value) $('ytClientIdInput').value = data.clientId;

    const badge = $('ytConnectionBadge');
    const btnConn = $('btnConnectYouTube');
    const btnDisc = $('btnDisconnectYouTube');
    if (data.connected) {
      badge.className = 'badge badge-green';
      badge.textContent = `🟢 Terhubung: ${data.channelTitle || 'YouTube Channel'}`;
      btnConn.textContent = '🔄 Hubungkan Ulang Channel';
      btnDisc.classList.remove('hidden');
    } else {
      badge.className = 'badge badge-cyan';
      badge.textContent = '⚪ Belum Terhubung (Masukkan Client ID & Secret)';
      btnConn.textContent = '🔗 Hubungkan Channel YouTube';
      btnDisc.classList.add('hidden');
    }
  } catch {}
}

async function uploadQueueItemToYouTube(itemId) {
  const items = loadScheduleQueue();
  const item = items.find(x => x.id === itemId);
  if (!item) return;

  if (!item.folder || !item.videoFilename) {
    toast('Item ini belum punya file video hasil render. Render dulu di Tab 5!');
    return;
  }

  if (!state.youtube.connected) {
    toast('Hubungkan Channel YouTube dulu di Tab 7 (Google OAuth Client ID & Secret)!');
    switchTab('calendar');
    return;
  }

  item.stage = 'uploading';
  saveScheduleQueue(items);
  renderScheduleQueue();
  showAutopilot(`🚀 Mengupload "${item.title.slice(0, 38)}..." ke YouTube...`, `Mengunci jadwal Waktu Emas: ${item.dateStr} • ${item.timeWib}`, 55);

  try {
    // Ensure publishAtIso is in the future (>= +15 min) so YouTube accepts scheduled publish
    let publishIso = item.publishAtIso;
    if (!publishIso || new Date(publishIso).getTime() < Date.now() + 15 * 60 * 1000) {
      const freshSlot = computeNextGoldenPrimeSlot(item.market || 'US', items, 2);
      publishIso = freshSlot.publishAtIso;
      item.publishAtIso = publishIso;
      item.dateStr = freshSlot.dateStr;
      item.timeWib = freshSlot.timeWib;
    }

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
        language: item.language || 'en',
        publishAtIso: publishIso,
        categoryId: '22',
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || `Upload failed (${res.status})`);
    }

    item.stage = 'scheduled_on_youtube';
    item.youtubeVideoId = data.videoId;
    item.youtubeStudioUrl = data.studioUrl;
    saveScheduleQueue(items);
    renderScheduleQueue();
    hideAutopilot();
    toast(`✅ Berhasil! Video & Thumbnail terupload dan terjadwal otomatis tayang di YouTube pada ${item.dateStr} ${item.timeWib}!`);
  } catch (err) {
    item.stage = 'ready_to_upload';
    saveScheduleQueue(items);
    renderScheduleQueue();
    hideAutopilot();
    toast(`Upload YouTube gagal: ${err.message}`);
  }
}

async function runBatchAutoUploadQueue() {
  if (!state.youtube.connected) {
    toast('Hubungkan Channel YouTube dulu di atas sebelum menjalankan Auto-Upload!');
    return;
  }
  const readyItems = loadScheduleQueue().filter(i => i.stage === 'ready_to_upload' && i.videoFilename && i.folder);
  if (readyItems.length === 0) {
    toast('Tidak ada video berstatus "Siap Upload" di antrean.');
    return;
  }
  for (const item of readyItems) {
    await uploadQueueItemToYouTube(item.id);
  }
}

function renderScheduleQueue() {
  const items = loadScheduleQueue();
  $('scheduleCountText').textContent = `${items.length} konten dalam antrean auto-upload & publikasi global`;
  const wrap = $('scheduleQueueList');
  if (items.length === 0) {
    wrap.innerHTML = '<div class="empty-state-sm">Belum ada video di antrean. Setiap kali kamu klik <strong>Render Video</strong> di Tab 5, paket lengkap siap upload otomatis masuk ke sini dengan slot Waktu Emas!</div>';
    return;
  }

  wrap.innerHTML = items.map(item => `
    <div class="schedule-row">
      <div>
        <strong>📅 ${item.dateStr}</strong>
        <div class="hint-text" style="font-size:10.5px;">${item.publishAtIso ? new Date(item.publishAtIso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' Lokal' : ''}</div>
      </div>
      <span class="badge badge-cyan">${item.timeWib}</span>
      <div>
        <strong>${item.title}</strong>
        <div class="hint-text">${item.platform} • Market ${item.market} • ${(item.language || 'en').toUpperCase()}</div>
        <div class="btn-row" style="margin-top:4px;">
          ${item.videoFilename ? `<span class="badge badge-green">🎥 ${item.videoFilename}</span>` : `<span class="badge badge-gold">Belum dirender</span>`}
          ${item.thumbnailFilename ? `<span class="badge badge-cyan">🖼️ Thumb</span>` : ''}
          ${item.youtubeStudioUrl ? `<a class="badge badge-green" href="${item.youtubeStudioUrl}" target="_blank" style="text-decoration:none;">🔗 YouTube Studio</a>` : ''}
        </div>
      </div>
      <select class="sched-stage-sel" data-id="${item.id}">
        ${UPLOAD_STAGES.map(st => `<option value="${st.id}" ${st.id === item.stage ? 'selected' : ''}>${st.label}</option>`).join('')}
      </select>
      <div class="btn-row">
        ${item.videoFilename && !item.youtubeVideoId ? `<button class="btn btn-primary btn-sm btn-yt-upload-now" data-id="${item.id}">🚀 Auto-Upload</button>` : ''}
        <button class="btn btn-danger btn-sm btn-del-sched" data-id="${item.id}">🗑️</button>
      </div>
    </div>
  `).join('');

  wrap.querySelectorAll('.sched-stage-sel').forEach(sel => sel.addEventListener('change', e => {
    const all = loadScheduleQueue();
    const found = all.find(x => x.id === e.target.dataset.id);
    if (found) {
      found.stage = e.target.value;
      saveScheduleQueue(all);
      toast('Status jadwal publikasi diperbarui!');
    }
  }));

  wrap.querySelectorAll('.btn-yt-upload-now').forEach(btn => btn.addEventListener('click', () => {
    uploadQueueItemToYouTube(btn.dataset.id);
  }));

  wrap.querySelectorAll('.btn-del-sched').forEach(btn => btn.addEventListener('click', () => {
    const next = loadScheduleQueue().filter(x => x.id !== btn.dataset.id);
    saveScheduleQueue(next);
    renderScheduleQueue();
  }));
}

async function refreshThumbnail() {
  await renderThumbnailCanvas($('thumbnailCanvas'), state.project.thumbnail);
}

// --- Tab Navigation ---
function switchTab(tabName) {
  document.querySelectorAll('.nav-item, .mob-nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-panel').forEach(p => {
    p.classList.toggle('active', p.id === `tab-${tabName}`);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (tabName === 'video') {
    videoEngine.loadProject(state.project, state.videoMode).then(() => {
      updateTimelineUI(videoEngine.currentTime, videoEngine.totalDuration);
    });
    loadExportsLibrary();
  }
  if (tabName === 'seo') refreshThumbnail();
  if (tabName === 'calendar') renderScheduleQueue();
  if (tabName === 'settings') {
    loadSavedProjectsList();
    loadExportsLibrary();
  }
}

function updateTimelineUI(curr, total) {
  const scrubber = $('timelineScrubber');
  scrubber.max = Math.max(0.1, total);
  scrubber.value = curr;
  $('timecodeDisplay').textContent = `${formatClock(curr)} / ${formatClock(total)}`;
}

// --- Hybrid Local + Cloud Project Persistence ---
function buildSerializableProject() {
  syncProjectInputsFromForm();
  const serializable = JSON.parse(JSON.stringify(state.project));
  serializable.scenes = serializable.scenes.map(s => ({
    ...s,
    mediaUrl: s.mediaUrl?.startsWith('blob:') ? '' : s.mediaUrl,
    audioUrl: s.audioUrl?.startsWith('blob:') ? '' : s.audioUrl,
  }));
  if (serializable.customBgmUrl?.startsWith('blob:')) serializable.customBgmUrl = '';
  if (serializable.thumbnail?.bgImageUrl?.startsWith('blob:')) serializable.thumbnail.bgImageUrl = '';
  serializable.updatedAt = new Date().toISOString();
  return serializable;
}

async function saveCurrentProject() {
  const serializable = buildSerializableProject();
  saveCloudProject(serializable);

  if (state.serverOnline && state.runtimeMode === 'local') {
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(serializable),
    });
    if (res.ok) {
      toast(`Proyek "${state.project.name}" tersimpan di harddisk (projects/) & Cloud Browser!`);
      loadSavedProjectsList();
      return;
    }
  }
  toast(`Proyek "${state.project.name}" tersimpan di Cloud Browser Storage!`);
  loadSavedProjectsList();
}

async function loadSavedProjectsList() {
  const wrap = $('savedProjectsList');
  let list = getCloudProjects();

  if (state.serverOnline && state.runtimeMode === 'local') {
    try {
      const res = await fetch('/api/projects');
      if (res.ok) {
        const data = await res.json();
        const diskProjects = data.projects || [];
        const map = new Map();
        for (const p of [...diskProjects, ...list]) {
          if (p?.id && !map.has(p.id)) map.set(p.id, p);
        }
        list = Array.from(map.values());
      }
    } catch {}
  }

  if (list.length === 0) {
    wrap.innerHTML = '<div class="empty-state-sm">Belum ada proyek tersimpan. Klik "💾 Simpan" di atas.</div>';
    return;
  }

  wrap.innerHTML = list.map(p => `
    <div class="project-list-item">
      <div>
        <strong>${p.name || p.id}</strong>
        <div class="hint-text">${(p.scenes || []).length} scenes • ${p.marketCode || 'US'} • ${(p.language || 'en').toUpperCase()}</div>
      </div>
      <div class="btn-row">
        <button class="btn btn-secondary btn-sm btn-load-proj" data-id="${p.id}">Buka</button>
        <button class="btn btn-danger btn-sm btn-del-proj" data-id="${p.id}">Hapus</button>
      </div>
    </div>
  `).join('');

  wrap.querySelectorAll('.btn-load-proj').forEach(btn => btn.addEventListener('click', () => {
    const found = list.find(x => x.id === btn.dataset.id);
    if (found) {
      state.project = { ...createEmptyProject(), ...found };
      renderAllViews();
      toast(`Proyek "${state.project.name}" dimuat!`);
      switchTab('script');
    }
  }));

  wrap.querySelectorAll('.btn-del-proj').forEach(btn => btn.addEventListener('click', async () => {
    const id = btn.dataset.id;
    deleteCloudProject(id);
    if (state.serverOnline && state.runtimeMode === 'local') {
      await fetch(`/api/projects?id=${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
    }
    loadSavedProjectsList();
    toast('Proyek dihapus.');
  }));
}

let currentReviewFolder = '';

async function openExportsFolderInOS(folder = '') {
  if (!state.serverOnline || state.runtimeMode !== 'local') {
    toast('Buka Folder hanya tersedia di Mode PC Lokal (di Cloud file langsung di-download).');
    return;
  }
  try {
    const res = await fetch(`/api/exports/open?folder=${encodeURIComponent(folder)}`, { method: 'POST' });
    const data = await res.json();
    if (data.ok) toast(`📂 Membuka folder: ${data.opened}`);
  } catch {
    toast('Gagal membuka Windows Explorer.');
  }
}

function openMediaReviewModal(file) {
  videoEngine.pause();
  pauseAllDomMedia();
  currentReviewFolder = file.folder || '';
  $('reviewModalTitle').textContent = `🎬 Review: ${file.name}`;
  $('reviewModalPath').textContent = file.fullPath || file.url;
  $('btnReviewDownload').href = file.url;
  $('btnReviewDownload').download = file.name;

  const ext = (file.name || '').split('.').pop().toLowerCase();
  const stage = $('reviewModalStage');
  if (['webm', 'mp4', 'mov'].includes(ext)) {
    stage.innerHTML = `<video id="activeReviewMedia" src="${file.url}" controls autoplay playsinline></video>`;
  } else if (['wav', 'mp3', 'ogg', 'm4a'].includes(ext)) {
    stage.innerHTML = `<div style="width:100%;text-align:center;padding:24px 10px;"><div style="font-size:42px;margin-bottom:12px;">🎧</div><audio id="activeReviewMedia" src="${file.url}" controls autoplay></audio></div>`;
  } else if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
    stage.innerHTML = `<img src="${file.url}" alt="${file.name}" />`;
  } else {
    stage.innerHTML = `<div class="empty-state-sm">File dokumen (${ext.toUpperCase()}) siap di-download atau dibuka di folder lokal.</div>`;
  }

  $('mediaReviewModal').classList.remove('hidden');
}

function closeMediaReviewModal() {
  const media = $('activeReviewMedia');
  if (media && typeof media.pause === 'function') {
    try { media.pause(); } catch {}
  }
  $('reviewModalStage').innerHTML = '';
  $('mediaReviewModal').classList.add('hidden');
}

function renderExportCardsInto(container, files, emptyMsg) {
  if (!container) return;
  if (files.length === 0) {
    container.innerHTML = `<div class="empty-state-sm">${emptyMsg}</div>`;
    return;
  }

  container.innerHTML = files.map((f, idx) => {
    const kb = (f.sizeBytes / 1024).toFixed(1);
    const sizeStr = f.sizeBytes > 1048576 ? `${(f.sizeBytes / 1048576).toFixed(2)} MB` : `${kb} KB`;
    const ext = (f.name || '').split('.').pop().toLowerCase();
    const isVideo = ['webm', 'mp4', 'mov'].includes(ext);
    const isAudio = ['wav', 'mp3', 'ogg'].includes(ext);
    const isImage = ['png', 'jpg', 'jpeg', 'webp'].includes(ext);
    const typeBadge = isVideo ? '🎥 VIDEO' : (isAudio ? '🎧 AUDIO' : (isImage ? '🖼️ THUMBNAIL' : '📄 FILE'));

    return `
      <div class="export-item">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <span class="badge badge-cyan">${typeBadge}</span>
          <small>${sizeStr}</small>
        </div>
        <strong>${f.name}</strong>
        <small>Folder: ${f.folder} • ${new Date(f.modified).toLocaleString('id-ID')}</small>
        <div class="btn-row" style="margin-top:6px;">
          ${(isVideo || isAudio || isImage) ? `<button class="btn btn-gold btn-sm btn-play-export" data-idx="${idx}">▶ Play Review</button>` : ''}
          <a class="btn btn-secondary btn-sm" href="${f.url}" download="${f.name}">⬇️ Download</a>
          <button class="btn btn-ghost btn-sm btn-open-export-dir" data-folder="${f.folder}">📂</button>
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('.btn-play-export').forEach(btn => btn.addEventListener('click', () => {
    const file = files[Number(btn.dataset.idx)];
    if (file) openMediaReviewModal(file);
  }));
  container.querySelectorAll('.btn-open-export-dir').forEach(btn => btn.addEventListener('click', () => {
    openExportsFolderInOS(btn.dataset.folder);
  }));
}

async function loadExportsLibrary() {
  const wrap = $('exportsLibraryList');
  const shelf = $('renderedVideosShelf');
  if (!state.serverOnline || state.runtimeMode !== 'local') {
    const msg = 'Di Mode Cloud Online, semua video, thumbnail, & subtitle langsung ter-download ke perangkat kamu secara instan!';
    if (wrap) wrap.innerHTML = `<div class="empty-state-sm">${msg}</div>`;
    if (shelf) shelf.innerHTML = `<div class="empty-state-sm">${msg}</div>`;
    return;
  }
  try {
    const res = await fetch('/api/exports');
    const data = await res.json();
    const files = data.files || [];
    if (data.exportsDir && $('exportsPathHint')) {
      $('exportsPathHint').textContent = `Lokasi simpan di PC kamu: ${data.exportsDir}`;
    }
    renderExportCardsInto(wrap, files, 'Belum ada file di folder exports/. Render video atau simpan paket SEO untuk mengisi arsip ini.');
    const mediaFiles = files.filter(f => /\.(webm|mp4|wav|mp3|png)$/i.test(f.name));
    renderExportCardsInto(shelf, mediaFiles, 'Belum ada video/audio hasil render di folder exports/. Klik tombol Render di atas untuk membuat video pertamamu!');
  } catch {
    if (wrap) wrap.innerHTML = '<div class="empty-state-sm">Gagal membaca folder exports/.</div>';
  }
}

// --- Bind All Events ---
function bindAllEvents() {
  document.querySelectorAll('.nav-item, .mob-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // PWA Install Handler for Android & iPhone
  let deferredPwaPrompt = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPwaPrompt = e;
  });
  if ($('btnInstallPwa')) {
    $('btnInstallPwa').addEventListener('click', async () => {
      if (deferredPwaPrompt) {
        deferredPwaPrompt.prompt();
        const choice = await deferredPwaPrompt.userChoice;
        if (choice?.outcome === 'accepted') toast('📲 APEX Studio berhasil diinstall di perangkat!');
        deferredPwaPrompt = null;
      } else {
        toast('📲 Di HP: buka link Netlify pakai Chrome/Safari → menu ⋮ / Share → pilih "Add to Home Screen / Tambahkan ke Layar Utama"!');
      }
    });
  }

  // Register Service Worker for PWA installability
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  $('projectTitleInput').addEventListener('input', e => {
    state.project.name = e.target.value;
    $('sidebarProjectName').textContent = e.target.value || 'Untitled';
  });
  $('btnNewProject').addEventListener('click', () => {
    videoEngine.pause();
    state.project = createEmptyProject();
    runGenerateBlueprint();
  });
  $('btnSaveProject').addEventListener('click', saveCurrentProject);
  $('btnQuickAutopilot').addEventListener('click', runFullAutopilot);

  // Tab 1: Radar + Competitor
  $('btnRunAutopilotHero').addEventListener('click', runFullAutopilot);
  $('btnGenerateScriptOnly').addEventListener('click', async () => {
    await runGenerateBlueprint();
    switchTab('script');
  });

  $('nicheSelect').addEventListener('change', e => { state.project.nicheId = e.target.value; updateMonetizationCalc(); });
  $('marketSelect').addEventListener('change', e => { state.project.marketCode = e.target.value; updateMonetizationCalc(); });
  $('calcLongSlider').addEventListener('input', updateMonetizationCalc);
  $('calcShortSlider').addEventListener('input', updateMonetizationCalc);

  $('btnScanTrends').addEventListener('click', async () => {
    const q = $('trendQueryInput').value.trim();
    if (!q) return;
    $('trendResults').innerHTML = '<div class="empty-state-sm">⏳ Menarik data pencarian asli dari YouTube luar negeri...</div>';
    try {
      const data = await fetchOverseasTrends(q, $('marketSelect').value);
      const list = data.all || [];
      if (list.length === 0) {
        $('trendResults').innerHTML = '<div class="empty-state-sm">Tidak ada saran ditemukan. Coba kata kunci bahasa Inggris lainnya.</div>';
        return;
      }
      $('trendResults').innerHTML = list.slice(0, 20).map(item => `
        <button class="trend-chip" data-q="${item.replace(/"/g, '&quot;')}">🔥 ${item}</button>
      `).join('');
      $('trendResults').querySelectorAll('.trend-chip').forEach(chip => {
        chip.addEventListener('click', () => {
          const val = chip.dataset.q.replace(/\b\w/g, c => c.toUpperCase());
          $('topicInput').value = val;
          state.project.topic = val;
          state.project.name = val.slice(0, 44);
          $('projectTitleInput').value = state.project.name;
          toast(`Tren "${val}" dipilih sebagai topik konten!`);
        });
      });
    } catch (err) {
      $('trendResults').innerHTML = `<div class="empty-state-sm">Gagal menarik tren live (${err.message}).</div>`;
    }
  });

  $('btnAnalyzeCompetitor').addEventListener('click', async () => {
    const url = $('competitorUrlInput').value.trim();
    if (!url) { toast('Tempel link video YouTube kompetitor dulu!'); return; }
    $('competitorResultBox').innerHTML = '<div class="empty-state-sm">⏳ Membedah metadata, formula judul & sudut viral kompetitor...</div>';
    try {
      const audit = await analyzeCompetitorVideo(url, state.settings);
      state.lastCompetitor = audit;
      $('competitorResultBox').innerHTML = `
        <div class="competitor-result">
          <img src="${audit.meta.thumbnailUrl}" alt="Competitor Thumbnail" />
          <div>
            <span class="badge badge-gold">${audit.meta.isShort ? 'SHORTS 9:16' : 'LONG-FORM 16:9'}</span>
            <strong style="display:block;margin-top:6px;font-size:13.5px;">${audit.meta.title}</strong>
            <div class="hint-text">Channel: ${audit.meta.authorName}</div>
            <div style="font-size:12px;margin-top:6px;color:#67e8f9;">🎯 <strong>Formula Viral:</strong> ${audit.detectedFormula}</div>
            <div style="font-size:12px;margin-top:4px;color:#cbd5e1;">💡 ${audit.recommendedAngle}</div>
            <button class="btn btn-primary btn-sm" id="btnCloneCompetitor" style="margin-top:8px;">⚡ Kloning & Upgrade Jadi Blueprint Baru</button>
          </div>
        </div>
      `;
      $('btnCloneCompetitor').addEventListener('click', async () => {
        state.project.topic = audit.counterTopic;
        state.project.name = audit.counterTopic.slice(0, 44);
        state.project.format = audit.estimatedFormat;
        $('topicInput').value = state.project.topic;
        $('projectTitleInput').value = state.project.name;
        $('formatSelect').value = state.project.format;
        await runFullAutopilot();
      });
    } catch (err) {
      $('competitorResultBox').innerHTML = `<div class="empty-state-sm">Gagal membaca video kompetitor: ${err.message}</div>`;
    }
  });

  // Tab 2: Script & B-Roll
  $('btnAddScene').addEventListener('click', () => {
    const n = state.project.scenes.length + 1;
    state.project.scenes.push({
      id: `scene_${Date.now()}`,
      label: `0${n} • NEW SCENE`,
      headline: 'KEY TAKEAWAY',
      narration: 'Here is another crucial insight that keeps overseas audiences watching until the final second.',
      visualPrompt: 'photorealistic cinematic studio lighting documentary',
      stockKeyword: 'modern studio workspace',
      motion: 'zoom-in',
      accentColor: '#06b6d4',
      duration: 6,
      mediaUrl: '',
      mediaType: 'procedural',
      audioUrl: '',
      audioDuration: 0,
      includeInShorts: false,
    });
    renderAllViews();
  });

  $('btnAutoPickShorts').addEventListener('click', () => {
    const total = state.project.scenes.length;
    state.project.scenes.forEach((s, idx) => {
      s.includeInShorts = idx === 0 || idx === Math.min(2, total - 1) || idx === Math.min(4, total - 1) || idx === total - 1;
    });
    renderAllViews();
    toast('Klip retensi tertinggi otomatis ditandai untuk Shorts / TikTok / Reels (9:16)!');
  });

  $('btnFetchAllVisuals').addEventListener('click', async () => {
    const total = state.project.scenes.length;
    for (let i = 0; i < total; i++) {
      showAutopilot(`Mengambil Video B-Roll / Cinema Visual ${i + 1}/${total}...`, state.project.scenes[i].stockKeyword, Math.round(((i + 1) / total) * 100));
      const vis = await fetchSceneVisual(state.project.scenes[i], state.settings, state.project.format);
      if (vis.url) {
        state.project.scenes[i].mediaUrl = vis.url;
        state.project.scenes[i].mediaType = vis.type;
        if (i === 0 && vis.type === 'image') state.project.thumbnail.bgImageUrl = vis.url;
      }
    }
    hideAutopilot();
    renderAllViews();
    videoEngine.loadProject(state.project, state.videoMode);
    toast('Semua visual B-roll scene berhasil diperbarui!');
  });

  // Tab 3: Audio, Dubbing & BGM
  $('ttsProviderSelect').addEventListener('change', e => {
    state.settings.ttsProvider = e.target.value;
    populateVoiceDropdown();
    saveSettingsToStorage();
  });
  $('voiceSelect').addEventListener('change', e => {
    const p = state.settings.ttsProvider;
    if (p === 'elevenlabs') state.settings.elevenLabsVoice = e.target.value;
    else if (p === 'openai') state.settings.openaiVoice = e.target.value;
    else if (p === 'multilang') state.project.language = e.target.value;
    else state.settings.localVoice = e.target.value;
    saveSettingsToStorage();
  });
  $('voiceSpeedSlider').addEventListener('input', e => {
    state.settings.voiceSpeed = Number(e.target.value);
    $('voiceSpeedLabel').textContent = `${state.settings.voiceSpeed.toFixed(2)}x`;
    saveSettingsToStorage();
  });

  $('btnTestVoice').addEventListener('click', async () => {
    try {
      videoEngine.pause();
      pauseAllDomMedia();
      if (activeTestAudio) {
        try { activeTestAudio.pause(); } catch {}
      }
      toast('Mensintesis sampel suara...');
      const sample = await synthesizeVoiceover('Welcome to APEX Content Engine. This broadcast voice is engineered for global monetization.', state.settings, state.project.language);
      activeTestAudio = new Audio(sample.url);
      activeTestAudio.play();
    } catch (err) {
      toast(`Tes suara gagal: ${err.message}`);
    }
  });

  async function handleExportMasterWav() {
    try {
      toast('Merender Master Audio Studio (.WAV) offline...');
      const wavBlob = await videoEngine.exportMasterAudioWav(state.videoMode);
      const slug = sanitizeSlug(state.project.name);
      const fname = `${slug}_${state.project.language}_master_audio.wav`;
      const saved = await saveBlobToDisk(slug, fname, wavBlob);
      downloadBlob(wavBlob, fname);
      toast(saved ? `🎧 Master Audio tersimpan di exports/${slug}/ & diunduh!` : '🎧 Master Audio Studio (.WAV) berhasil diunduh!');
      loadExportsLibrary();
    } catch (err) {
      toast(`Gagal export Master Audio: ${err.message}`);
    }
  }
  $('btnExportMasterWavAudio').addEventListener('click', handleExportMasterWav);
  $('btnExportMasterWav').addEventListener('click', handleExportMasterWav);

  // Prevent canvas preview & rendered <video> player from ever playing simultaneously
  $('renderedVideoPreview').addEventListener('play', () => {
    videoEngine.pause();
    $('btnPlayPause').textContent = '▶ Play Preview';
  });

  $('btnGenerateAllVoices').addEventListener('click', async () => {
    const scenes = state.project.scenes;
    const wrap = $('voiceProgressWrap');
    wrap.classList.remove('hidden');
    for (let i = 0; i < scenes.length; i++) {
      const pct = Math.round(((i + 1) / scenes.length) * 100);
      $('voiceProgressFill').style.width = `${pct}%`;
      $('voiceProgressText').textContent = `Merekam Scene ${i + 1} / ${scenes.length}...`;
      try {
        const res = await synthesizeVoiceover(scenes[i].narration, state.settings, state.project.language);
        scenes[i].audioUrl = res.url;
        scenes[i].audioDuration = res.duration;
        scenes[i].duration = res.duration;
        scenes[i].audioProvider = res.provider;
      } catch (err) {
        toast(`Scene ${i + 1} error: ${err.message}`);
      }
    }
    wrap.classList.add('hidden');
    rebuildChaptersInDescription();
    renderAllViews();
    videoEngine.loadProject(state.project, state.videoMode);
    toast('🎙️ Semua voiceover scene selesai & otomatis tersinkronisasi!');
  });

  $('btnTranslateAndDub').addEventListener('click', runMultiLanguageDubbing);

  $('bgmStyleSelect').addEventListener('change', e => { state.project.bgmStyle = e.target.value; renderVideoSummary(); });
  $('bgmVolumeSlider').addEventListener('input', e => {
    state.project.bgmVolume = Number(e.target.value);
    $('bgmVolumeLabel').textContent = `${Math.round(state.project.bgmVolume * 100)}%`;
  });
  $('chkEnableSfxAudio').addEventListener('change', e => {
    state.project.enableSfx = e.target.checked;
    $('chkEnableSfx').checked = e.target.checked;
    renderVideoSummary();
  });
  $('customBgmInput').addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (!file) return;
    state.project.customBgmUrl = URL.createObjectURL(file);
    $('customBgmStatus').textContent = `Custom BGM aktif: ${file.name}`;
    toast(`Musik latar "${file.name}" siap dipakai!`);
  });
  $('btnClearCustomBgm').addEventListener('click', () => {
    state.project.customBgmUrl = '';
    $('customBgmInput').value = '';
    $('customBgmStatus').textContent = 'Menggunakan Procedural BGM Bebas Copyright';
  });

  // Tab 4: Subtitles
  $('subtitleStyleSelect').addEventListener('change', e => { state.project.subtitle.style = e.target.value; renderVideoSummary(); });
  $('subtitleColorInput').addEventListener('input', e => { state.project.subtitle.highlightColor = e.target.value; });
  $('wordsPerChunkSlider').addEventListener('input', e => {
    state.project.subtitle.wordsPerChunk = Number(e.target.value);
    $('wordsPerChunkLabel').textContent = `${state.project.subtitle.wordsPerChunk} kata`;
    renderSubtitlesPreview();
  });
  $('subScaleSlider').addEventListener('input', e => {
    state.project.subtitle.fontScale = Number(e.target.value);
    $('subScaleLabel').textContent = `${Math.round(state.project.subtitle.fontScale * 100)}%`;
  });
  $('subPosSlider').addEventListener('input', e => {
    state.project.subtitle.verticalPosition = Number(e.target.value);
    $('subPosLabel').textContent = `${Math.round(state.project.subtitle.verticalPosition * 100)}%`;
  });

  $('btnDownloadSrt').addEventListener('click', () => {
    const cues = buildTimedSubtitles(state.project.scenes, state.project.subtitle.wordsPerChunk);
    downloadBlob(new Blob([exportSRT(cues)], { type: 'text/plain;charset=utf-8' }), `${sanitizeSlug(state.project.name)}_${state.project.language}.srt`);
  });
  $('btnDownloadVtt').addEventListener('click', () => {
    const cues = buildTimedSubtitles(state.project.scenes, state.project.subtitle.wordsPerChunk);
    downloadBlob(new Blob([exportVTT(cues)], { type: 'text/vtt;charset=utf-8' }), `${sanitizeSlug(state.project.name)}_${state.project.language}.vtt`);
  });
  $('btnSaveSubtitlesLocal').addEventListener('click', async () => {
    const cues = buildTimedSubtitles(state.project.scenes, state.project.subtitle.wordsPerChunk);
    const folder = sanitizeSlug(state.project.name);
    const saved = await saveBlobToDisk(folder, `${folder}_${state.project.language}.srt`, exportSRT(cues));
    await saveBlobToDisk(folder, `${folder}_${state.project.language}.vtt`, exportVTT(cues));
    if (saved) {
      toast(`Subtitle .SRT & .VTT tersimpan di exports/${folder}/`);
      loadExportsLibrary();
    } else {
      downloadBlob(new Blob([exportSRT(cues)], { type: 'text/plain;charset=utf-8' }), `${folder}_${state.project.language}.srt`);
      toast('Mode Cloud: Subtitle langsung ter-download!');
    }
  });

  // Tab 5: Cinema Video Studio & Render
  videoEngine.onTimeUpdate = (curr, total) => updateTimelineUI(curr, total);
  videoEngine.onPlaybackEnd = () => { $('btnPlayPause').textContent = '▶ Play Preview'; };

  $('btnModeLong').addEventListener('click', async () => {
    state.videoMode = 'full';
    $('btnModeLong').classList.add('active');
    $('btnModeShorts').classList.remove('active');
    videoEngine.pause();
    $('btnPlayPause').textContent = '▶ Play Preview';
    await videoEngine.loadProject(state.project, 'full');
    updateTimelineUI(0, videoEngine.totalDuration);
  });

  $('btnModeShorts').addEventListener('click', async () => {
    state.videoMode = 'shorts';
    $('btnModeShorts').classList.add('active');
    $('btnModeLong').classList.remove('active');
    videoEngine.pause();
    $('btnPlayPause').textContent = '▶ Play Preview';
    await videoEngine.loadProject(state.project, 'shorts');
    updateTimelineUI(0, videoEngine.totalDuration);
  });

  $('colorGradeSelect').addEventListener('change', e => {
    state.project.colorGrade = e.target.value;
    videoEngine.renderFrame(videoEngine.currentTime);
    renderVideoSummary();
  });
  $('renderQualitySelect').addEventListener('change', async e => {
    state.project.renderQuality = e.target.value;
    await videoEngine.loadProject(state.project, state.videoMode);
  });
  $('chkShowHeadlines').addEventListener('change', e => { state.project.showHeadlines = e.target.checked; videoEngine.renderFrame(videoEngine.currentTime); });
  $('chkShowWaveform').addEventListener('change', e => { state.project.showWaveform = e.target.checked; videoEngine.renderFrame(videoEngine.currentTime); });
  $('chkFilmGrain').addEventListener('change', e => { state.project.filmGrain = e.target.checked; videoEngine.renderFrame(videoEngine.currentTime); });
  $('chkCinemaBars').addEventListener('change', e => { state.project.cinemaBars = e.target.checked; videoEngine.renderFrame(videoEngine.currentTime); });
  $('chkEnableSfx').addEventListener('change', e => {
    state.project.enableSfx = e.target.checked;
    $('chkEnableSfxAudio').checked = e.target.checked;
    renderVideoSummary();
  });
  $('chkMonetizationShield').addEventListener('change', e => {
    state.project.monetizationShield = e.target.checked;
    videoEngine.renderFrame(videoEngine.currentTime);
    renderVideoSummary();
  });
  $('channelHandleInput').addEventListener('input', e => {
    state.project.channelHandle = e.target.value;
    videoEngine.renderFrame(videoEngine.currentTime);
    renderVideoSummary();
  });
  $('btnAutoSanitizeMonetization').addEventListener('click', () => {
    const res = sanitizeProjectForMonetization(state.project);
    renderAllViews();
    videoEngine.loadProject(state.project, state.videoMode);
    toast(res.fixesCount > 0
      ? `🛡️ ${res.fixesCount} poin risiko dibersihkan & Filter Anti-Tolak Monetisasi aktif penuh!`
      : '🛡️ Proyek sudah 100% aman & Filter Anti-Tolak Monetisasi aktif penuh!');
  });
  $('btnRefreshPreview').addEventListener('click', async () => {
    await videoEngine.loadProject(state.project, state.videoMode);
    toast('Canvas cinema preview diperbarui.');
  });

  $('btnPlayPause').addEventListener('click', async () => {
    if (videoEngine.isPlaying || videoEngine.isLoadingPlay) {
      videoEngine.pause();
      $('btnPlayPause').textContent = '▶ Play Preview';
    } else {
      $('btnPlayPause').textContent = '⏳ Sinkronisasi...';
      await videoEngine.loadProject(state.project, state.videoMode);
      await videoEngine.play();
      $('btnPlayPause').textContent = videoEngine.isPlaying ? '⏸ Pause' : '▶ Play Preview';
    }
  });

  // Global single-audio exclusivity: playing any <audio>/<video> pauses all other tracks & canvas preview
  document.addEventListener('play', (e) => {
    const target = e.target;
    if (target instanceof HTMLMediaElement && !target.muted) {
      videoEngine.pause();
      $('btnPlayPause').textContent = '▶ Play Preview';
      document.querySelectorAll('audio, video').forEach(el => {
        if (el !== target && !el.muted) {
          try { el.pause(); } catch {}
        }
      });
    }
  }, true);

  $('timelineScrubber').addEventListener('input', e => { videoEngine.seek(Number(e.target.value)); });

  async function executeRender(mode) {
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
      const filename = `${slug}_${state.project.language}_${mode === 'shorts' ? 'shorts_9x16' : 'long_16x9'}.${result.ext}`;
      const thumbFilename = `${slug}_thumbnail.png`;
      const srtFilename = `${slug}_${state.project.language}.srt`;
      const vttFilename = `${slug}_${state.project.language}.vtt`;
      const manifestFilename = `${slug}_${mode}_upload_manifest.json`;

      const videoUrl = URL.createObjectURL(result.blob);
      $('renderedVideoPreview').src = videoUrl;
      $('btnDownloadRenderedVideo').href = videoUrl;
      $('btnDownloadRenderedVideo').download = filename;

      // 1. Save Video + Auto-Bundle Thumbnail PNG + Subtitles SRT/VTT + Upload Manifest JSON!
      const saved = await saveBlobToDisk(slug, filename, result.blob);
      const cues = buildTimedSubtitles(videoEngine.activeScenes, state.project.subtitle.wordsPerChunk);
      await saveBlobToDisk(slug, srtFilename, exportSRT(cues));
      await saveBlobToDisk(slug, vttFilename, exportVTT(cues));

      await refreshThumbnail();
      await new Promise(resolve => {
        $('thumbnailCanvas').toBlob(async blob => {
          if (blob) await saveBlobToDisk(slug, thumbFilename, blob);
          resolve();
        }, 'image/png');
      });

      // 2. Auto-Assign Next Golden Prime Time Slot & Add to Auto-Upload Queue!
      const { entry } = addUploadReadyBundleToQueue(state.project, {
        mode,
        folder: slug,
        videoFilename: filename,
        thumbnailFilename: thumbFilename,
        srtFilename,
        stage: 'ready_to_upload',
      });

      const uploadManifest = {
        readyForUpload: true,
        mode,
        autoAdaptedDurationSec: videoEngine.totalDuration,
        goldenPrimeTime: {
          market: entry.market,
          dateWIB: entry.dateStr,
          timeWIB: entry.timeWib,
          publishAtUTC: entry.publishAtIso,
        },
        files: {
          video: filename,
          thumbnail: thumbFilename,
          srt: srtFilename,
          vtt: vttFilename,
        },
        youtubeSnippet: {
          title: entry.title,
          description: entry.description,
          tags: entry.tags,
          defaultLanguage: entry.language,
          pinnedComment: state.project.seo?.pinnedComment || '',
          shortsCaption: state.project.seo?.shortsCaption || '',
        },
      };
      await saveBlobToDisk(slug, manifestFilename, JSON.stringify(uploadManifest, null, 2));

      state.lastRenderedBundle = entry;
      $('renderGoldenTimeInfo').innerHTML = `⏰ <strong>Siap Auto-Upload di Waktu Emas (${entry.market}):</strong> ${entry.dateStr} • ${entry.timeWib} • Durasi: <strong>${videoEngine.totalDuration.toFixed(1)}s</strong>`;
      $('savedDiskBadge').textContent = saved
        ? `📂 Paket Lengkap Tersimpan: ${saved.path} (+ Thumbnail PNG, SRT/VTT & Manifest SEO)`
        : 'Paket Siap Download & Upload';
      $('btnOpenExportsFromRender').dataset.folder = slug;
      $('renderOutputBox').classList.remove('hidden');

      renderScheduleQueue();
      renderVideoSummary();
      loadExportsLibrary();
      toast(`✅ Paket Siap Upload (${label}, ${videoEngine.totalDuration.toFixed(1)}s) & Jadwal Waktu Emas berhasil dibuat!`);

      // 3. Auto-Upload Hands-Free right after render if user toggled it ON & YouTube connected!
      if ($('chkAutoUploadAfterRender')?.checked) {
        if (state.youtube.connected) {
          await uploadQueueItemToYouTube(entry.id);
        } else {
          toast('💡 Mode Auto-Upload aktif, tapi YouTube belum terhubung. Hubungkan di Tab 7 agar langsung upload otomatis!');
        }
      }
    } catch (err) {
      toast(`Render gagal: ${err.message}`);
    } finally {
      $('renderProgressCard').classList.add('hidden');
      $('btnRenderLong').disabled = false;
      $('btnRenderShorts').disabled = false;
    }
  }

  $('btnRenderLong').addEventListener('click', () => executeRender('full'));
  $('btnRenderShorts').addEventListener('click', () => executeRender('shorts'));

  // Tab 6: SEO & Thumbnail
  $('selectedTitleInput').addEventListener('input', e => { state.project.seo.selectedTitle = e.target.value; renderAlgorithmScore(); });
  $('seoDescriptionInput').addEventListener('input', e => { state.project.seo.description = e.target.value; });
  $('seoTagsInput').addEventListener('input', e => { state.project.seo.tags = e.target.value.split(',').map(x => x.trim()).filter(Boolean); });
  $('pinnedCommentInput').addEventListener('input', e => { state.project.seo.pinnedComment = e.target.value; });
  $('shortsCaptionInput').addEventListener('input', e => { state.project.seo.shortsCaption = e.target.value; });
  $('btnRebuildChapters').addEventListener('click', () => { rebuildChaptersInDescription(); toast('Timestamps chapter diperbarui!'); });

  document.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      navigator.clipboard.writeText($(btn.dataset.copy).value);
      toast('Berhasil disalin ke clipboard!');
    });
  });

  $('thumbPresetSelect').addEventListener('change', e => { state.project.thumbnail.preset = e.target.value; refreshThumbnail(); });
  $('thumbBadgeInput').addEventListener('input', e => { state.project.thumbnail.badge = e.target.value; refreshThumbnail(); });
  $('thumbHeadlineInput').addEventListener('input', e => { state.project.thumbnail.headline = e.target.value; refreshThumbnail(); });
  $('thumbSubtextInput').addEventListener('input', e => { state.project.thumbnail.subtext = e.target.value; refreshThumbnail(); });
  $('thumbBgUpload').addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (!file) return;
    state.project.thumbnail.bgImageUrl = URL.createObjectURL(file);
    refreshThumbnail();
  });
  $('btnUseScene1Thumb').addEventListener('click', () => {
    const s0 = state.project.scenes[0];
    if (s0?.mediaUrl && s0.mediaType !== 'video') {
      state.project.thumbnail.bgImageUrl = s0.mediaUrl;
      refreshThumbnail();
      toast('Background Scene #1 dipakai untuk Thumbnail.');
    } else {
      toast('Scene #1 memakai video/procedural. Upload foto background khusus untuk Thumbnail.');
    }
  });

  $('btnDownloadThumb').addEventListener('click', () => {
    $('thumbnailCanvas').toBlob(blob => downloadBlob(blob, `${sanitizeSlug(state.project.name)}_thumbnail.png`), 'image/png');
  });

  $('btnSaveThumbDisk').addEventListener('click', () => {
    $('thumbnailCanvas').toBlob(async blob => {
      const slug = sanitizeSlug(state.project.name);
      const saved = await saveBlobToDisk(slug, `${slug}_thumbnail.png`, blob);
      if (saved) { toast(`Thumbnail tersimpan di exports/${slug}/`); loadExportsLibrary(); }
      else { downloadBlob(blob, `${slug}_thumbnail.png`); toast('Mode Cloud: Thumbnail PNG langsung ter-download!'); }
    }, 'image/png');
  });

  $('btnExportFullPack').addEventListener('click', async () => {
    const slug = sanitizeSlug(state.project.name);
    const cues = buildTimedSubtitles(state.project.scenes, state.project.subtitle.wordsPerChunk);
    const seoMd = [
      `# ${state.project.seo.selectedTitle || state.project.name}`,
      '',
      `## Target Market & Strategy`,
      `- Market: ${state.project.marketCode} | Language: ${(state.project.language || 'en').toUpperCase()}`,
      `- Niche: ${state.project.nicheId}`,
      `- Audience: ${state.project.strategy?.targetAudience || 'Global'}`,
      '',
      `## YouTube Description`,
      state.project.seo.description || '',
      '',
      `## High-RPM Tags`,
      (state.project.seo.tags || []).join(', '),
      '',
      `## Pinned Comment`,
      state.project.seo.pinnedComment || '',
      '',
      `## Shorts / TikTok / Reels Caption`,
      state.project.seo.shortsCaption || '',
      '',
      `## Full Script`,
      ...state.project.scenes.map((s, i) => `### Scene ${i + 1}: ${s.label}\n**Headline:** ${s.headline}\n${s.narration}\n`),
    ].join('\n');

    const saved = await saveBlobToDisk(slug, `${slug}_SEO_AND_SCRIPT.md`, seoMd);
    if (saved) {
      await saveBlobToDisk(slug, `${slug}_subtitles.srt`, exportSRT(cues));
      await saveBlobToDisk(slug, `${slug}_subtitles.vtt`, exportVTT(cues));
      await new Promise(resolve => {
        $('thumbnailCanvas').toBlob(async blob => {
          await saveBlobToDisk(slug, `${slug}_thumbnail.png`, blob);
          resolve();
        }, 'image/png');
      });
      toast(`📦 Paket lengkap tersimpan di exports/${slug}/!`);
      loadExportsLibrary();
    } else {
      downloadBlob(new Blob([seoMd], { type: 'text/markdown;charset=utf-8' }), `${slug}_SEO_AND_SCRIPT.md`);
      downloadBlob(new Blob([exportSRT(cues)], { type: 'text/plain;charset=utf-8' }), `${slug}_subtitles.srt`);
      toast('Mode Cloud: File SEO & Subtitle langsung ter-download!');
    }
  });

  // Tab 7: Calendar, Golden Prime Time & YouTube Auto-Uploader
  $('btnAutoUploadLastRender').addEventListener('click', () => {
    if (!state.lastRenderedBundle) {
      toast('Render video terlebih dahulu!');
      return;
    }
    uploadQueueItemToYouTube(state.lastRenderedBundle.id);
  });

  $('btnConnectYouTube').addEventListener('click', async () => {
    const clientId = $('ytClientIdInput').value.trim();
    const clientSecret = $('ytClientSecretInput').value.trim();
    if (!clientId || !clientSecret) {
      toast('Isi Google OAuth Client ID dan Client Secret terlebih dahulu!');
      return;
    }
    try {
      const res = await fetch('/api/youtube/oauth/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, clientSecret }),
      });
      const data = await res.json();
      if (!res.ok || !data.authUrl) throw new Error(data.error || 'Gagal membuat OAuth URL');
      toast('Membuka halaman izin resmi Google YouTube OAuth...');
      window.open(data.authUrl, '_blank');
    } catch (err) {
      toast(`Error OAuth: ${err.message}`);
    }
  });

  $('btnDisconnectYouTube').addEventListener('click', async () => {
    await fetch('/api/youtube/disconnect', { method: 'POST' });
    await refreshYouTubeStatus();
    toast('Koneksi Channel YouTube diputuskan.');
  });

  $('btnBatchAutoUploadQueue').addEventListener('click', runBatchAutoUploadQueue);

  $('chkAutoUploadDaemon').addEventListener('change', e => {
    if (state.autoUploadDaemonTimer) {
      clearInterval(state.autoUploadDaemonTimer);
      state.autoUploadDaemonTimer = null;
    }
    if (e.target.checked) {
      toast('🤖 Auto-Upload Queue Worker AKTIF — mengecek antrean setiap 30 detik!');
      runBatchAutoUploadQueue();
      state.autoUploadDaemonTimer = setInterval(() => {
        if (state.youtube.connected) runBatchAutoUploadQueue();
      }, 30000);
    } else {
      toast('Auto-Upload Queue Worker dimatikan.');
    }
  });

  $('btnAddScheduleEntry').addEventListener('click', () => {
    addProjectToSchedule(state.project, {
      dateStr: $('schedDateInput').value,
      timeWib: $('schedTimeSelect').value,
      platform: $('schedPlatformSelect').value,
      stage: 'ready_to_upload',
      folder: state.lastRenderedBundle?.folder || '',
      videoFilename: state.lastRenderedBundle?.videoFilename || '',
      thumbnailFilename: state.lastRenderedBundle?.thumbnailFilename || '',
    });
    renderScheduleQueue();
    toast('Proyek ditambahkan ke Antrean Auto-Upload Waktu Emas!');
  });

  $('btnAutoWeeklyPlan').addEventListener('click', () => {
    generateAutoWeeklyPlan(state.project, state.lastRenderedBundle);
    renderScheduleQueue();
    toast('⚡ Paket rilis Multi-Platform otomatis dijadwalkan di Waktu Emas berurutan!');
  });

  $('btnExportScheduleCsv').addEventListener('click', () => {
    const items = loadScheduleQueue();
    if (items.length === 0) { toast('Jadwal masih kosong.'); return; }
    downloadBlob(new Blob([exportScheduleCSV(items)], { type: 'text/csv;charset=utf-8' }), 'apex_publishing_schedule.csv');
  });

  // Tab 8: Settings & Cloud Backup
  $('btnSaveSettings').addEventListener('click', () => {
    state.settings.aiProvider = $('cfgAiProvider').value;
    state.settings.aiModel = $('cfgAiModel').value.trim();
    state.settings.aiApiKey = $('cfgAiApiKey').value.trim();
    state.settings.elevenLabsApiKey = $('cfgElevenKey').value.trim();
    state.settings.openaiTtsApiKey = $('cfgOpenAiTtsKey').value.trim();
    state.settings.pexelsApiKey = $('cfgPexelsKey').value.trim();
    state.settings.pixabayApiKey = $('cfgPixabayKey').value.trim();
    state.settings.visualProvider = $('cfgVisualProvider').value;
    saveSettingsToStorage();
    $('settingsSavedMsg').textContent = '✅ Pengaturan API tersimpan!';
    toast('Pengaturan API & B-Roll berhasil disimpan!');
  });

  $('btnExportProjectJson').addEventListener('click', () => {
    const data = buildSerializableProject();
    downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `${sanitizeSlug(data.name)}.apex.json`);
    toast('Backup proyek .JSON diunduh!');
  });

  $('inputImportProjectJson').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      state.project = { ...createEmptyProject(), ...parsed };
      renderAllViews();
      toast(`Proyek "${state.project.name}" berhasil di-restore!`);
      switchTab('script');
    } catch {
      toast('File JSON tidak valid.');
    }
  });

  // Review Player & Open Exports Folder buttons
  $('btnPlayRenderedReview').addEventListener('click', () => {
    const v = $('renderedVideoPreview');
    if (v && v.src) {
      videoEngine.pause();
      pauseAllDomMedia();
      v.currentTime = 0;
      v.play().catch(() => {});
    }
  });
  $('btnOpenExportsFromRender').addEventListener('click', () => {
    openExportsFolderInOS($('btnOpenExportsFromRender').dataset.folder || '');
  });
  $('btnOpenExportsFolderTab5').addEventListener('click', () => openExportsFolderInOS(''));
  $('btnOpenExportsFolderTab8').addEventListener('click', () => openExportsFolderInOS(''));
  $('btnRefreshRenderedList').addEventListener('click', loadExportsLibrary);
  $('btnCloseReviewModal').addEventListener('click', closeMediaReviewModal);
  $('reviewModalBackdrop').addEventListener('click', closeMediaReviewModal);
  $('btnReviewOpenFolder').addEventListener('click', () => openExportsFolderInOS(currentReviewFolder));
  $('btnReviewReplay').addEventListener('click', () => {
    const media = $('activeReviewMedia');
    if (media && typeof media.play === 'function') {
      media.currentTime = 0;
      media.play().catch(() => {});
    }
  });

  $('btnReloadProjects').addEventListener('click', loadSavedProjectsList);
  $('btnReloadExports').addEventListener('click', loadExportsLibrary);
}

// --- Bootstrap ---
async function init() {
  populateStaticDropdowns();
  hydrateSettingsUI();
  bindAllEvents();
  await checkServerHealth();
  await runGenerateBlueprint();
}

init();
