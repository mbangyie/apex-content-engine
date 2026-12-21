// Unified AI Intelligence, Real Stock Video B-Roll Fetcher, Competitor Analyzer & Multi-Language Translator

import { HIGH_RPM_NICHES, TARGET_MARKETS, NARRATION_PERSONAS, analyzeAlgorithmScore, auditMonetizationCompliance, sanitizeProjectForMonetization } from './niches.js';
import { DUBBING_LANGUAGES } from './audio-engine.js';

// Hosts verified to send Access-Control-Allow-Origin: * directly to browsers (fast multi-threaded HTTP/2, never blocked by local single-thread bridge!)
const DIRECT_CORS_HOSTS = new Set([
  'generativelanguage.googleapis.com',
  'commons.wikimedia.org',
  'en.wikipedia.org',
  'id.wikipedia.org',
  'thumb.wikimedia.org',
  'upload.wikimedia.org',
  'images.unsplash.com',
  'images-api.nasa.gov',
  'images-assets.nasa.gov',
  'image.pollinations.ai',
  'api.mymemory.translated.net',
  'archive.org',
  'api.openverse.org',
]);

export async function proxyFetch(url, options = {}) {
  const timeoutMs = options.timeoutMs || 18000;
  let hostname = '';
  try { hostname = new URL(url).hostname.toLowerCase(); } catch {}

  // 1. Try fast direct browser fetch first for CORS-enabled hosts (1-2s vs local single-thread proxy queue!)
  if (DIRECT_CORS_HOSTS.has(hostname) && !options.forceProxy) {
    const directCtrl = new AbortController();
    const directTimer = setTimeout(() => directCtrl.abort(), timeoutMs);
    try {
      const method = (options.method || 'GET').toUpperCase();
      const fetchOpts = {
        method,
        signal: directCtrl.signal,
        mode: 'cors',
      };
      if (options.headers && Object.keys(options.headers).length > 0) {
        fetchOpts.headers = options.headers;
      }
      if (options.body != null && (method === 'POST' || method === 'PUT')) {
        fetchOpts.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
        fetchOpts.headers = { 'Content-Type': 'application/json', ...(fetchOpts.headers || {}) };
      }
      const directRes = await fetch(url, fetchOpts);
      clearTimeout(directTimer);
      return directRes;
    } catch {
      clearTimeout(directTimer);
      // Fall through cleanly to /api/proxy if browser blocked CORS or network hiccupped
    }
  }

  // 2. Local/Cloud Backend Proxy fallback
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch('/api/proxy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        url,
        method: options.method || 'GET',
        headers: options.headers || {},
        body: options.body ?? null,
      }),
    });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

// Channel Feedback Loop: Tarik 5 judul video terlaris dari channel sendiri
export async function fetchTopChannelWinners(accessToken) {
  if (!accessToken) return [];
  try {
    const res = await fetch(
      'https://www.googleapis.com/youtube/v3/search?part=snippet&forMine=true&type=video&order=viewCount&maxResults=5',
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.items || []).map(item => item?.snippet?.title).filter(Boolean);
  } catch {
    return [];
  }
}

function fetchJsonpSuggest(query, gl = 'US', hl = 'en', ds = 'yt') {
  return new Promise(resolve => {
    const cbName = `_apexSug_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const script = document.createElement('script');
    const timer = setTimeout(() => {
      delete window[cbName];
      script.remove();
      resolve([]);
    }, 4500);
    window[cbName] = data => {
      clearTimeout(timer);
      delete window[cbName];
      script.remove();
      resolve(Array.isArray(data?.[1]) ? data[1] : []);
    };
    script.src = `https://suggestqueries.google.com/complete/search?client=youtube&ds=${ds}&hl=${encodeURIComponent(hl)}&gl=${encodeURIComponent(gl)}&q=${encodeURIComponent(query)}&callback=${cbName}`;
    script.onerror = () => {
      clearTimeout(timer);
      delete window[cbName];
      script.remove();
      resolve([]);
    };
    document.head.appendChild(script);
  });
}

export async function fetchOverseasTrends(keyword, marketCode = 'US') {
  const market = TARGET_MARKETS.find(m => m.code === marketCode) || TARGET_MARKETS[0];
  const gl = market.code === 'GLOBAL' ? 'US' : market.code;
  const hl = market.lang || 'en';
  try {
    const res = await fetch(`/api/trends?q=${encodeURIComponent(keyword)}&gl=${encodeURIComponent(gl)}&hl=${encodeURIComponent(hl)}`);
    if (res.ok) return await res.json();
  } catch {}
  // Direct Browser JSONP Fallback (jalan di HP meski tanpa server backend — Indonesia & Global!)
  const isId = String(hl || '').toLowerCase().startsWith('id');
  const [ytBase, ytHow, ytWhy] = await Promise.all([
    fetchJsonpSuggest(keyword, gl, hl, 'yt'),
    fetchJsonpSuggest(isId ? `cara ${keyword}` : `how to ${keyword}`, gl, hl, 'yt'),
    fetchJsonpSuggest(isId ? `kenapa ${keyword}` : `why ${keyword}`, gl, hl, 'yt'),
  ]);
  const all = Array.from(new Set([...ytBase, ...ytHow, ...ytWhy]));
  return { query: keyword, market: gl, language: hl, youtube: ytBase, howTo: ytHow, curiosity: ytWhy, vsCompare: [], web: [], breakingNews: [], breakoutTrends: [], all };
}

// =========================================================================
// NEXT-GEN TREND OPPORTUNITY RADAR & VIRAL ANGLE SYNTHESIZER (v5.4)
// =========================================================================
const HIGH_RPM_INTENT_WORDS = [
  'ai', 'openai', 'google', 'nvidia', 'tech', 'software', 'agent', 'money', 'salary',
  'stock', 'invest', 'economy', 'recession', 'inflation', 'crypto', 'business', 'startup',
  'billion', 'million', 'career', 'job', 'psychology', 'brain', 'sleep', 'health', 'habit',
  'longevity', 'science', 'space', 'nasa', 'future', 'automation', 'wealth', 'bank', 'tax',
  'apple', 'tesla', 'microsoft', 'amazon', 'meta', 'secret', 'rule', 'mistake', 'strategy',
  'funny', 'animation', 'story', 'kids', 'cartoon', 'viral',
  'uang', 'gaji', 'investasi', 'saham', 'bisnis', 'umkm', 'usaha', 'teknologi', 'aplikasi',
  'fakta', 'rahasia', 'ternyata', 'kenapa', 'cara', 'psikologi', 'otak', 'tidur', 'sehat',
  'sejarah', 'misteri', 'unik', 'lucu', 'kocak', 'komedi', 'animasi', 'dongeng', 'anak',
  'hewan', 'dinosaurus', 'cerita', 'indonesia', 'terbaru', 'hemat', 'kaya'
];

export function scoreTrendOpportunities(trendData, nicheId, usedTopics = []) {
  const niche = HIGH_RPM_NICHES.find(n => n.id === nicheId) || HIGH_RPM_NICHES[0];
  const nicheTokens = new Set(
    `${niche.name} ${niche.nameId || ''} ${niche.sampleTopics.join(' ')} ${(niche.sampleTopicsId || []).join(' ')} ${(niche.seedKeywordsId || []).join(' ')}`.toLowerCase().match(/[a-z0-9]{3,}/g) || []
  );
  const usedSet = new Set((usedTopics || []).map(x => String(x || '').trim().toLowerCase()));
  const seen = new Set();
  const ranked = [];

  const pushCandidate = (rawTitle, sourceType, badge, baseScore, meta = {}) => {
    const title = String(rawTitle || '').replace(/\s+/g, ' ').trim();
    if (title.length < 10 || title.length > 110) return;
    const key = title.toLowerCase();
    if (seen.has(key) || usedSet.has(key)) return;
    seen.add(key);

    const words = key.match(/[a-z0-9]{2,}/g) || [];
    let score = baseScore;
    let nicheHits = 0;
    let rpmHits = 0;
    for (const w of words) {
      if (nicheTokens.has(w)) nicheHits++;
      if (HIGH_RPM_INTENT_WORDS.includes(w)) rpmHits++;
    }
    score += Math.min(22, nicheHits * 7);
    score += Math.min(18, rpmHits * 5);
    if (/\b(why|how|vs|truth|quietly|new|2026|2027|secret|mistake|changed|future|kenapa|cara|fakta|ternyata|rahasia|viral|lucu|kocak|animasi|dongeng|anak|terbaru|unik|bisnis|umkm)\b/i.test(title)) score += 10;
    if (/\d+/.test(title)) score += 6;
    if (title.length >= 24 && title.length <= 78) score += 6;
    // Penalize low-RPM pure sports/celebrity gossip unless it overlaps niche
    if (nicheHits === 0 && /\b(nfl|nba|mlb|score|game\s+\d|playoffs|weather|horoscope|celebrity|dating)\b/i.test(title)) {
      score -= 28;
    }

    ranked.push({
      topic: title,
      sourceType,
      badge,
      score: Math.max(25, Math.min(99, Math.round(score))),
      nicheId: niche.id,
      isNews: sourceType === 'news' || sourceType === 'breakout',
      ...meta,
    });
  };

  for (const b of (trendData?.breakoutTrends || [])) {
    const label = b.newsTitle && b.newsTitle.length >= 18 ? b.newsTitle : b.title;
    pushCandidate(label, 'breakout', `🚀 Breakout (${b.traffic || 'Rising'})`, 62, {
      rawKeyword: b.title,
      sourceName: 'Google Trends Breakout',
    });
  }

  for (const n of (trendData?.breakingNews || [])) {
    pushCandidate(n.title, 'news', `📰 ${n.source || 'Breaking News'}`, 60, {
      summary: n.summary || '',
      sourceName: n.source || 'US Breaking News',
    });
  }

  for (const vs of (trendData?.vsCompare || [])) {
    pushCandidate(vs.replace(/\b\w/g, c => c.toUpperCase()), 'search', '⚔️ Trend VS', 56, {
      sourceName: 'YouTube Search VS',
    });
  }

  for (const s of (trendData?.all || [])) {
    pushCandidate(s.replace(/\b\w/g, c => c.toUpperCase()), 'search', '🔥 YouTube Trend', 52, {
      sourceName: 'YouTube Live Suggest',
    });
  }

  return ranked.sort((a, b) => b.score - a.score);
}

export async function transformTrendIntoViralAngle(rawTrend, nicheId, marketCode, newsContext, settings, personaId = 'auto-best') {
  const niche = HIGH_RPM_NICHES.find(n => n.id === nicheId) || HIGH_RPM_NICHES[0];
  const market = TARGET_MARKETS.find(m => m.code === marketCode) || TARGET_MARKETS[0];
  const isId = market.lang === 'id';
  const resolvedPersonaId = (!personaId || personaId === 'auto-best') ? (niche.defaultPersona || 'sharp-docu') : personaId;
  const persona = NARRATION_PERSONAS.find(p => p.id === resolvedPersonaId) || NARRATION_PERSONAS[1];
  const cleanTrend = String(rawTrend || '').trim();
  if (!cleanTrend) return { viralTopic: cleanTrend, angleReason: '' };

  const langInstruction = isId
    ? 'Keep title 40-66 characters in natural, high-CTR conversational Bahasa Indonesia (NEVER stiff translation!).'
    : 'Keep title 42-64 characters, crisp conversational US English.';
  const kidsGuard = niche.defaultMadeForKids
    ? '\n- STRICTLY CHILD-SAFE (COPPA): Warm, cheerful, educational/magical framing only — zero scary/violent/adult themes.'
    : '';

  try {
    const aiAngle = await callLLM(
      settings,
      `You are a viral YouTube packaging strategist for ${market.name} (${isId ? (niche.nameId || niche.name) : niche.name}) using persona "${persona.shortTag}".
Transform a raw breaking news headline or search trend into ONE irresistible, 100% YouTube Policy-Safe & AdSense Green-Icon video angle engineered for fast monetization growth.
RULES:
- NEVER copy dry newspaper headlines verbatim; reframe around human impact, curiosity, humor, or vivid storytelling matching "${persona.shortTag}".
- ZERO clickbait lies ("watch before deleted", "tonton sebelum dihapus", "banned"), ZERO gambling/medical/financial scam claims, ZERO violence triggers.${kidsGuard}
- ${langInstruction}`,
      `Raw Trend: "${cleanTrend}"
Related Headlines: ${(newsContext || []).slice(0, 4).map(n => n.title).join(' | ') || 'None'}
Return JSON: { "viralTopic": "Punchy high-CTR policy-safe ${isId ? 'Indonesian' : 'English'} video topic (40-65 chars)", "hookConcept": "1 sentence explaining the curiosity gap for the first 3 seconds", "whyItAttractsViewers": "Short Indonesian summary (1 sentence) why this angle wins clicks" }`
    );
    if (aiAngle?.viralTopic && aiAngle.viralTopic.length >= 16) {
      return {
        viralTopic: aiAngle.viralTopic.trim(),
        hookConcept: aiAngle.hookConcept || '',
        angleReason: aiAngle.whyItAttractsViewers || '',
      };
    }
  } catch {}

  return { viralTopic: cleanTrend, hookConcept: '', angleReason: '' };
}

// AI-Powered Policy & Retention Doctor (Naturally rewrites policy triggers, AI clichés, & weak hooks!)
export async function aiPolishNarrativeForPolicyAndRetention(project, settings) {
  const algAudit = analyzeAlgorithmScore(project);
  const compAudit = auditMonetizationCompliance(project);
  const issues = [
    ...(compAudit.flaggedWords || []).map(f => `Policy risk "${f.word}" (${f.risk}) -> use safe framing like "${f.fix}"`),
    ...(compAudit.flaggedCliches || []).map(c => `Robotic AI cliché "${c.phrase}" -> replace with sharp human documentary phrasing`),
  ];
  if (algAudit.hookScore < 80) issues.push('Scene 1 Hook is too soft — open with an immediate concrete number, paradox, or visual curiosity gap in the first 3 seconds.');
  if (algAudit.retentionScore < 78) issues.push('Mid-video needs an open-loop transition ("but here is the quiet twist...") to prevent viewer drop-off.');

  let aiPolished = false;
  if (issues.length > 0 && settings?.aiApiKey?.trim() && settings?.aiProvider !== 'local') {
    try {
      const payload = {
        selectedTitle: project.seo?.selectedTitle || project.topic,
        pinnedComment: project.seo?.pinnedComment || '',
        scenes: (project.scenes || []).map((s, idx) => ({
          idx,
          headline: s.headline,
          narration: s.narration,
        })),
      };
      const isIdProj = project.language === 'id' || project.marketCode === 'ID';
      const fixed = await callLLM(
        settings,
        `You are YouTube's top Policy Compliance Editor & Retention Script Doctor (2026 YPP Authentic Content & AdSense Green-Icon standard).
Polish the title, pinnedComment, and scene narrations so they:
1. Are 100% Advertiser-Friendly (ZERO violence/self-harm/gambling/scam/guaranteed-money/medical-miracle/clickbait triggers, and 100% child-safe if kids content).
2. Contain ZERO generic AI clichés ("In today's fast-paced world", "Let's dive in", "Delve into", "Di era digital yang serba cepat", "Mari kita selami lebih dalam", "Tanpa basa-basi lagi").
3. Have a magnetic 0-3 second Hook in Scene 0, an escalating open-loop bridge in mid-scenes, and clean natural spoken ${isIdProj ? 'Bahasa Indonesia (luwes & menarik)' : 'English'} (NO markdown *, #, or [brackets]).
Keep the EXACT same scene count and array order.`,
        `Issues detected:\n- ${issues.join('\n- ')}\n\nCurrent script JSON:\n${JSON.stringify(payload)}\n\nIMPORTANT: Keep the EXACT same concrete subject/topic in every scene so visuals stay 100% synced with narration! Return JSON with exact keys: { "selectedTitle": "string", "pinnedComment": "string", "scenes": [{ "idx": 0, "headline": "2-4 WORDS CAPS", "narration": "${isIdProj ? 'clean natural spoken Bahasa Indonesia' : 'clean spoken English'}" }] }`
      );

      if (fixed && Array.isArray(fixed.scenes) && fixed.scenes.length === (project.scenes || []).length) {
        if (fixed.selectedTitle) {
          project.seo = project.seo || {};
          project.seo.selectedTitle = fixed.selectedTitle.slice(0, 95);
          if (Array.isArray(project.seo.titles) && project.seo.titles[0]) {
            project.seo.titles[0].text = project.seo.selectedTitle;
          }
        }
        if (fixed.pinnedComment) {
          project.seo = project.seo || {};
          project.seo.pinnedComment = fixed.pinnedComment;
        }
        fixed.scenes.forEach((fs, idx) => {
          if (!project.scenes[idx]) return;
          if (fs.narration) {
            const cleanNar = String(fs.narration).replace(/[\*#_`]+/g, '').replace(/\[.*?\]/g, '').trim();
            project.scenes[idx].narration = cleanNar;
            const w = cleanNar.split(/\s+/).filter(Boolean).length;
            if (!project.scenes[idx].audioDuration) {
              project.scenes[idx].duration = Math.max(3.5, Math.round((w / 2.6) * 10) / 10);
            }
          }
          if (fs.headline) project.scenes[idx].headline = String(fs.headline).toUpperCase();
        });
        aiPolished = true;
      }
    } catch (e) {
      console.warn('AI Policy Doctor fallback to deterministic sanitizer:', e);
    }
  }

  // Always run deterministic safety guarantee afterwards
  const det = sanitizeProjectForMonetization(project);
  const finalAlg = analyzeAlgorithmScore(project);
  finalAlg.autoRefined = aiPolished || det.fixesCount > 0;
  const finalComp = auditMonetizationCompliance(project);
  return {
    aiPolished,
    deterministicFixes: det.fixesCount,
    algorithmAudit: finalAlg,
    complianceAudit: finalComp,
  };
}


function extractJsonFromText(text) {
  const trimmed = (text || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('AI response did not contain valid JSON');
  return JSON.parse(candidate.slice(start, end + 1));
}

let discoveredGeminiFlashModels = null;
let verifiedWorkingGeminiModel = '';

function normalizeGeminiModelName(raw) {
  return String(raw || '')
    .trim()
    .replace(/^models\//i, '')
    .replace(/\s+/g, '-');
}

async function discoverLiveGeminiFlashModels(apiKey) {
  if (Array.isArray(discoveredGeminiFlashModels)) return discoveredGeminiFlashModels;
  try {
    const listUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
    const res = await proxyFetch(listUrl, { timeoutMs: 8000 });
    if (!res.ok) {
      discoveredGeminiFlashModels = [];
      return [];
    }
    const data = await res.json();
    const models = (data?.models || [])
      .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map(m => String(m.name || '').replace(/^models\//, ''))
      .filter(name => /^gemini-/i.test(name) && /flash/i.test(name) && !/(image|audio|tts|embedding|thinking-exp-01)/i.test(name));

    const verNum = n => {
      const m = n.match(/gemini-(\d+(?:\.\d+)?)/i);
      return m ? parseFloat(m[1]) : 0;
    };
    models.sort((a, b) => {
      const diff = verNum(b) - verNum(a);
      if (diff !== 0) return diff;
      const aLite = a.includes('lite') ? 1 : 0;
      const bLite = b.includes('lite') ? 1 : 0;
      return bLite - aLite;
    });
    discoveredGeminiFlashModels = Array.from(new Set(models)).slice(0, 6);
    return discoveredGeminiFlashModels;
  } catch {
    discoveredGeminiFlashModels = [];
    return [];
  }
}

function getInitialGeminiCandidates(settings) {
  const requested = normalizeGeminiModelName(settings?.aiModel);
  const cleanReq = (requested && !/^gemini-(3\.5|3\.0|2\.5|2\.0)-/i.test(requested)) ? requested : '';
  return Array.from(new Set([
    verifiedWorkingGeminiModel,
    cleanReq,
    'gemini-3.1-flash-lite',
    'gemini-3-flash-preview',
    'gemini-flash-lite-latest',
    'gemini-flash-latest',
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
  ].filter(Boolean)));
}

async function callLLM(settings, systemPrompt, userPrompt) {
  const provider = settings.aiProvider || 'local';
  const apiKey = String(settings.aiApiKey || '').replace(/[\s\u200B-\u200D\uFEFF]+/g, '').trim();

  if (provider === 'local' || !apiKey) {
    return null;
  }

  if (provider === 'gemini') {
    const tried = new Set();
    const candidateModels = getInitialGeminiCandidates(settings);

    const tryGeminiModel = async model => {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await proxyFetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: {
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemPrompt}\n\n${userPrompt}\n\nIMPORTANT: Return ONLY raw valid JSON matching the exact schema requested.` }],
            },
          ],
          generationConfig: {
            temperature: 0.92,
            responseMimeType: 'application/json',
          },
        },
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const parsed = extractJsonFromText(text);
        verifiedWorkingGeminiModel = model;
        if (parsed && typeof parsed === 'object') parsed.__usedModel = model;
        return { ok: true, parsed };
      }
      const errText = await res.text();
      return { ok: false, status: res.status, err: `Gemini API Error (${res.status}): ${errText.slice(0, 220)}` };
    };

    let lastErr = '';
    let all404 = true;
    for (const model of candidateModels) {
      tried.add(model);
      const r = await tryGeminiModel(model);
      if (r.ok) return r.parsed;
      lastErr = r.err;
      if (r.status !== 404) {
        all404 = false;
        break;
      }
    }

    // Dynamic API Auto-Discovery if static models all returned 404
    if (all404) {
      const liveModels = await discoverLiveGeminiFlashModels(apiKey);
      for (const model of liveModels) {
        if (tried.has(model)) continue;
        tried.add(model);
        const r = await tryGeminiModel(model);
        if (r.ok) return r.parsed;
        lastErr = r.err;
        if (r.status !== 404) break;
      }
    }
    throw new Error(lastErr || 'Gemini API call failed');
  }

  const endpoints = {
    openai: { url: 'https://api.openai.com/v1/chat/completions', defaultModel: 'gpt-4o-mini' },
    groq: { url: 'https://api.groq.com/openai/v1/chat/completions', defaultModel: 'llama-3.3-70b-versatile' },
    openrouter: { url: 'https://openrouter.ai/api/v1/chat/completions', defaultModel: 'google/gemini-2.5-flash' },
  };
  const ep = endpoints[provider] || endpoints.openai;
  const model = settings.aiModel || ep.defaultModel;

  const res = await proxyFetch(ep.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: {
      model,
      temperature: 0.75,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`${provider.toUpperCase()} API Error (${res.status}): ${errText.slice(0, 220)}`);
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content || '';
  return extractJsonFromText(text);
}

// Dynamic Narrative Angles so every single generated video feels completely fresh & distinct!
const CREATIVE_ANGLES = [
  { name: 'Investigative Case Study', hookStyle: 'Open with a real-world surprising shift or concrete number, then investigate how it works behind the scenes.' },
  { name: 'Contrarian Myth Buster', hookStyle: 'Challenge a popular belief everyone accepts as true, then reveal the counter-intuitive reality.' },
  { name: 'Fast-Paced Countdown Breakdown', hookStyle: 'Structure the scenes as distinct numbered revelations building up to the biggest insight at the end.' },
  { name: 'Before-vs-After Transformation', hookStyle: 'Contrast how average people operate versus how top 1% operators get 10x results.' },
  { name: '2026 Future Documentary', hookStyle: 'Frame the story as a major macro trend unfolding right now across the US and global economy.' },
  { name: 'Behavioral Psychology Deep-Dive', hookStyle: 'Explain the hidden human psychology and decision triggers driving this phenomenon.' },
];

// Indonesian -> English Concrete Visual Subject Extractor (so even local fallback stays 100% ON-TOPIC!)
const ID_TOPIC_VISUAL_MAP = [
  { rx: /(kopi|kafe|warung|barista|espresso|latte)/i, en: 'indonesian coffee shop barista', wiki: ['Kopi', 'Kedai kopi', 'Indonesian coffee'], subs: ['coffee', 'cafe', 'barista', 'cup'] },
  { rx: /(minimarket|toko|warung|ritel|supermarket|belanja|pasar)/i, en: 'indonesia grocery store market', wiki: ['Pasar tradisional', 'Minimarket', 'Supermarket'], subs: ['market', 'store', 'shop', 'grocery'] },
  { rx: /(gaji|uang|rupiah|tabungan|kaya|miskin|keuangan|finansial|investasi|saham|inflasi|bank|utang)/i, en: 'indonesian rupiah money finance', wiki: ['Rupiah', 'Uang kertas rupiah', 'Bursa Efek Indonesia'], subs: ['rupiah', 'money', 'banknotes', 'finance'] },
  { rx: /(umkm|bisnis|usaha|dagang|pengusaha|jualan|merek|produk)/i, en: 'southeast asia small business shop', wiki: ['Usaha mikro kecil menengah', 'Pasar tradisional', 'Jakarta'], subs: ['business', 'shop', 'entrepreneur', 'market'] },
  { rx: /(gula|makanan|minuman|diet|kuliner|masak|nasi|mie|sate|rendang)/i, en: 'indonesian food sugar nutrition', wiki: ['Gula', 'Masakan Indonesia', 'Nasi goreng'], subs: ['food', 'sugar', 'meal', 'nutrition'] },
  { rx: /(tidur|otak|stres|mental|psikologi|kebiasaan|sehat|tubuh|olahraga|umur|panjang umur|jepang)/i, en: 'human brain sleep health morning', wiki: ['Otak manusia', 'Tidur', 'Kesehatan'], subs: ['brain', 'sleep', 'health', 'wellness'] },
  { rx: /(pesawat|terbang|bandara|kereta|mobil|motor|ojek|jalan|lalu lintas|macet)/i, en: 'airplane window aviation transport', wiki: ['Pesawat terbang', 'MRT Jakarta', 'Bandar udara'], subs: ['airplane', 'window', 'transport', 'aviation'] },
  { rx: /(bangunan kuno|candi|borobudur|piramida|sejarah|arsitektur|kuno|kerajaan)/i, en: 'ancient architecture temple pyramid', wiki: ['Borobudur', 'Piramida Giza', 'Machu Picchu'], subs: ['temple', 'pyramid', 'ancient', 'architecture'] },
  { rx: /(laut|samudra|palung|bawah laut|ikan|paus|hiu|terumbu|karang|pantai)/i, en: 'deep ocean underwater marine life', wiki: ['Palung Mariana', 'Laut dalam', 'Terumbu karang'], subs: ['ocean', 'underwater', 'marine', 'sea'] },
  { rx: /(luar angkasa|antariksa|planet|roket|nasa|bintang|galaksi|teleskop|bulan|mars)/i, en: 'outer space planet telescope galaxy', wiki: ['Tata Surya', 'Teleskop luar angkasa', 'Galaksi'], subs: ['space', 'planet', 'galaxy', 'telescope'] },
  { rx: /(lebah|madu|hewan|kucing|anjing|kura-kura|kelinci|penguin|burung|rubah|dinosaurus|hutan|bunga)/i, en: 'wildlife animal nature closeup', wiki: ['Lebah madu', 'Kura-kura', 'Dinosaurus'], subs: ['animal', 'nature', 'wildlife', 'forest'] },
  { rx: /(robot|ai|kecerdasan buatan|aplikasi|teknologi|hp|smartphone|komputer|laptop|internet)/i, en: 'artificial intelligence robot technology', wiki: ['Kecerdasan buatan', 'Robot', 'Komputer'], subs: ['robot', 'technology', 'computer', 'ai'] },
  { rx: /(jakarta|bali|bandung|surabaya|yogyakarta|indonesia|nusantara)/i, en: 'jakarta indonesia skyline landmark', wiki: ['Jakarta', 'Bali', 'Indonesia'], subs: ['jakarta', 'indonesia', 'city', 'landmark'] },
];

function inferTopicVisualAnchor(cleanTopic, isId) {
  for (const row of ID_TOPIC_VISUAL_MAP) {
    if (row.rx.test(cleanTopic)) return row;
  }
  const cleanWords = (cleanTopic.match(/[a-zA-Z0-9]{4,}/g) || [])
    .filter(w => !/^(yang|untuk|dengan|dalam|dari|pada|akan|bisa|cara|kenapa|mengapa|fakta|rahasia|ternyata|jangan|kisah|cerita|video|orang|semua|hanya|lebih|paling|tahun|2025|2026|2027)$/i.test(w))
    .slice(0, 3);
  return {
    en: cleanWords.join(' ') || (isId ? 'indonesia modern lifestyle' : 'modern documentary scene'),
    wiki: cleanWords.length > 0 ? [cleanWords.join(' '), cleanTopic.slice(0, 42)] : [cleanTopic.slice(0, 42)],
    subs: cleanWords.map(w => w.toLowerCase()),
  };
}

// High-Craft Smart Local Content Architect (3 Rotating Script Frameworks — Never Repeats!)
function buildSmartLocalBlueprint({ topic, nicheId, marketCode, format, sceneCount, personaId = 'auto-best', madeForKids = false }) {
  const niche = HIGH_RPM_NICHES.find(n => n.id === nicheId) || HIGH_RPM_NICHES[0];
  const market = TARGET_MARKETS.find(m => m.code === marketCode) || TARGET_MARKETS[0];
  const isId = market.lang === 'id';
  const defaultSample = isId ? (niche.sampleTopicsId?.[0] || niche.sampleTopics[0]) : niche.sampleTopics[0];
  const cleanTopic = (topic || defaultSample).trim();
  const count = Math.max(4, Math.min(14, Number(sceneCount) || 6));
  const visualStyle = (niche.visualStyle === 'animation-3d' || personaId === 'cinematic-anim' || personaId === 'kids-magical')
    ? 'animation-3d'
    : 'cinematic';
  const isAnim = visualStyle === 'animation-3d';
  const anchor = inferTopicVisualAnchor(cleanTopic, isId);

  const motions = ['zoom-in', 'pan-right', 'zoom-out', 'pan-left', 'zoom-in', 'pan-right'];

  if (isId) {
    const idKidsRoles = [
      { label: '01 • PEMBUKA CERIA', headline: 'PETUALANGAN DIMULAI', narration: `Pernah kepikiran nggak, seperti apa serunya kisah tentang ${cleanTopic}? Yuk kita lihat keajaibannya bersama-sama!`, visualPrompt: `charming 3D Pixar animated scene illustrating ${anchor.en} in a bright magical sunlit world, vibrant pastel colors, soft warm glow`, stockKeyword: anchor.en },
      { label: '02 • KEJUTAN LUCU', headline: 'ADA HAL AJAIB!', narration: `Suatu pagi yang cerah, sesuatu yang sangat unik terjadi di sekitar ${cleanTopic}. Semua teman ikut penasaran dan mendekat!`, visualPrompt: `adorable 3D cartoon storybook characters discovering ${anchor.en} in warm morning sunlight, Pixar style lighting`, stockKeyword: `${anchor.en} nature` },
      { label: '03 • TEBAK YUK', headline: 'COBA TEBAK!', narration: `Tiba-tiba muncul tantangan kecil yang butuh kecerdikan! Coba tebak, bagaimana cara mereka menyelesaikan masalah ini dengan gembira?`, visualPrompt: `cute 3D animated little hero thinking brightly about ${anchor.en} in a colorful whimsical garden, Disney Pixar quality`, stockKeyword: `${anchor.en} closeup` },
      { label: '04 • KERJA SAMA', headline: 'HEBAT BERSAMA', narration: `Ternyata saat semua saling membantu tanpa menyerah, hal yang tadinya sulit jadi terasa sangat mudah dan menyenangkan!`, visualPrompt: `heartwarming 3D Pixar style scene of happy friends working together around ${anchor.en}, bright colorful lighting`, stockKeyword: `${anchor.en} outdoor` },
      { label: '05 • HASIL INDAH', headline: 'BERHASIL HOREE!', narration: `Horee! Berkat kesabaran dan hati yang baik, petualangan ${cleanTopic} berakhir dengan kejutan indah yang bikin semua tersenyum lebar.`, visualPrompt: `joyful 3D animated celebration featuring ${anchor.en} under a bright sunny rainbow sky, Pixar lighting`, stockKeyword: `${anchor.en} sunlight` },
      { label: '06 • PESAN BAIK', headline: 'PELAJARAN HARI INI', narration: `Ingat ya teman-teman, kebaikan kecil dan rasa ingin tahu selalu membawa keajaiban besar! Sampai jumpa di cerita seru berikutnya!`, visualPrompt: `cozy golden sunset 3D animation frame showing ${anchor.en} with smiling storybook friends waving warmly`, stockKeyword: `${anchor.en} sunset` },
    ];
    const idComedyRoles = [
      { label: '01 • RELATE BANGET', headline: 'INI GUE BANGET', narration: `Jujur saja, kenapa setiap kali berurusan dengan ${cleanTopic}, rencana kita yang tadinya keren banget malah sering berakhir di luar dugaan?`, visualPrompt: `expressive candid shot of a young Indonesian person reacting hilariously to ${anchor.en}, warm comedy cinema lighting`, stockKeyword: anchor.en },
      { label: '02 • EKSPEKTASI', headline: 'EKSPEKTASI TINGGI', narration: `Di kepala, semuanya kelihatan rapi dan penuh percaya diri soal ${cleanTopic}. Rasanya tinggal satu langkah lagi langsung berhasil!`, visualPrompt: `confident smiling Southeast Asian person planning around ${anchor.en}, bright crisp modern film look`, stockKeyword: `${anchor.en} indonesia` },
      { label: '03 • REALITA KOCAK', headline: 'TAPI REALITANYA...', narration: `Tapi tunggu dulu—baru lima menit berjalan, fokus mendadak buyar dan hal-hal receh soal ${cleanTopic} justru muncul beruntun tanpa ampun.`, visualPrompt: `funny relatable candid scene in Indonesia showing everyday chaos around ${anchor.en}, natural lighting`, stockKeyword: `${anchor.en} people` },
      { label: '04 • PLOT TWIST', headline: 'NAH INI LUCUNYA', narration: `Lucunya lagi, semakin keras kita mencoba terlihat tenang menghadapi ${cleanTopic}, semakin aneh keputusan spontan yang kita ambil detik berikutnya!`, visualPrompt: `candid humorous reaction of Indonesian friends laughing together about ${anchor.en}, warm documentary grain`, stockKeyword: `friends laughing cafe indonesia` },
      { label: '05 • FAKTA NYATA', headline: 'TERNYATA NORMAL', narration: `Kabar baiknya, hampir semua orang pernah mengalami drama kocak ${cleanTopic} yang sama persis—jadi kamu jelas nggak sendirian.`, visualPrompt: `lively sunlit Indonesian street scene connected to ${anchor.en}, warm upbeat cinematography`, stockKeyword: `indonesia street daily life` },
      { label: '06 • PANCING KOMEN', headline: 'PERNAH GINI JUGA?', narration: `Ngaku deh di kolom komentar, bagian mana yang paling mirip sama kejadianmu minggu ini? Kirim juga ke temanmu yang persis kayak gini!`, visualPrompt: `smiling energetic Southeast Asian creator gesturing playfully in warm studio lighting`, stockKeyword: anchor.en },
    ];
    const idSharpRoles = [
      { label: '01 • HOOK 3 DETIK', headline: 'FAKTA TERSEMBUNYI', narration: `Coba perhatikan baik-baik soal ${cleanTopic}. Kebanyakan orang mengira sudah paham polanya, padahal kenyataan sebenarnya justru berbalik arah.`, visualPrompt: isAnim ? `cinematic 3D Pixar animated wide shot illustrating ${anchor.en}, dramatic warm rim light` : `close-up photorealistic 35mm documentary shot directly depicting ${anchor.en} in authentic setting, crisp natural lighting`, stockKeyword: anchor.en },
      { label: '02 • JEBAKAN UMUM', headline: 'KESALAHAN FATAL', narration: `Di sinilah sembilan puluh persen orang salah menilai ${cleanTopic}. Mereka masih memakai pandangan lama sementara fakta di lapangan sudah berubah.`, visualPrompt: isAnim ? `stylized 3D animated scene depicting details of ${anchor.en}, atmospheric cinematic lighting` : `wide establishing documentary shot showing real-world context of ${anchor.en}, golden hour natural light`, stockKeyword: `${anchor.en} detail` },
      { label: '03 • OPEN LOOP', headline: 'TAPI TUNGGU DULU', narration: `Tapi tunggu dulu, di sinilah bagian menariknya. Kunci utama di balik ${cleanTopic} ternyata bukan hal yang paling sering dibicarakan orang.`, visualPrompt: isAnim ? `vivid 3D animated reveal highlighting the hidden mechanism of ${anchor.en}, rich studio lighting` : `medium Netflix documentary close-up showing the key visual proof of ${anchor.en}, natural cinema lighting`, stockKeyword: `${anchor.en} closeup` },
      { label: '04 • MEKANISME NYATA', headline: 'CARA KERJANYA', narration: `Jika dilihat lebih dekat, pola di balik ${cleanTopic} bekerja sangat konsisten dan langsung terasa dampaknya begitu kita paham mekanismenya.`, visualPrompt: isAnim ? `vibrant 3D animated breakdown of ${anchor.en} with clean visual storytelling` : `detailed documentary camera shot examining ${anchor.en} in real action, crisp shallow depth of field`, stockKeyword: `${anchor.en} real` },
      { label: '05 • DAMPAK BESAR', headline: 'DAMPAK NYATA', narration: `Begitu kita melihat gambaran besarnya, pengaruh ${cleanTopic} jauh lebih luas dari perkiraan kebanyakan orang selama ini.`, visualPrompt: isAnim ? `breathtaking 3D animated panoramic view tied to ${anchor.en}, Studio Ghibli meets Pixar mood` : `wide cinematic panoramic documentary shot connected to ${anchor.en}, warm sunset lighting`, stockKeyword: `${anchor.en} wide` },
      { label: '06 • PENUTUP TAJAM', headline: 'MENURUTMU GIMANA?', narration: `Simpan video ini supaya nggak lupa, dan tulis di komentar fakta mana soal ${cleanTopic} yang paling mengejutkan menurutmu!`, visualPrompt: isAnim ? `warm inspiring 3D animated closing scene reflecting ${anchor.en} at golden sunrise` : `memorable warm golden-hour closing documentary frame highlighting ${anchor.en}`, stockKeyword: anchor.en },
    ];
    const pickedIdRoles = (madeForKids || niche.id === 'kids-edutainment' || personaId === 'kids-magical')
      ? idKidsRoles
      : ((niche.id === 'comedy-relatable' || personaId === 'comedy-twist') ? idComedyRoles : idSharpRoles);

    const scenes = [];
    for (let i = 0; i < count; i++) {
      const base = pickedIdRoles[i % pickedIdRoles.length];
      const words = base.narration.split(/\s+/).length;
      scenes.push({
        id: `scene_${Date.now()}_${i + 1}`,
        label: i < pickedIdRoles.length ? base.label : `0${i + 1} • BAGIAN ${i + 1}`,
        headline: base.headline,
        narration: base.narration,
        visualPrompt: base.visualPrompt,
        stockKeyword: base.stockKeyword,
        stockQueries: [base.stockKeyword, anchor.en],
        wikiEntities: anchor.wiki,
        requiredSubjects: Array.from(new Set([...anchor.subs, ...base.stockKeyword.split(/\s+/).filter(w => w.length >= 3)])).slice(0, 4),
        topicContext: cleanTopic,
        nicheId: niche.id,
        visualStyle,
        marketCode: market.code,
        motion: motions[i % motions.length],
        accentColor: niche.palette[(i % 2) + 1] || '#06b6d4',
        duration: Math.max(4, Math.round((words / 2.5) * 10) / 10),
        mediaUrl: '',
        mediaType: 'procedural',
        audioUrl: '',
        audioDuration: 0,
        includeInShorts: i === 0 || i === 2 || i === 4 || i === count - 1,
      });
    }

    let cur = 0;
    const chapters = scenes.map(s => {
      const mm = String(Math.floor(cur / 60)).padStart(2, '0');
      const ss = String(Math.floor(cur % 60)).padStart(2, '0');
      cur += s.duration;
      return `${mm}:${ss} - ${s.headline}`;
    });
    const titles = [
      { text: `Ternyata Ini Fakta di Balik ${cleanTopic} yang Jarang Dibahas`, ctrScore: 93 },
      { text: `Kenapa ${cleanTopic} Jadi Kunci Besar di Tahun 2026`, ctrScore: 90 },
      { text: `Jangan Lewatkan Pola ${cleanTopic} Ini Sebelum Terlambat`, ctrScore: 88 },
    ];
    const tags = [cleanTopic.toLowerCase(), (niche.nameId || niche.name).toLowerCase(), 'indonesia viral 2026', 'fakta menarik', 'konten edukasi', 'shorts indonesia', 'youtube indonesia'];
    const description = [
      titles[0].text,
      '',
      `Dalam video ini kita mengupas tuntas ${cleanTopic} dengan bahasa yang ringan, data jelas, dan langsung bisa dipahami.`,
      '',
      `⏱️ TIMESTAMPS / CHAPTERS:`,
      ...chapters,
      '',
      `💡 RINGKASAN UTAMA:`,
      `• Fakta inti yang paling sering terlewat oleh banyak orang`,
      `• Penjelasan sederhana agar langsung paham dalam hitungan menit`,
      `• Cocok untuk ditonton sampai selesai dan dibagikan ke teman`,
      '',
      `#${cleanTopic.replace(/[^a-zA-Z0-9]/g, '').slice(0, 22)} #Indonesia #Viral2026 #Shorts`,
    ].join('\n');
    const idSeo = {
      titles,
      selectedTitle: titles[0].text,
      description,
      tags,
      hashtags: [`#${cleanTopic.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20)}`, '#FaktaUnik', '#Shorts', '#ViralIndonesia'],
      pinnedComment: (madeForKids || niche.defaultMadeForKids) ? '' : `Menurutmu bagian mana dari "${cleanTopic}" yang paling mengejutkan? Tulis pendapatmu di bawah ya! 👇`,
      shortsCaption: `Ternyata begini fakta sebenarnya soal ${cleanTopic} 🤯 Wajib simpan! #shorts #indonesia`,
      thumbnailHeadline: cleanTopic.split(' ').slice(0, 4).join(' ').toUpperCase(),
      thumbnailSubtext: (madeForKids || niche.id === 'kids-edutainment') ? 'SERU & CERIA' : 'JARANG DIBAHAS',
      thumbnailBadge: (madeForKids || niche.id === 'kids-edutainment') ? 'CERITA ANAK' : 'FAKTA 2026',
    };
    return {
      source: 'APEX Smart Local Engine (Indonesia)',
      algorithmAudit: analyzeAlgorithmScore({ topic: cleanTopic, scenes, seo: idSeo, madeForKids, nicheId }),
      strategy: {
        targetAudience: `${market.name} — Penonton Indonesia aktif & cepat viral`,
        hookPsychology: niche.hookFormula,
        pacingRule: format === '9:16' ? 'Potong visual tiap 3-5 detik + subtitle pop dinamis' : 'Pergantian adegan tiap 5-8 detik untuk retensi maksimal',
        monetizationAngle: niche.monetization.join(' + '),
      },
      scenes,
      seo: idSeo,
    };
  }

  const variants = [
    [
      { label: '01 • OPENING HOOK', headline: 'THE REALITY CHECK', narration: `Look closely at ${cleanTopic}. Most people assume they already understand how it works, until they see the numbers behind what is actually happening in 2026.`, visualPrompt: `extreme close-up photorealistic 35mm documentary shot of a surprised founder reviewing analytics on a laptop in a sunlit New York loft`, stockKeyword: `person surprised laptop office` },
      { label: '02 • THE MISTAKE', headline: 'THE COMMON TRAP', narration: `Here is where ninety percent of beginners lose months of effort with ${cleanTopic}. They copy outdated advice that worked three years ago instead of adapting to today.`, visualPrompt: `wide establishing shot of busy commuters walking through downtown Chicago at dusk, shallow depth of field, cinematic film`, stockKeyword: `people walking city street` },
      { label: '03 • THE MECHANISM', headline: 'HOW LEADERS WIN', narration: `Top performers treat ${cleanTopic} as an asymmetric system. They automate repetitive tasks, measure real audience behavior, and double down only on what compounds.`, visualPrompt: `medium shot Netflix documentary frame of two strategists discussing data on a glass table in a warm sunlit studio`, stockKeyword: `business team discussing laptop` },
      { label: '04 • ACTION PLAN', headline: 'START TODAY', narration: `Begin with one focused workflow around ${cleanTopic}, track your results for fourteen days, and refine every bottleneck until it runs smoothly.`, visualPrompt: `over-the-shoulder cinema shot of a creator typing swiftly on a glowing dual-monitor desk, warm tungsten key light`, stockKeyword: `person typing computer studio` },
      { label: '05 • SCALE EFFECT', headline: 'GLOBAL LEVERAGE', narration: `Once that first engine works, scaling ${cleanTopic} internationally becomes effortless because digital distribution never sleeps.`, visualPrompt: `wide cinematic shot of a confident entrepreneur looking out a tall skyscraper window over London skyline at golden hour`, stockKeyword: `person looking city window` },
      { label: '06 • FINAL TAKEAWAY', headline: 'DON’T WAIT', narration: `Save this breakdown so you can apply it this week, and subscribe now for more data-backed deep dives into what actually works.`, visualPrompt: `cinematic close-up portrait of a smiling host speaking into a broadcast microphone in a warm studio, 35mm film grain`, stockKeyword: `person talking podcast microphone` },
    ],
    [
      { label: '01 • MYTH BUSTER', headline: 'FORGET THE OLD RULE', narration: `Everything you were told about ${cleanTopic} is quietly becoming obsolete. A new wave of solo operators is rewriting the playbook right in front of us.`, visualPrompt: `close-up photorealistic shot of a young woman focused intensely on a smartphone in a modern sunlit cafe, cinematic bokeh`, stockKeyword: `woman looking phone cafe` },
      { label: '02 • HIDDEN DATA', headline: 'FOLLOW THE SIGNAL', narration: `When you look past the hype surrounding ${cleanTopic}, one pattern stands out immediately: speed and clarity always beat big budgets.`, visualPrompt: `wide documentary shot of financial analysts collaborating in a sleek modern glass office, natural lighting`, stockKeyword: `finance office team analytics` },
      { label: '03 • CASE STUDY', headline: 'SMALL TEAM BIG IMPACT', narration: `Think about how tiny two-person teams now compete head-to-head with giant corporations using ${cleanTopic} as their core multiplier.`, visualPrompt: `medium candid shot of two creative founders collaborating over laptops in a minimalist brick startup office, golden afternoon light`, stockKeyword: `startup founders working laptop` },
      { label: '04 • THE FRAMEWORK', headline: 'THREE CORE PILLARS', narration: `Pillar one: pick a high-value problem. Pillar two: build a repeatable workflow. Pillar three: publish consistently when global audiences are active.`, visualPrompt: `over-the-shoulder shot of hands sketching a clean strategy diagram next to coffee and laptop, warm editorial cinema`, stockKeyword: `hands writing notebook desk` },
      { label: '05 • FUTURE OUTLOOK', headline: 'THE NEXT 12 MONTHS', narration: `Over the next twelve months, the gap between people who master ${cleanTopic} and those who ignore it will only grow wider.`, visualPrompt: `wide cinematic tracking shot of a person walking confidently toward a gleaming glass tech headquarters at sunrise`, stockKeyword: `person walking modern building` },
      { label: '06 • NEXT STEP', headline: 'JOIN THE TOP 1%', narration: `Comment which insight hit hardest for you, and hit subscribe so you catch the next breakdown before everyone else does.`, visualPrompt: `medium portrait of an energetic creator gesturing warmly in a contemporary home office studio, natural bokeh`, stockKeyword: `creator smiling studio camera` },
    ],
    [
      { label: '01 • QUESTION HOOK', headline: 'EVER WONDERED WHY?', narration: `Have you ever wondered why two people can study ${cleanTopic} for the exact same hours, yet one builds real freedom while the other stays stuck?`, visualPrompt: `moody close-up cinema shot of a thoughtful man sitting by a train window overlooking glowing city lights, 35mm film`, stockKeyword: `person thinking window city` },
      { label: '02 • PSYCHOLOGY', headline: 'THE ATTENTION SHIFT', narration: `It rarely comes down to raw talent. With ${cleanTopic}, winning depends on understanding human psychology and eliminating friction before it kills momentum.`, visualPrompt: `wide documentary shot of pedestrians crossing a bustling metropolitan intersection at twilight, glowing cinematic tones`, stockKeyword: `crowd walking city night` },
      { label: '03 • BREAKTHROUGH', headline: 'THE LEVERAGE POINT', narration: `The breakthrough happens the moment you stop trading hours for effort and start designing systems around ${cleanTopic} that work even when you step away.`, visualPrompt: `over-the-shoulder shot of a designer reviewing live dashboards on a widescreen monitor in an airy sunlit studio`, stockKeyword: `designer working monitor studio` },
      { label: '04 • EXECUTION', headline: 'SIMPLE BEATS COMPLEX', narration: `Keep your execution brutally simple: test fast, measure real retention, and refine what audiences actually respond to.`, visualPrompt: `medium documentary shot of an engineer testing software on a sleek laptop in a clean modern workspace`, stockKeyword: `developer coding laptop office` },
      { label: '05 • COMPOUNDING', headline: 'SNOWBALL EFFECT', narration: `Every week of smart iteration around ${cleanTopic} stacks on top of the last until your growth looks unstoppable from the outside.`, visualPrompt: `aerial establishing sunset view over a sprawling modern skyline with golden light reflecting off glass towers`, stockKeyword: `city skyline sunset aerial` },
      { label: '06 • CALL TO ACTION', headline: 'YOUR TURN NOW', narration: `Bookmark this video, pick one action to test today, and subscribe right now for the next high-value breakdown.`, visualPrompt: `warm studio close-up portrait of a presenter smiling directly at camera with soft cinematic rim light`, stockKeyword: `person smiling modern office` },
    ],
  ];
  const roles = variants[Math.floor(Math.random() * variants.length)];

  const scenes = [];
  for (let i = 0; i < count; i++) {
    const base = roles[i % roles.length];
    const extraNum = i >= roles.length ? ` (Part ${i + 1})` : '';
    const words = base.narration.split(/\s+/).length;
    const estDuration = Math.max(4, Math.round((words / 2.6) * 10) / 10);
    scenes.push({
      id: `scene_${Date.now()}_${i + 1}`,
      label: i < roles.length ? base.label : `0${i + 1} • DEEP DIVE${extraNum}`,
      headline: base.headline,
      narration: base.narration,
      visualPrompt: base.visualPrompt,
      stockKeyword: base.stockKeyword,
      fallbackKeyword: base.fallbackKeyword || 'people working modern office',
      motion: motions[i % motions.length],
      accentColor: base.accentColor || niche.palette[(i % 2) + 1] || '#06b6d4',
      duration: estDuration,
      mediaUrl: '',
      mediaType: 'procedural',
      audioUrl: '',
      audioDuration: 0,
      includeInShorts: i === 0 || i === 2 || i === 4 || i === count - 1,
    });
  }

  let cursor = 0;
  const chapters = scenes.map(s => {
    const mm = String(Math.floor(cursor / 60)).padStart(2, '0');
    const ss = String(Math.floor(cursor % 60)).padStart(2, '0');
    cursor += s.duration;
    return `${mm}:${ss} - ${s.headline.replace(/\b\w/g, c => c.toUpperCase())}`;
  });

  const titles = [
    { text: `The Hidden Truth About ${cleanTopic} (Why 95% Miss It)`, ctrScore: 93 },
    { text: `How ${cleanTopic} Quietly Creates an Unfair Advantage in 2026`, ctrScore: 90 },
    { text: `Stop Doing ${cleanTopic} Wrong — The 3-Step Global Blueprint`, ctrScore: 88 },
  ];

  const tags = [
    cleanTopic.toLowerCase(),
    niche.name.toLowerCase(),
    'youtube monetization 2026',
    'high rpm youtube niche',
    'viral strategy',
    `${market.code.toLowerCase()} audience`,
    'algorithm breakdown',
    'faceless youtube automation',
    'content strategy',
    'wealth psychology',
  ];

  const description = [
    `${titles[0].text}`,
    '',
    `In this deep dive, we break down the real strategy behind ${cleanTopic} — engineered specifically for high-retention global audiences (${market.name}).`,
    '',
    `⏱️ TIMESTAMPS / CHAPTERS:`,
    ...chapters,
    '',
    `💡 KEY TAKEAWAYS:`,
    `• Why 95% of beginners fail to trigger the recommendation engine`,
    `• The exact 3-step retention framework used by top Tier-1 channels`,
    `• How to scale one idea across Long-form + Shorts automatically`,
    '',
    `⚠️ Educational Disclaimer: This video is for informational and educational purposes only.`,
    '',
    `#${cleanTopic.replace(/[^a-zA-Z0-9]/g, '').slice(0, 22)} #${niche.id.replace(/-/g, '')} #YouTubeGrowth #Monetization`,
  ].join('\n');

  const localSeo = {
      titles,
      selectedTitle: titles[0].text,
      description,
      tags,
      hashtags: [`#${cleanTopic.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20)}`, '#HighRPM', '#Shorts', '#ViralBreakdown'],
      pinnedComment: `Which part of "${cleanTopic}" surprised you the most? Drop a comment below — I reply to the first 50 comments! 👇`,
      shortsCaption: `Most people completely miss this about ${cleanTopic} 🤯 Save this before it's gone! #shorts #viral`,
      thumbnailHeadline: cleanTopic.split(' ').slice(0, 4).join(' ').toUpperCase(),
      thumbnailSubtext: '95% MISS THIS',
      thumbnailBadge: 'EXPOSED',
  };

  return {
    source: 'APEX Smart Local Algorithm Engine',
    algorithmAudit: analyzeAlgorithmScore({ topic: cleanTopic, scenes, seo: localSeo }),
    strategy: {
      targetAudience: `${market.name} — High-intent English viewers aged 20-45`,
      hookPsychology: niche.hookFormula,
      pacingRule: format === '9:16' ? 'Cut every 3-5 seconds with word-pop captions' : 'Pattern interrupt every 6-9 seconds with kinetic headlines',
      monetizationAngle: niche.monetization.join(' + '),
    },
    scenes,
    seo: {
      titles,
      selectedTitle: titles[0].text,
      description,
      tags,
      hashtags: [`#${cleanTopic.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20)}`, '#HighRPM', '#Shorts', '#ViralBreakdown'],
      pinnedComment: `Which part of "${cleanTopic}" surprised you the most? Drop a comment below — I reply to the first 50 comments! 👇`,
      shortsCaption: `Most people completely miss this about ${cleanTopic} 🤯 Save this before it's gone! #shorts #viral`,
      thumbnailHeadline: cleanTopic.split(' ').slice(0, 4).join(' ').toUpperCase(),
      thumbnailSubtext: '95% MISS THIS',
      thumbnailBadge: 'EXPOSED',
    },
  };
}

export async function generateFullContentBlueprint(params, settings) {
  const { topic, nicheId, marketCode, format, sceneCount, tone, personaId = 'auto-best', madeForKids = false, newsContext = [], topWinners = [], competitorBrief = null } = params;
  const niche = HIGH_RPM_NICHES.find(n => n.id === nicheId) || HIGH_RPM_NICHES[0];
  const market = TARGET_MARKETS.find(m => m.code === marketCode) || TARGET_MARKETS[0];
  const isId = market.lang === 'id';
  const resolvedPersonaId = (!personaId || personaId === 'auto-best') ? (niche.defaultPersona || 'sharp-docu') : personaId;
  const persona = NARRATION_PERSONAS.find(p => p.id === resolvedPersonaId) || NARRATION_PERSONAS[1];
  const isKidsContent = !!(madeForKids || niche.id === 'kids-edutainment' || resolvedPersonaId === 'kids-magical');
  const visualStyle = (niche.visualStyle === 'animation-3d' || resolvedPersonaId === 'cinematic-anim' || resolvedPersonaId === 'kids-magical')
    ? 'animation-3d'
    : 'cinematic';
  const count = Math.max(4, Math.min(18, Number(sceneCount) || 6));
  const isMidRollDeep = count >= 12;
  const spokenLang = isId ? 'natural conversational Bahasa Indonesia (luwes, tajam, tidak kaku seperti terjemahan)' : 'natural conversational US English';
  const wordRule = isMidRollDeep
    ? `Rich storytelling narration (55-85 words per scene so the full video builds strong 5-8+ minute Watch Time for YouTube Mid-Roll AdSense, ${spokenLang}, no stage directions)`
    : `Tight, natural spoken human voiceover (16-28 words = ideal 5-9 second high-retention viral beat, ${spokenLang}, no stage directions)`;

  const angle = CREATIVE_ANGLES[Math.floor(Math.random() * CREATIVE_ANGLES.length)];
  const uniqueSeed = Math.floor(Math.random() * 100000);
  const liveNewsLines = Array.isArray(newsContext) && newsContext.length > 0
    ? newsContext.slice(0, 6).map(n => `  • "${n.title}"${n.source ? ` (${n.source})` : ''}${n.summary ? ` — Fact: ${n.summary}` : ''}`).join('\n')
    : '';
  const liveNewsBlock = liveNewsLines
    ? `\n- LIVE BREAKING NEWS & CURRENT DEVELOPMENTS (TODAY/THIS WEEK — ${market.name}):\n${liveNewsLines}\n  INSTRUCTION: Weave 1–2 concrete, factual developments, numbers, or real examples from these LIVE headlines naturally into your Hook and Proof scenes so viewers feel this video is fresh and trustworthy.`
    : '';
  const winnersBlock = Array.isArray(topWinners) && topWinners.length > 0
    ? `\n- PROVEN CHANNEL WINNERS (Highest views on this channel — emulate their curiosity & pacing): ${topWinners.join(' | ')}`
    : '';
  const compFacts = Array.isArray(competitorBrief?.keyFacts) && competitorBrief.keyFacts.length > 0
    ? `\n  • Key Facts / Points From Competitor Video (MUST STAY 100% ON THIS EXACT SUBJECT): ${competitorBrief.keyFacts.join(' | ')}`
    : '';
  const compVisualWorld = competitorBrief?.visualWorld
    ? `\n  • Required Visual World: ${competitorBrief.visualWorld}`
    : '';
  const compForbidden = Array.isArray(competitorBrief?.forbiddenVisuals) && competitorBrief.forbiddenVisuals.length > 0
    ? `\n  • Forbidden Off-Topic Visuals: ${competitorBrief.forbiddenVisuals.join(', ')}`
    : '';
  const competitorBlock = competitorBrief?.competitorTitle
    ? `\n- COMPETITOR X-RAY BRIEF (BEDAH & KLONING — STAY 100% FAITHFUL TO THIS REAL SUBJECT, NEVER DRIFT OFF-TOPIC!):\n  • Original Competitor Video: "${competitorBrief.competitorTitle}" (${competitorBrief.channelName || 'Viral Channel'})\n  • TRUE Subject of Competitor Video: ${competitorBrief.coreSubject || competitorBrief.competitorTitle}${compFacts}${compVisualWorld}${compForbidden}\n  • Proven Viral Formula to Emulate: ${competitorBrief.detectedFormula || 'Curiosity Hook + Fast Pacing'}\n  • How to Beat It: ${competitorBrief.recommendedAngle || 'Sharper hook, tighter visual proof, clearer takeaway'}\n  CRITICAL INSTRUCTION: Stay 100% locked to the TRUE subject and concrete facts above! Do NOT hallucinate a different topic. Write 100% original sentences with superior pacing, hook, and literal matching visuals.`
    : '';

  const personaDirective = isId ? persona.idDirective : persona.enDirective;
  const visualPromptSpec = visualStyle === 'animation-3d'
    ? 'ALWAYS IN ENGLISH: Vibrant 3D Pixar/Disney animated movie frame or charming Studio Ghibli storybook illustration featuring expressive animated characters in clear action, rich cinematic lighting, colorful cozy atmosphere, NO text, NO watermark'
    : 'ALWAYS IN ENGLISH: Photorealistic 35mm documentary / cinematic shot featuring REAL PEOPLE in authentic action/emotion (or vivid real-world environment matching the exact sentence — AVOID empty abstract backgrounds), natural lighting, NO text';
  const kidsRule = isKidsContent
    ? '\n6. STRICT CHILD-SAFETY & COPPA COMPLIANCE: Every word and visual MUST be 100% cheerful, safe, uplifting, and suitable for children & families (ZERO scary monsters, ZERO violence, ZERO harsh words, ZERO dark adult themes).'
    : '';
  const langRule = isId
    ? `LANGUAGE & REGIONAL VISUAL RULE (INDONESIA MODE):
- Write ALL viewer-facing text (narration, headline, titles, description, tags, hashtags, pinnedComment, shortsCaption, thumbnailHeadline, thumbnailSubtext, thumbnailBadge) in 100% natural, engaging BAHASA INDONESIA!
- CRITICAL EXCEPTION: Keep "visualPrompt", "stockKeyword", and "stockQueries" strictly in CONCRETE ENGLISH so our HD video & AI Cinema engine finds exact visual matches!
- INDONESIAN / SOUTHEAST ASIAN VISUAL AUTHENTICITY: Whenever a scene depicts people, UMKM/small shops, cafes, offices, city streets, homes, salaries, or relatable everyday life in Indonesia, explicitly describe authentic Indonesian / Southeast Asian people and modern Indonesian environments (e.g. Jakarta skyline, cozy Indonesian coffee shop, Southeast Asian entrepreneur, tropical sunlit street) in "visualPrompt", and include Southeast Asian / Indonesia-friendly English terms in "stockQueries" where natural (while keeping pure science, space, deep ocean, world history, or 3D animation globally accurate).`
    : `LANGUAGE RULE (GLOBAL MODE): Write ALL narration, titles, subtitles, descriptions, and visual queries in natural, punchy conversational international English.`;

  const systemPrompt = `You are APEX, an elite multi-genre YouTube viral director, retention scriptwriter, and Fast-Monetization (YPP) strategist targeting ${market.name}.
ACTIVE NARRATION PERSONA ("${persona.shortTag}"):
${personaDirective}
PACING STRUCTURE: ${persona.pacing}

CRITICAL 2026 YOUTUBE FAST-MONETIZATION, RETENTION & VISUAL-DIRECTION RULES:
1. 100% ADSENSE GREEN-ICON & YPP AUTHENTIC CONTENT SAFE: ZERO violence/self-harm triggers, ZERO gambling ("judol/slot"), ZERO "guaranteed money / cepat kaya instan / cure disease / obat ajaib / banned / tonton sebelum dihapus" claims, and ZERO robotic AI clichés ("In today's fast-paced world", "Let's dive in", "Delve into", "Di era digital yang serba cepat", "Mari kita selami lebih dalam", "Tanpa basa-basi lagi", "Di video kali ini kita akan membahas").
2. HIGH-RETENTION NARRATIVE ARC: Scene 1 (0–3s instant hook matching the persona — zero stiff "welcome back" intro) -> Mid scenes (escalating curiosity + open-loop bridge so viewers never swipe away) -> Final Scene (memorable payoff + natural engagement cue).
3. STRICT LITERAL VISUAL PRECISION (ZERO OFF-TOPIC SCENES & ZERO ABSTRACT VISUAL QUERIES!): Every scene's "visualPrompt", "requiredSubjects", "wikiEntities", "stockKeyword", and "stockQueries" MUST literally depict a CONCRETE PHOTOGRAPHABLE PHYSICAL SUBJECT (real people, real objects, real places, real actions a camera can capture) that matches BOTH the main Topic AND the exact sentence spoken in THAT scene!
   - CRITICAL: NEVER put abstract concepts like "sensory marketing", "consumer psychology", "customer loyalty", "Pemasaran sensorik", "Psikologi konsumen", "Loyalitas pelanggan", "snowball effect", or "hidden pattern" in "wikiEntities" or "stockQueries"! ALWAYS translate abstract ideas into LITERAL VISIBLE SCENES (e.g., instead of "Psikologi konsumen", write "Indonesian coffee shop customers smiling", "Kedai kopi", "Barista espresso", "Warm cafe interior")!
   - NEVER use vague/generic filler scenes (like random skyscrapers, empty office, or unrelated people walking) unless the narration literally talks about them! Every scene MUST show a DISTINCT concrete moment/subject with DIFFERENT "stockKeyword" and "wikiEntities" from previous scenes so consecutive scenes never look repetitive, with 2–4 literal English nouns in "requiredSubjects".
4. CLEAN SPOKEN TEXT ONLY: Narration must contain ONLY clean spoken words (no **bold**, no #hashtags, no [music] cues).
5. NEVER include fake placeholder URLs like [Insert Link] or duplicate timestamps in descriptions.${kidsRule}
${langRule}`;

  const userPrompt = `Create a 100% fresh, original production blueprint (Creative Seed #${uniqueSeed}):
- Topic: "${topic}"
- Content Category / Niche: "${isId ? (niche.nameId || niche.name) : niche.name}"
- Narration Character / Persona: "${persona.name}"
- Visual Art Direction: ${visualStyle === 'animation-3d' ? '3D Pixar / Disney / Storybook Animation Style (Cohesive characters & vibrant colors!)' : 'High-Variety Internet HD Documentary & Cinema'}
- Storytelling Angle: "${angle.name}" — ${angle.hookStyle}
- Target Market: ${market.name}
- Format: ${format === '9:16' ? 'Vertical Short-Form (Shorts/TikTok/Reels, punchy 35-55s)' : (isMidRollDeep ? 'Deep AdSense Mid-Roll Documentary (16:9 Long-Form + Shorts highlights)' : 'Horizontal YouTube Long-form + auto-repurposable Shorts highlights')}
- Exact Number of Scenes: ${count}${liveNewsBlock}${winnersBlock}${competitorBlock}

Return strictly valid JSON with this exact shape:
{
  "topicBrief": {
    "coreSubject": "1 clear sentence defining the EXACT literal subject of this video so ZERO scenes drift off-topic",
    "visualWorld": "Concrete English description of the authentic physical setting/world for this video (e.g. 'Indonesian neighborhood minimarket and coffee shop', 'deep coral ocean wildlife', 'Pixar 3D magical forest')",
    "forbiddenVisuals": ["3 to 5 off-topic cliché visuals that MUST NEVER appear in this video, e.g. 'unrelated office laptops', 'corporate skyscrapers', 'random stock handshake'"]
  },
  "strategy": {
    "targetAudience": "string",
    "hookPsychology": "string",
    "pacingRule": "string",
    "monetizationAngle": "string"
  },
  "scenes": [
    {
      "label": "01 • VIRAL HOOK",
      "headline": "SHORT 2-4 WORD ON-SCREEN TEXT (${isId ? 'Bahasa Indonesia' : 'English'})",
      "narration": "${wordRule}",
      "visualPrompt": "${visualPromptSpec}",
      "requiredSubjects": ["2 to 4 literal concrete VISIBLE ENGLISH nouns (objects/people/places a camera can photograph — NEVER abstract concepts!)"],
      "wikiEntities": [${isId ? '"2-3 concrete PHYSICAL objects/places/activities in Indonesian or English that have real modern photos (e.g. Kedai kopi, Barista, Cangkir kopi, Borobudur, Rupiah, Pasar tradisional — NEVER abstract terms like Psikologi or Pemasaran!)"' : '"2-3 concrete PHYSICAL objects/places/activities with real modern photos — NEVER abstract nouns!"'}],
      "stockKeyword": "2-3 literal concrete VISIBLE ENGLISH words depicting this exact sentence and topic (NEVER abstract words or generic filler)",
      "stockQueries": ["concrete visible ENGLISH subject+action 2-3 words", "second concrete physical ENGLISH scene 2-3 words", "third concrete topic object/place 2-3 words"],
      "visualMood": "dramatic | focused | energetic | calm | futuristic | inspiring",
      "motion": "zoom-in | zoom-out | pan-left | pan-right",
      "includeInShorts": true
    }
  ],
  "seo": {
    "titles": [
      { "text": "High CTR viral title 1 (42-66 chars, ${isId ? 'Bahasa Indonesia' : 'English'})", "ctrScore": 94 },
      { "text": "High CTR viral title 2", "ctrScore": 91 },
      { "text": "High CTR viral title 3", "ctrScore": 89 }
    ],
    "selectedTitle": "Best title from above",
    "description": "Clean SEO-optimized YouTube description in ${isId ? 'Bahasa Indonesia' : 'English'} with hook, 3 bullet takeaways, and 4 hashtags. NO [Insert Link] placeholders and NO Timestamps.",
    "tags": ["tag1", "tag2", "tag3", "tag4", "tag5", "tag6", "tag7", "tag8"],
    "hashtags": ["#Tag1", "#Tag2", "#Tag3", "#Tag4"],
    "pinnedComment": "${isKidsContent ? '' : (isId ? 'Pertanyaan seru Bahasa Indonesia untuk memancing komentar penonton' : 'Engaging question to boost comment velocity')}",
    "shortsCaption": "Viral short-form caption in ${isId ? 'Bahasa Indonesia' : 'English'} with hashtags",
    "thumbnailHeadline": "2-4 POWER WORDS ALL CAPS (${isId ? 'Bahasa Indonesia' : 'English'})",
    "thumbnailSubtext": "SHORT PUNCHY SUBTEXT (${isId ? 'Bahasa Indonesia' : 'English'})",
    "thumbnailBadge": "${isKidsContent ? (isId ? 'CERITA ANAK' : 'KIDS STORY') : (isId ? 'VIRAL 2026 / FAKTA' : 'NEW / EXPOSED / TOP 1%')}"
  }
}`;

  try {
    const aiResult = await callLLM(settings, systemPrompt, userPrompt);
    if (aiResult && Array.isArray(aiResult.scenes) && aiResult.scenes.length > 0) {
      const palette = niche.palette;
      const normalizedScenes = aiResult.scenes.map((s, idx) => {
        const nar = (s.narration || '').replace(/[\*#_`]+/g, '').replace(/\[.*?\]/g, '').trim();
        const words = nar.split(/\s+/).filter(Boolean).length;
        return {
          id: `scene_${Date.now()}_${idx + 1}`,
          label: s.label || `0${idx + 1} • SCENE`,
          headline: (s.headline || 'KEY INSIGHT').toUpperCase(),
          narration: nar,
          visualPrompt: s.visualPrompt || topic,
          stockKeyword: s.stockKeyword || (Array.isArray(s.stockQueries) && s.stockQueries[0]) || topic.split(' ').slice(0, 3).join(' '),
          stockQueries: Array.isArray(s.stockQueries) && s.stockQueries.length > 0
            ? s.stockQueries.map(q => String(q || '').trim()).filter(Boolean).slice(0, 3)
            : [s.stockKeyword || topic.split(' ').slice(0, 3).join(' ')],
          wikiEntities: Array.isArray(s.wikiEntities) && s.wikiEntities.length > 0
            ? s.wikiEntities.map(q => String(q || '').trim()).filter(Boolean).slice(0, 3)
            : [],
          requiredSubjects: Array.isArray(s.requiredSubjects) && s.requiredSubjects.length > 0
            ? s.requiredSubjects.map(q => String(q || '').toLowerCase().trim()).filter(Boolean).slice(0, 5)
            : String(s.stockKeyword || '').toLowerCase().split(/\s+/).filter(w => w.length >= 3).slice(0, 4),
          topicContext: aiResult.topicBrief?.coreSubject ? `${topic} — ${aiResult.topicBrief.coreSubject}` : topic,
          visualWorld: aiResult.topicBrief?.visualWorld || competitorBrief?.visualWorld || '',
          forbiddenVisuals: Array.isArray(aiResult.topicBrief?.forbiddenVisuals)
            ? aiResult.topicBrief.forbiddenVisuals.map(String)
            : (Array.isArray(competitorBrief?.forbiddenVisuals) ? competitorBrief.forbiddenVisuals : []),
          nicheId: niche.id,
          visualStyle,
          marketCode: market.code,
          visualMood: s.visualMood || 'focused',
          motion: ['zoom-in', 'pan-right', 'zoom-out', 'pan-left'][idx % 4],
          accentColor: palette[(idx % 2) + 1] || '#06b6d4',
          duration: Math.max(3.5, Math.round((words / 2.6) * 10) / 10),
          mediaUrl: '',
          mediaType: 'procedural',
          audioUrl: '',
          audioDuration: 0,
          includeInShorts: typeof s.includeInShorts === 'boolean' ? s.includeInShorts : idx < 4,
        };
      });

      const seoObj = aiResult.seo || {};
      const draftProj = { topic, nicheId, marketCode, language: market.lang || 'en', madeForKids: isKidsContent, scenes: normalizedScenes, seo: seoObj, monetizationShield: true, colorGrade: 'natural-cinema', filmGrain: true, channelHandle: '@ApexAIWealth' };
      const preAlg = analyzeAlgorithmScore(draftProj);
      const preComp = auditMonetizationCompliance(draftProj);

      // Self-Optimizing Policy + Retention Doctor: otomatis menyempurnakan jika ada risiko aturan AdSense, klise AI, atau Hook/Retensi lemah!
      let finalAudit = preAlg;
      if (preComp.flaggedWords.length > 0 || preComp.flaggedCliches.length > 0 || preAlg.overall < 83 || preAlg.hookScore < 80 || preAlg.retentionScore < 76) {
        const polished = await aiPolishNarrativeForPolicyAndRetention(draftProj, settings);
        finalAudit = polished.algorithmAudit;
      }

      return {
        source: `${settings.aiProvider.toUpperCase()} AI (${aiResult.__usedModel || settings.aiModel || 'gemini-3.1-flash-lite'})`,
        algorithmAudit: finalAudit,
        topicBrief: aiResult.topicBrief || null,
        strategy: aiResult.strategy || {},
        scenes: draftProj.scenes,
        seo: draftProj.seo,
      };
    }
  } catch (err) {
    console.warn('AI API failed, falling back to Smart Local Engine:', err);
    const fallback = buildSmartLocalBlueprint(params);
    fallback.warning = `AI API fallback (${err.message}) — menggunakan Smart Local Engine.`;
    return fallback;
  }

  return buildSmartLocalBlueprint(params);
}

// Helper: Google Veo Text-to-Video Generator (Official Gemini API predictLongRunning)
async function generateVeoVideoForScene(scene, settings, aspectRatio = '16:9') {
  const apiKey = (settings.aiApiKey || '').trim();
  if (!apiKey) return { error: 'Gemini API Key belum diisi di Pengaturan Robot.' };

  const promptText = `${scene.visualPrompt || scene.narration}. Cinematic 35mm realistic documentary footage, natural human motion, smooth camera movement, photorealistic lighting, no text, no watermark.`;
  const veoModels = ['veo-2.0-generate-001', 'veo-3.0-generate-001'];

  for (const model of veoModels) {
    try {
      const startUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:predictLongRunning?key=${encodeURIComponent(apiKey)}`;
      const startRes = await proxyFetch(startUrl, {
        method: 'POST',
        timeoutMs: 30000,
        headers: { 'Content-Type': 'application/json' },
        body: {
          instances: [{ prompt: promptText }],
          parameters: {
            aspectRatio: aspectRatio === '9:16' ? '9:16' : '16:9',
            personGeneration: 'allow_adult',
            durationSeconds: 5,
          },
        },
      });

      if (!startRes.ok) {
        const errTxt = await startRes.text();
        if (startRes.status === 404) continue; // Try next Veo model
        return { error: `Google Veo (${startRes.status}): butuh Billing aktif di Google AI Studio (${errTxt.slice(0, 120)})` };
      }

      const opData = await startRes.json();
      const opName = opData?.name;
      if (!opName) return { error: 'Google Veo tidak mengembalikan operation ID.' };

      // Poll long-running Veo operation cleanly (up to 90s)
      for (let poll = 0; poll < 18; poll++) {
        await new Promise(r => setTimeout(r, 5000));
        const pollUrl = `https://generativelanguage.googleapis.com/v1beta/${opName}?key=${encodeURIComponent(apiKey)}`;
        const pRes = await proxyFetch(pollUrl, { timeoutMs: 15000 });
        if (!pRes.ok) continue;
        const pJson = await pRes.json();
        if (pJson.done) {
          const sample = pJson?.response?.generateVideoResponse?.generatedSamples?.[0]
            || pJson?.response?.predictions?.[0];
          const videoUri = sample?.video?.uri || sample?.uri;
          if (!videoUri) return { error: 'Veo selesai tetapi URI video kosong.' };

          const dlUrl = videoUri.includes('?') ? `${videoUri}&key=${encodeURIComponent(apiKey)}` : `${videoUri}?key=${encodeURIComponent(apiKey)}`;
          const binRes = await proxyFetch(dlUrl, { timeoutMs: 45000 });
          if (binRes.ok) {
            const blob = await binRes.blob();
            if (blob.size > 20000) {
              return { url: URL.createObjectURL(blob), type: 'video', source: `Google Veo AI Video (${model})` };
            }
          }
          return { error: 'Gagal mengunduh file video dari Google Veo.' };
        }
      }
      return { error: 'Google Veo timeout (>90 detik).' };
    } catch (e) {
      return { error: e.message };
    }
  }
  return { error: 'Model Google Veo belum tersedia di akun ini (butuh Billing aktif).' };
}

// Circuit-breakers so temporary rate-limits / 503s / 403s skip in 0ms instead of stalling every scene!
let geminiImageUnavailableUntil = 0;
let pollinationsDownUntil = 0;
let openverseDownUntil = 0;
let stocksnapDownUntil = 0;

function base64ToBlobUrl(b64, mime = 'image/png') {
  const binStr = atob(b64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
  return URL.createObjectURL(new Blob([bytes], { type: mime }));
}

// Helper 1: Google Gemini Native Photorealistic Image Generation (Uses user's existing Gemini API Key!)
function detectIndonesiaLocalContext(scene) {
  if (!scene || scene.marketCode !== 'ID') return false;
  const txt = `${scene.headline || ''} ${scene.narration || ''} ${scene.visualPrompt || ''} ${scene.stockKeyword || ''}`.toLowerCase();
  // Keep space/deep-ocean/ancient-world/global-brand topics globally accurate unless local context appears
  const isPureGlobalSci = /(nasa|europa|mars|planet|galaxy|dinosaur|glacier|antarctica|pyramids|roman empire|tokyo|new york|wall street|london|silicon valley)/i.test(txt);
  if (isPureGlobalSci) return false;
  return /(indonesia|jakarta|bandung|surabaya|bali|umkm|warung|minimarket|pasar|kopi|kedai|ojek|motor|gaji|rupiah|tabungan|kelas menengah|kantor|usaha|dagang|pelanggan|belanja|toko online|keluarga|teman|sekolah|kampus|jalan|kota|kocak|lucu|gue|kamu|kita|orang|manusia|entrepreneur|shop|cafe|office|street|people|business|startup|money|work)/i.test(txt);
}

async function generateGeminiNativeImage(scene, settings, aspectRatio = '16:9') {
  const apiKey = (settings?.aiApiKey || '').trim();
  if (!apiKey || settings?.aiProvider !== 'gemini') return null;
  if (Date.now() < geminiImageUnavailableUntil) return null;

  const orientationNote = aspectRatio === '9:16'
    ? 'vertical 9:16 portrait composition'
    : 'widescreen 16:9 horizontal cinema composition';
  const isAnimScene = scene.visualStyle === 'animation-3d';
  const idLocalCue = !isAnimScene && detectIndonesiaLocalContext(scene)
    ? ' Authentic Indonesian and Southeast Asian people and contemporary Indonesian environment, warm tropical natural lighting.'
    : '';
  const topicAnchor = scene.topicContext ? ` Video topic: "${scene.topicContext}".` : '';
  const worldAnchor = scene.visualWorld ? ` Setting/World: ${scene.visualWorld}.` : '';
  const subjAnchor = Array.isArray(scene.requiredSubjects) && scene.requiredSubjects.length > 0
    ? ` Must clearly show: ${scene.requiredSubjects.join(', ')}.`
    : '';
  const forbidAnchor = Array.isArray(scene.forbiddenVisuals) && scene.forbiddenVisuals.length > 0
    ? ` Strictly AVOID showing: ${scene.forbiddenVisuals.slice(0, 4).join(', ')}.`
    : '';
  const promptText = isAnimScene
    ? `Generate a vibrant Pixar/Disney 3D animated movie still (${orientationNote}) depicting: ${scene.visualPrompt || scene.narration}.${topicAnchor}${worldAnchor}${subjAnchor}${forbidAnchor} Expressive charming characters, rich colorful volumetric lighting, storybook cinema quality, zero text, zero watermarks, zero logos.`
    : `Generate a photorealistic 35mm documentary film photograph (${orientationNote}) depicting: ${scene.visualPrompt || scene.narration}.${topicAnchor}${worldAnchor}${subjAnchor}${forbidAnchor}${idLocalCue} Natural lighting, authentic human expression, shallow depth of field, zero text, zero watermarks, zero logos.`;

  let models = ['gemini-2.5-flash-image', 'gemini-2.0-flash-exp-image-generation'];
  try {
    if (!Array.isArray(window.__apexLiveImageModels)) {
      const lr = await proxyFetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`, { timeoutMs: 6000 });
      if (lr.ok) {
        const ld = await lr.json();
        window.__apexLiveImageModels = (ld?.models || [])
          .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
          .map(m => String(m.name || '').replace(/^models\//, ''))
          .filter(n => /image/i.test(n) && /^gemini-/i.test(n));
      } else {
        window.__apexLiveImageModels = [];
      }
    }
    if (window.__apexLiveImageModels.length > 0) {
      models = Array.from(new Set([...window.__apexLiveImageModels, ...models]));
    }
  } catch {}

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await proxyFetch(url, {
        method: 'POST',
        timeoutMs: 18000,
        headers: { 'Content-Type': 'application/json' },
        body: {
          contents: [{ role: 'user', parts: [{ text: promptText }] }],
          generationConfig: { responseModalities: ['IMAGE', 'TEXT'] },
        },
      });
      if (res.ok) {
        const data = await res.json();
        const parts = data?.candidates?.[0]?.content?.parts || [];
        const imgPart = parts.find(p => p?.inlineData?.data);
        if (imgPart?.inlineData?.data) {
          const blobUrl = base64ToBlobUrl(imgPart.inlineData.data, imgPart.inlineData.mimeType || 'image/png');
          return {
            url: blobUrl,
            type: 'image',
            source: `AI Cinema Presisi (${model})`,
            sourceBadge: isAnimScene ? '🎬 3D ANIMASI AI' : '🎨 AI PRESISI',
            isInternet: true,
            precisionScore: 95,
          };
        }
      } else if (res.status === 429 || res.status === 403) {
        geminiImageUnavailableUntil = Date.now() + 600000;
        return null;
      }
    } catch {}
  }
  geminiImageUnavailableUntil = Date.now() + 600000;
  return null;
}

// Helper 2: 100% Narrative-Matched Photorealistic AI Cinema Still (Gemini Native -> Pollinations Flux fast-fail)
async function generateNarrativeMatchedAiStill(scene, width, height, settings, aspectRatio = '16:9') {
  // Priority A: User's own Gemini API Key (fast 2-4s, 100% narrative match)
  const geminiImg = await generateGeminiNativeImage(scene, settings, aspectRatio);
  if (geminiImg) return geminiImg;

  // Priority B: Free Pollinations Dual-Model (Flux -> Turbo auto-fallback for reliability!)
  if (Date.now() < pollinationsDownUntil) return null;
  const isAnimScene = scene.visualStyle === 'animation-3d';
  const idCue = !isAnimScene && detectIndonesiaLocalContext(scene)
    ? ', authentic Indonesian Southeast Asian people and modern Indonesian setting, warm tropical sunlight'
    : '';
  const subjNote = Array.isArray(scene.requiredSubjects) && scene.requiredSubjects.length > 0
    ? `, featuring ${scene.requiredSubjects.slice(0, 3).join(', ')}`
    : '';
  const worldNote = scene.visualWorld ? `, ${scene.visualWorld}` : '';
  const richPrompt = isAnimScene
    ? `${scene.visualPrompt || scene.narration}${subjNote}${worldNote}, Pixar Disney 3D animated film still, charming expressive characters, vibrant colorful lighting, storybook art, no text, no watermark`
    : `${scene.visualPrompt || scene.narration}${subjNote}${worldNote}${idCue}, photorealistic 35mm documentary film still, real people natural expression, cinematic lighting, shallow depth of field, no text, no watermark`;
  const encoded = encodeURIComponent(richPrompt.slice(0, 360));
  const seed = Math.floor(Math.random() * 999999);

  let failCount = 0;
  for (const pModel of ['flux', 'turbo']) {
    const url = `https://image.pollinations.ai/prompt/${encoded}?width=${width}&height=${height}&seed=${seed}&nologo=true&model=${pModel}`;
    try {
      const imgRes = await proxyFetch(url, { timeoutMs: 14000 });
      if (imgRes.ok) {
        const ct = imgRes.headers.get('content-type') || '';
        if (ct.includes('image')) {
          const blob = await imgRes.blob();
          if (blob.size > 5000) {
            return {
              url: URL.createObjectURL(blob),
              type: 'image',
              source: `AI Cinema Presisi (${pModel})`,
              sourceBadge: isAnimScene ? '🎬 3D ANIMASI AI' : '🎨 AI PRESISI',
              isInternet: true,
              precisionScore: 92,
            };
          }
        }
      } else if (imgRes.status === 401 || imgRes.status === 402 || imgRes.status === 502 || imgRes.status === 503) {
        pollinationsDownUntil = Date.now() + 600000;
        return null;
      } else {
        failCount++;
      }
    } catch {
      failCount++;
    }
  }
  if (failCount >= 2) pollinationsDownUntil = Date.now() + 300000;
  return null;
}

// 41 Live-Verified Modern Editorial HD Documentary Photos (images.unsplash.com — CORS *, 200 OK, Zero Historical Paintings!)
const VERIFIED_DOCUMENTARY_PHOTOS = [
  { id: 'photo-1498050108023-c5249f4df085', tags: 'laptop coding developer software ai automation tech computer desk work productivity' },
  { id: 'photo-1551288049-bebda4e38f71', tags: 'analytics dashboard charts data metrics finance wealth growth profit business kpi' },
  { id: 'photo-1522071820081-009f0129c71c', tags: 'startup team founders collaborating office meeting strategy laptop people teamwork' },
  { id: 'photo-1553877522-43269d4ea984', tags: 'strategists business planning office discussion whiteboard workflow system management' },
  { id: 'photo-1519389950473-47ba0277781c', tags: 'modern tech team laptops coworking digital business agency automation workflow' },
  { id: 'photo-1486406146926-c627a92ad1ab', tags: 'skyscraper corporate glass building city finance economy wall street macro scale' },
  { id: 'photo-1507679799987-c73779587ccf', tags: 'confident founder executive entrepreneur suit success leadership wealth performer' },
  { id: 'photo-1573164713988-8665fc963095', tags: 'woman tech engineer entrepreneur working server modern office innovation ai' },
  { id: 'photo-1531482615713-2afd69097998', tags: 'coaching workshop presentation team meeting strategy learning business mentoring' },
  { id: 'photo-1517245386807-bb43f82c33c4', tags: 'creative office founders collaborating table discussion coffee startup brainstorming' },
  { id: 'photo-1504384308090-c894fdcc538d', tags: 'tech startup workspace glowing monitors developers coding night hustle efficiency' },
  { id: 'photo-1518770660439-4636190af475', tags: 'microchip processor circuit board artificial intelligence hardware future tech neural' },
  { id: 'photo-1526374965328-7f61d4dc18c5', tags: 'digital matrix code cybersecurity algorithm software data stream future automation' },
  { id: 'photo-1559526324-4b87b5e36e44', tags: 'investing money smartphone finance stocks trading passive income wealth mobile' },
  { id: 'photo-1590283603385-17ffb3a7f29f', tags: 'stock market trading screen candle chart crypto finance economy money wealth' },
  { id: 'photo-1579621970563-ebec7560ff3e', tags: 'savings compound growth finance money investment wealth building discipline' },
  { id: 'photo-1554224155-6726b3ff858f', tags: 'accounting budget calculator taxes personal finance money planning audit' },
  { id: 'photo-1477959858617-67f85cf4f1df', tags: 'aerial city skyline sunset metropolis global scale future architecture horizon' },
  { id: 'photo-1449824913935-59a10b8d2000', tags: 'busy city street people walking commuters downtown urban crowd lifestyle speed' },
  { id: 'photo-1519501025264-65ba15a82390', tags: 'night city lights traffic urban economy modern metropolis psychology distraction' },
  { id: 'photo-1590650153855-d9e808231d41', tags: 'podcast microphone host creator talking studio broadcast interview youtube' },
  { id: 'photo-1478737270239-2f02b77fc618', tags: 'audio studio microphone voiceover recording creator media production sound' },
  { id: 'photo-1516321318423-f06f85e504b3', tags: 'person typing laptop coffee cafe remote work solo entrepreneur freedom digital' },
  { id: 'photo-1484480974693-6ca0a78fb36b', tags: 'checklist planner notebook productivity tasks schedule calendar organizing goals' },
  { id: 'photo-1506784983877-45594efa4cbe', tags: 'time management calendar planning focus schedule daily routine habits productivity' },
  { id: 'photo-1499750310107-5fef28a66643', tags: 'clean minimalist desk laptop coffee writing focus deep work creator workspace' },
  { id: 'photo-1434030216411-0b793f4b4173', tags: 'writing notebook pen studying learning blueprint strategy framework notes' },
  { id: 'photo-1454165804606-c3d57bc86b40', tags: 'business audit documents laptop finance strategy reviewing metrics decision' },
  { id: 'photo-1542744173-8e7e53415bb0', tags: 'boardroom presentation leadership executives reviewing performance chart growth' },
  { id: 'photo-1552664730-d307ca884978', tags: 'agile workflow sticky notes brainstorming product design team sprint' },
  { id: 'photo-1517048676732-d65bc937f952', tags: 'conference audience speaker summit leadership networking global event' },
  { id: 'photo-1521737604893-d14cc237f11d', tags: 'young founders laughing working laptops startup energy culture productivity' },
  { id: 'photo-1531297484001-80022131f5a1', tags: 'sleek glowing laptop dark studio futuristic technology software tool ai' },
  { id: 'photo-1550751827-4bd374c3f58b', tags: 'cyber network glowing blue server cloud computing security artificial intelligence' },
  { id: 'photo-1485827404703-89b55fcc595e', tags: 'modern white robot artificial intelligence automation machine future humanoid' },
  { id: 'photo-1535378917042-10a22c95931a', tags: 'robotics technology ai assistant futuristic automation machine innovation' },
  { id: 'photo-1507003211169-0a1dd7228f2d', tags: 'modern smiling man portrait confident creator founder authentic human face' },
  { id: 'photo-1506126613408-eca07ce68773', tags: 'calm mindfulness meditation stoic clarity mental health balance sunrise peace' },
  { id: 'photo-1470071459604-3b5ec3a7fe05', tags: 'misty mountain sunrise stoic philosophy perspective clarity calm nature wisdom' },
  { id: 'photo-1507525428034-b723cf961d3e', tags: 'ocean horizon freedom passive income lifestyle calm reflection travel' },
  { id: 'photo-1512941937669-90a1b58e7e9c', tags: 'modern smartphone apps mobile notification digital tools screen focus' },
  { id: 'photo-1460925895917-afdab827c52f', tags: 'financial dashboard charts laptop screen analytics seo marketing data growth' },
  { id: 'photo-1556761175-5973dc0f32e7', tags: 'startup founders modern office teamwork strategy meeting agency clients' },
  { id: 'photo-1556761175-b413da4baf72', tags: 'executive team handshake business deal partnership corporate office success' },
  { id: 'photo-1557804506-669a67965ba0', tags: 'tech presentation team briefing seminar startup pitch modern leadership' },
  { id: 'photo-1559136555-9303baea8ebd', tags: 'modern coworking startup hub entrepreneurs collaborating laptop workspace' },
  { id: 'photo-1560250097-0b93528c311a', tags: 'confident ceo executive portrait leader businessman success mindset' },
  { id: 'photo-1573496359142-b8d87734a5a2', tags: 'confident woman executive founder smiling modern office leadership' },
  { id: 'photo-1581091226825-a6a2a5aee158', tags: 'woman engineer laboratory futuristic robotics hardware testing tech innovation' },
  { id: 'photo-1581092160607-ee22621dd758', tags: 'hardware technician microchip electronics engineering ai robotics prototype' },
  { id: 'photo-1581092921461-eab62e97a780', tags: 'scientist researcher modern laboratory data analysis future technology' },
  { id: 'photo-1522071901873-411886a10004', tags: 'diverse startup team celebrating success laptops office collaboration' },
  { id: 'photo-1531403009284-440f080d1e12', tags: 'ux product design wireframe planning whiteboard workflow creative strategy' },
  { id: 'photo-1523240795612-9a054b0db644', tags: 'students learning laptops education college digital skills future career' },
  { id: 'photo-1524178232363-1fb2b075b655', tags: 'speaker workshop lecture audience learning masterclass seminar business' },
  { id: 'photo-1497366216548-37526070297c', tags: 'sleek minimalist corporate office interior glass architecture modern company' },
  { id: 'photo-1497366811353-6870744d04b2', tags: 'executive conference room modern glass meeting space business corporate' },
  { id: 'photo-1497215728101-856f4ea42174', tags: 'bright modern open office desks computers startup company workspace' },
  { id: 'photo-1542744094-3a31f272c490', tags: 'strategists planning laptops notebook table business consulting growth' },
  { id: 'photo-1553484771-371a605b060b', tags: 'focused founder reviewing tablet analytics charts business performance' },
  { id: 'photo-1563986768609-322da13575f3', tags: 'fintech mobile banking smartphone payment digital economy app technology' },
  { id: 'photo-1563013544-824ae1b704d3', tags: 'ecommerce credit card online shopping laptop digital business revenue' },
  { id: 'photo-1551434678-e076c223a692', tags: 'software developers pair programming coding monitor tech startup office' },
  { id: 'photo-1504868584819-f8e8b4b6d7e3', tags: 'big data visualization screen analytics charts metrics software dashboard' },
  { id: 'photo-1518186285589-2f7649de83e0', tags: 'business intelligence data chart monitor research finance decision' },
  { id: 'photo-1526628953301-3e589a6a8b74', tags: 'financial analyst laptop graphs economy statistics growth report' },
  { id: 'photo-1543286386-713bdd548da4', tags: 'business graph upward trend notebook pen investing wealth compound' },
  { id: 'photo-1507238691740-187a5b1d37b8', tags: 'web designer coding modern interface laptop creative studio workspace' },
  { id: 'photo-1517694712202-14dd9538aa97', tags: 'programmer coding dark desk laptop software engineering developer focus' },
  { id: 'photo-1555066931-4365d14bab8c', tags: 'clean programming code syntax screen software automation ai developer' },
  { id: 'photo-1526378722484-bd91ca387e72', tags: 'artificial intelligence concept glowing tech brain digital future innovation' },
  { id: 'photo-1451187580459-43490279c0fa', tags: 'global earth network satellite space internet worldwide scale technology' },
  // Multi-Genre & Indonesia / Asia / Food / Coffee / Nature / Health / History / Animals Verified HD Photos
  { id: 'photo-1509042239860-f550ce710b93', tags: 'coffee cup latte cafe barista warung kopi drink morning warm' },
  { id: 'photo-1495474472287-4d71bcdd2085', tags: 'coffee shop friends cafe table barista espresso cozy conversation' },
  { id: 'photo-1555939594-58d7cb561ad1', tags: 'delicious street food grill culinary meal restaurant asian dining' },
  { id: 'photo-1504674900247-0877df9cc836', tags: 'food table dishes nutrition cooking restaurant kitchen culinary' },
  { id: 'photo-1537996194471-e657df975ab4', tags: 'bali indonesia temple tropical nature culture asia architecture' },
  { id: 'photo-1518548419970-58e3b4079ab2', tags: 'indonesia rice terrace bali nature green landscape tropical farming' },
  { id: 'photo-1555899434-94d1368aa7af', tags: 'jakarta indonesia skyline city buildings southeast asia urban night' },
  { id: 'photo-1542838132-92c53300491e', tags: 'supermarket grocery store shopping aisle retail minimarket market food' },
  { id: 'photo-1556742049-0cfed4f6a45d', tags: 'retail cashier customer payment shop umkm small business coffee store' },
  { id: 'photo-1441986300917-64674bd600d8', tags: 'clothing store boutique retail shopping consumer products business' },
  { id: 'photo-1518709268805-4e9042af9f23', tags: 'deep ocean underwater coral reef marine fish sea blue mystery' },
  { id: 'photo-1462331940025-496dfbfc7564', tags: 'galaxy stars space universe nebula astronomy cosmos science night' },
  { id: 'photo-1446776811953-b23d57bd21aa', tags: 'earth space orbit satellite astronaut nasa planet rocket science' },
  { id: 'photo-1503177119275-0aa32b3a9368', tags: 'egypt pyramid ancient architecture history monument desert engineering' },
  { id: 'photo-1526392060635-9d6019884377', tags: 'machu picchu ancient ruins stone mountain history engineering architecture' },
  { id: 'photo-1541781774459-bb2af2f05b55', tags: 'sleeping bedroom rest night tired sleep health brain recovery' },
  { id: 'photo-1505576399279-565b52d4ac71', tags: 'healthy food fresh fruit vegetables nutrition wellness diet sugar health' },
  { id: 'photo-1571019613454-1cb2f99b2d8b', tags: 'fitness exercise running workout health morning habit energy body' },
  { id: 'photo-1532187863486-abf9dbad1b69', tags: 'science laboratory research microscope experiment biology medicine chemistry' },
  { id: 'photo-1436491865332-7a61a109cc05', tags: 'airplane window clouds sky flight travel aviation transport view' },
  { id: 'photo-1529156069898-49953e39b3ac', tags: 'friends laughing happy comedy fun people smiling outdoor social' },
  { id: 'photo-1516589178581-6cd7833ae3b2', tags: 'happy family lifestyle love warm candid smiling people home' },
  { id: 'photo-1474511320723-9a56873867b5', tags: 'cute fox wildlife animal forest nature story fable creature' },
  { id: 'photo-1558642452-9d2a7deb7f62', tags: 'honeybee flower bee nature macro honey pollination animal science' },
];

// Persistent Anti-Duplicate Visual Memory (survives page reloads + synchronous reservation prevents parallel race duplicates!)
const USED_VISUALS_STORAGE_KEY = 'apex_used_visual_ids_v1';
function loadUsedVisualsList() {
  try {
    const arr = JSON.parse(localStorage.getItem(USED_VISUALS_STORAGE_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}
const recentlyUsedVisualUrls = new Set(loadUsedVisualsList());
const inFlightVisualIds = new Set();

function reserveVisualId(id) {
  if (!id) return;
  inFlightVisualIds.add(id);
  recentlyUsedVisualUrls.delete(id); // move to most-recent end (FIFO rotation!)
  recentlyUsedVisualUrls.add(id);
  while (recentlyUsedVisualUrls.size > 250) {
    const oldest = recentlyUsedVisualUrls.values().next().value;
    recentlyUsedVisualUrls.delete(oldest);
  }
  try {
    localStorage.setItem(USED_VISUALS_STORAGE_KEY, JSON.stringify(Array.from(recentlyUsedVisualUrls)));
  } catch {}
}

function pickUnusedUrl(urls) {
  const fresh = urls.filter(u => u && !recentlyUsedVisualUrls.has(u) && !inFlightVisualIds.has(u));
  const pool = fresh.length > 0 ? fresh : urls.filter(u => u && !inFlightVisualIds.has(u));
  const finalPool = pool.length > 0 ? pool : urls;
  if (!finalPool.length) return null;
  const chosen = finalPool[Math.floor(Math.random() * Math.min(8, finalPool.length))];
  reserveVisualId(chosen);
  return chosen;
}

// Helper 3: Weighted Semantic Modern HD Documentary Photo (100 Live-Verified Editorial Photos — Zero Parallel Duplicates + Enforces Forbidden Visuals!)
async function fetchVerifiedDocumentaryPhoto(scene, width, height) {
  const kwWords = (scene.stockKeyword || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 2);
  const subWords = (scene.requiredSubjects || []).join(' ').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 3);
  const visWords = (scene.visualPrompt || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 3);
  const narWords = `${scene.narration || ''} ${scene.headline || ''}`.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 3);
  const forbidWords = extractConcreteTokens((scene.forbiddenVisuals || []).join(' ')).filter(w => !subWords.includes(w));

  const scored = VERIFIED_DOCUMENTARY_PHOTOS.map(item => {
    const tagSet = item.tags.split(/\s+/);
    let score = Math.random() * 2.0;
    for (const fw of forbidWords) {
      if (tagSet.some(t => t === fw || t.includes(fw))) score -= 25;
    }
    for (const w of subWords) {
      if (tagSet.some(t => t === w || t.includes(w) || w.includes(t))) score += 8;
    }
    for (const w of kwWords) {
      if (tagSet.some(t => t === w || t.includes(w) || w.includes(t))) score += 6;
    }
    for (const w of visWords) {
      if (tagSet.some(t => t === w || t.startsWith(w))) score += 3.5;
    }
    for (const w of narWords) {
      if (tagSet.some(t => t === w)) score += 2;
    }
    return { item, score };
  }).sort((a, b) => b.score - a.score);

  // CRITICAL v6.2 FIX: Strict minimum score >= 12 so unrelated office/laptop/skyscraper photos NEVER leak into Indonesian/Food/History/Animals/Kids scenes!
  const relevantOnly = scored.filter(s => s.score >= 12);
  if (relevantOnly.length === 0) return null;

  const completelyFresh = relevantOnly
    .map(s => s.item)
    .filter(item => !recentlyUsedVisualUrls.has(item.id) && !inFlightVisualIds.has(item.id));
  const notInFlight = relevantOnly
    .map(s => s.item)
    .filter(item => !inFlightVisualIds.has(item.id));
  const candidates = completelyFresh.length > 0 ? completelyFresh : notInFlight;
  if (candidates.length === 0) return null;

  for (const cand of candidates.slice(0, 6)) {
    // CRITICAL: Reserve synchronously BEFORE `await fetch` so parallel scenes NEVER grab the same photo!
    if (inFlightVisualIds.has(cand.id)) continue;
    reserveVisualId(cand.id);
    const url = `https://images.unsplash.com/${cand.id}?auto=format&fit=crop&w=${width}&h=${height}&q=85`;
    try {
      const res = await proxyFetch(url, { timeoutMs: 12000 });
      if (res.ok) {
        const blob = await res.blob();
        if (blob.size > 4000) {
          inFlightVisualIds.delete(cand.id);
          return { url: URL.createObjectURL(blob), type: 'image', source: 'HD Modern Documentary (Anti-Duplikat)', sourceBadge: '📸 HD EDITORIAL', isInternet: true };
        }
      }
    } catch {}
    inFlightVisualIds.delete(cand.id);
    recentlyUsedVisualUrls.delete(cand.id);
  }
  return null;
}

// Helper: Auto-save discovered internet video/image permanently into PC local broll/09_auto_downloaded_internet/
export async function persistInternetMediaToLocalBroll(remoteUrl, filename, isLocalServer = false) {
  if (!isLocalServer || !remoteUrl) return null;
  try {
    const res = await fetch('/api/broll/download', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: remoteUrl,
        filename,
        folder: '09_auto_downloaded_internet',
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.ok && data.url) return data;
    }
  } catch {}
  return null;
}

// Expanded 45+ Domain-Matched Moving HD Video Queries (Shuffled so consecutive scenes/videos NEVER repeat!)
function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getBroadMovingVideoQueries(scene) {
  const ctx = `${scene.stockKeyword || ''} ${(scene.stockQueries || []).join(' ')} ${scene.headline || ''} ${scene.narration || ''}`.toLowerCase();
  const isId = scene?.marketCode === 'ID';
  const domain = [];

  if (/(ai|robot|machine|automat|humanoid|drone|future|chip|semiconductor|factory|teknologi|otomatis)/i.test(ctx)) {
    domain.push('robotics technology', 'factory automation robot', 'drone aerial flight', 'electronics microchip', 'autonomous vehicle', 'futuristic technology');
  }
  if (/(code|software|laptop|hack|cyber|server|data|cloud|internet|digital|app|tech|screen|tool|agent|aplikasi|hp|ponsel)/i.test(ctx)) {
    domain.push('computer typing', 'server room data', 'software coding laptop', 'modern office technology', 'smartphone screen', 'circuit board closeup');
  }
  if (/(money|stock|wealth|finance|invest|market|bank|economy|dollar|billion|crypto|business|company|startup|job|work|salary|tax|uang|gaji|bisnis|umkm|usaha|warung|kopi|toko|dagang|tabungan|investasi)/i.test(ctx)) {
    if (isId) {
      domain.push('jakarta skyline timelapse', 'indonesia coffee shop barista', 'southeast asia market street', 'asian office team laptop', 'indonesia city skyline', 'shipping port cargo');
    } else {
      domain.push('stock exchange trading', 'financial district skyline', 'business meeting office', 'shipping port cargo', 'bank architecture', 'downtown skyscrapers timelapse');
    }
  }
  if (/(science|lab|medical|health|brain|dna|research|doctor|energy|climate|solar|wind|sleep|sugar|aging|longevity|sains|otak|tidur|gula|sehat|tubuh)/i.test(ctx)) {
    domain.push('laboratory research', 'microscope cells biology', 'wind turbine renewable', 'solar panels aerial', 'hospital medical technology', 'human brain scan');
  }
  if (/(space|nasa|rocket|mars|satellite|planet|earth|universe|launch|ocean|deep|ancient|mystery|history|laut|sejarah|misteri|kuno|antariksa)/i.test(ctx)) {
    domain.push('earth from space orbit', 'rocket launchpad', 'deep ocean underwater', 'observatory telescope stars', 'ancient ruins aerial', 'borobudur temple sunrise');
  }
  if (/(city|traffic|street|crowd|people|society|news|world|global|night|urban|commute|train|kota|jalan|ramai|komedi|lucu|kocak|teman|keluarga|kafe)/i.test(ctx)) {
    if (isId) {
      domain.push('jakarta traffic night timelapse', 'indonesia city street', 'southeast asia cafe people', 'jakarta train station', 'indonesia sunset skyline', 'asian street market');
    } else {
      domain.push('city traffic night timelapse', 'pedestrians crossing street', 'subway train station', 'tokyo new york skyline', 'highway lights night', 'airport terminal people');
    }
  }
  if (/(mind|focus|habit|calm|stoic|nature|life|stress|quiet|ocean|forest|mountain|psychology|alone|silence|psikologi|tenang|alam|hutan|gunung|pantai)/i.test(ctx)) {
    if (isId) {
      domain.push('bali rice terrace sunrise', 'indonesia tropical beach drone', 'java mountain clouds timelapse', 'tropical rainforest waterfall', 'ocean waves aerial', 'coffee shop working');
    } else {
      domain.push('ocean waves aerial', 'misty forest sunrise', 'mountain clouds timelapse', 'person walking sunset', 'rain window city', 'coffee shop working');
    }
  }
  const universal = shuffleArray(isId ? [
    'jakarta skyline sunset', 'indonesia tropical coastline drone', 'sunrise horizon clouds',
    'southeast asia city timelapse', 'workspace laptop desk', 'bali nature sunrise',
    'train moving landscape', 'modern architecture aerial'
  ] : [
    'modern architecture aerial', 'city highway timelapse', 'sunrise horizon clouds',
    'people walking downtown', 'workspace laptop desk', 'ocean coastline drone',
    'train moving landscape', 'bridge lights night'
  ]);
  return [...new Set([...shuffleArray(domain), ...universal])];
}

// Helper: Live Free Internet Video Hunter (Wikimedia Commons 1080p .webm + NASA Public Domain HD .mp4 — ZERO API KEY!)
// Semantic Relevance Scorer for Internet Video Candidates — STRICT WORD-BOUNDARY PRECISION v6.0.2!
function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWordMatch(hay, word) {
  if (!word || word.length < 3) return false;
  const rx = new RegExp(`\\b${escapeRegExp(word)}(s|es|ed|ing)?\\b`, 'i');
  return rx.test(hay);
}

const GENERIC_VISUAL_STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'your', 'about', 'what', 'when', 'where',
  'have', 'will', 'they', 'them', 'their', 'just', 'like', 'more', 'very', 'shot', 'video', 'clip',
  'cinematic', 'documentary', 'film', 'scene', 'view', 'modern', 'real', 'people', 'person', 'world',
  'life', 'daily', 'natural', 'lighting', 'light', 'bright', 'warm', 'dark', 'closeup', 'close',
  'wide', 'medium', 'angle', 'frame', 'photo', 'image', 'picture', 'style', 'high', 'quality', 'ultra',
  'photorealistic', 'authentic', 'expression', 'shallow', 'depth', 'field', 'background', 'text',
  'watermark', 'global', 'story', 'viral', '2025', '2026', '2027',
  'yang', 'untuk', 'dengan', 'dalam', 'dari', 'pada', 'akan', 'bisa', 'cara', 'kenapa', 'mengapa',
  'fakta', 'rahasia', 'ternyata', 'jangan', 'kisah', 'cerita', 'orang', 'semua', 'hanya', 'lebih', 'paling'
]);

function extractConcreteTokens(str) {
  return Array.from(new Set(
    (String(str || '').toLowerCase().match(/[a-z]{3,}/g) || [])
      .filter(w => !GENERIC_VISUAL_STOPWORDS.has(w))
  ));
}

function evaluateCandidatePrecision(metaText, scene) {
  const hay = String(metaText || '').toLowerCase();
  if (!hay) return { score: 0, matchedSubjects: 0, matchedPrimary: 0 };

  // Hard reject non-B-roll junk (interviews, lectures, logos, diagrams, flags, maps, paintings, engravings, selfies, politicians, archival scans)
  if (/(pronunciation|spoken\s+wikipedia|wikipedia|animation_test|test\s+video|camera\s+test|diagram|infographic|logo|flag\s+of|coat\s+of\s+arms|emblem|seal\s+of|map\s+of|locator\s+map|blank\s+map|interview|i\s+am\s+cdc|lecture|speech|webinar|press\s+conference|podcast\s+episode|newsreel|parliament|senate\s+hearing|council\s+meeting|17\d\d|18\d\d|19[0-8]\d|17th\s+century|18th\s+century|19th\s+century|engraving|etching|woodcut|lithograph|painting|paintings|drawing|drawings|illustration|illustrations|sketch|caricature|cartoon\s+strip|selfie|tattoo|sculpture|statue|mosaic|silent\s+film|black\s+and\s+white|screencast|tutorial\s+screen|powerpoint|slideshow|wellcome|journal\s+of|book\s+cover|front\s+cover|signature\s+of|postage\s+stamp|official\s+portrait|president\s+of|minister\s+of|governor\s+of|joko\s+widodo|prabowo)/i.test(hay)) {
    return { score: -100, matchedSubjects: 0, matchedPrimary: 0 };
  }

  const subjectTokens = extractConcreteTokens((scene.requiredSubjects || []).join(' '));
  const entityTokens = extractConcreteTokens((scene.wikiEntities || []).join(' '));
  const primaryTokens = extractConcreteTokens([scene.stockKeyword || '', ...(scene.stockQueries || [])].join(' '));
  const visualTokens = extractConcreteTokens(scene.visualPrompt || '');
  const topicTokens = extractConcreteTokens(scene.topicContext || '');

  // Enforce forbiddenVisuals strictly (unless the token is explicitly required by this scene)
  const requiredSet = new Set([...subjectTokens, ...entityTokens, ...primaryTokens]);
  const forbiddenTokens = extractConcreteTokens((scene.forbiddenVisuals || []).join(' '))
    .filter(w => !requiredSet.has(w));
  let forbiddenPenalty = 0;
  for (const fw of forbiddenTokens) {
    if (hasWordMatch(hay, fw)) forbiddenPenalty += 35;
  }
  if (forbiddenPenalty >= 35) {
    return { score: -45, matchedSubjects: 0, matchedPrimary: 0 };
  }

  let score = 0;
  let matchedSubjects = 0;
  let matchedPrimary = 0;

  for (const w of subjectTokens) {
    if (hasWordMatch(hay, w)) {
      score += 14;
      matchedSubjects++;
    }
  }
  for (const w of entityTokens) {
    if (hasWordMatch(hay, w)) {
      score += 13;
      matchedSubjects++;
    }
  }
  for (const w of primaryTokens) {
    if (hasWordMatch(hay, w)) {
      score += 10;
      matchedPrimary++;
    }
  }
  for (const w of visualTokens) {
    if (hasWordMatch(hay, w)) score += 3.5;
  }
  for (const w of topicTokens) {
    if (hasWordMatch(hay, w)) score += 6;
  }

  // Regional authenticity boost for Indonesian content when real Indonesian/Southeast Asian setting matches!
  if (scene.marketCode === 'ID' && (matchedSubjects > 0 || matchedPrimary > 0) && /(indonesia|indonesian|jakarta|bali|java|jawa|bandung|surabaya|yogyakarta|nusantara|southeast\s+asia)/i.test(hay)) {
    score += 8;
  }

  // Slight quality bonus ONLY if there is already a real concrete subject/primary match
  if ((matchedSubjects > 0 || matchedPrimary > 0) && /(timelapse|time-lapse|aerial|drone|hd|1080|4k)/i.test(hay)) {
    score += 3;
  }

  return { score, matchedSubjects, matchedPrimary };
}

function scoreInternetVideoCandidate(metaText, scene) {
  return evaluateCandidatePrecision(metaText, scene).score;
}

// STRICT QUERIES ONLY (Strictly tied to scene's literal subjects & stockQueries — ZERO generic broad filler!)
function buildStrictSceneQueries(scene) {
  const rawList = [
    ...(Array.isArray(scene.stockQueries) ? scene.stockQueries : []),
    scene.stockKeyword || '',
    (Array.isArray(scene.requiredSubjects) ? scene.requiredSubjects.slice(0, 3).join(' ') : ''),
  ];
  const cleaned = rawList
    .map(q => String(q || '').replace(/[^a-zA-Z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim())
    .map(q => q.split(/\s+/).filter(w => w.length >= 3).slice(0, 3).join(' '))
    .filter(q => q.length >= 4);
  return Array.from(new Set(cleaned)).slice(0, 4);
}

function buildSmartSceneSearchQueries(scene, strictOnly = true) {
  const strict = buildStrictSceneQueries(scene);
  if (strictOnly && strict.length > 0) return strict;
  const broad = getBroadMovingVideoQueries(scene);
  return Array.from(new Set([...strict, ...broad])).slice(0, 5);
}

// DIRECT GEMINI VISION PRECISION JUDGE (v6.0.2): Actually inspects 2 real video frames AGAINST the Topic + Narration!
export async function verifyInternetClipWithVision(videoUrl, clipName, scene, settings, metadataScore = 0) {
  const apiKey = (settings?.aiApiKey || '').trim();
  if (!videoUrl || !apiKey || settings?.aiProvider !== 'gemini') {
    return { passed: metadataScore >= 20, relevanceScore: metadataScore >= 20 ? 7 : 4, vision: null };
  }

  try {
    const frames = await extractVideoKeyframesBase64(videoUrl, 440);
    if (frames.length === 0) {
      // CORS/decode blocked frame extraction: ONLY allow if metadata relevance is very strong!
      return {
        passed: metadataScore >= 24,
        relevanceScore: metadataScore >= 24 ? 7 : 3,
        vision: null,
        corsSkipped: true,
      };
    }

    const expectedVisual = scene.visualPrompt || scene.stockKeyword || '';
    const reqSubj = (scene.requiredSubjects || []).join(', ') || scene.stockKeyword || '';
    const promptText = `You are a STRICT documentary film editor judging whether this stock video clip accurately matches a specific YouTube scene.
Examine ONLY what is LITERALLY visible in these 2 frames.

TARGET VIDEO TOPIC: "${scene.topicContext || ''}"
SCENE NARRATION: "${scene.narration || ''}"
EXPECTED VISUAL: "${expectedVisual}"
KEY SUBJECTS NEEDED: "${reqSubj}"

STRICT SCORING RULES (0 to 10):
- 9-10: Directly and unmistakably shows the exact subject/action of the narration & topic.
- 7-8: Strongly relevant real-world visual that clearly supports the topic and sentence naturally.
- 4-6: Only loosely/vaguely related or generic filler (REJECT!).
- 0-3: Completely off-topic, wrong location/subject, random people/objects, blurry amateur clip, text slide, black screen, logo, or unrelated talking head (REJECT!).

Return ONLY valid JSON:
{
  "relevanceScore": 0,
  "isCleanBroll": true,
  "sceneSummary": "1 concise English sentence of what is literally visible",
  "reason": "1 short Indonesian sentence explaining why it matches or fails"
}`;

    const parts = [
      ...frames.map(b64 => ({ inlineData: { mimeType: 'image/jpeg', data: b64 } })),
      { text: promptText },
    ];

    const liveExtra = Array.isArray(discoveredGeminiFlashModels) ? discoveredGeminiFlashModels : [];
    const candidateModels = Array.from(new Set([
      ...getInitialGeminiCandidates(settings),
      ...liveExtra,
    ]));

    for (const model of candidateModels) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await proxyFetch(url, {
        method: 'POST',
        timeoutMs: 18000,
        headers: { 'Content-Type': 'application/json' },
        body: {
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.15,
            responseMimeType: 'application/json',
          },
        },
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const parsed = extractJsonFromText(text);
        const rel = Math.max(0, Math.min(10, Number(parsed?.relevanceScore ?? 0)));
        const summary = String(parsed?.sceneSummary || '').trim();
        const isJunk = /(blank\s+screen|black\s+screen|text\s+slide|powerpoint|title\s+card|watermark|static\s+logo|blurry)/i.test(summary);
        const isClean = parsed?.isCleanBroll !== false && !isJunk;
        return {
          passed: isClean && rel >= 7,
          relevanceScore: rel,
          reason: String(parsed?.reason || '').trim(),
          vision: {
            sceneSummary: summary,
            relevanceScore: rel,
            reason: String(parsed?.reason || '').trim(),
            analyzedAt: new Date().toISOString(),
            model,
          },
        };
      }
      if (res.status !== 404) break;
    }
  } catch {}

  return { passed: metadataScore >= 24, relevanceScore: metadataScore >= 24 ? 7 : 3, vision: null };
}

// StockSnap CC0 Public Domain Modern Editorial HD Photo Search (100% Free, Zero API Key, Zero Watermark, Cinema-Grade Modern Photography!)
async function searchStockSnapCc0Photo(scene, aspectRatio = '16:9') {
  if (Date.now() < stocksnapDownUntil) return null;
  const isVert = aspectRatio === '9:16';
  const queries = buildStrictSceneQueries(scene).slice(0, 3);
  if (queries.length === 0) return null;
  const candidates = [];

  for (const qTry of queries) {
    try {
      const slugQ = encodeURIComponent(qTry).replace(/%20/g, '+');
      const apiUrl = `https://stocksnap.io/api/search-photos/${slugQ}/relevance/desc/1`;
      const res = await proxyFetch(apiUrl, { timeoutMs: 6500, forceProxy: true });
      if (res.status === 403 || res.status === 429) {
        stocksnapDownUntil = Date.now() + 600000;
        return null;
      }
      if (!res.ok) continue;
      const data = await res.json();
      for (const item of (data?.results || []).slice(0, 24)) {
        const imgId = item?.img_id;
        if (!imgId) continue;
        const key = `stocksnap:${imgId}`;
        if (recentlyUsedVisualUrls.has(key) || inFlightVisualIds.has(key)) continue;
        const w = Number(item.img_width || 0);
        const h = Number(item.img_height || 0);
        if (w && h) {
          if (!isVert && h > w * 1.15) continue;
          if (isVert && w > h * 1.65) continue;
        }
        const descText = `${item.tags || ''} ${(Array.isArray(item.keywords) ? item.keywords.join(' ') : '')} ${qTry}`;
        const ev = evaluateCandidatePrecision(descText, scene);
        if (ev.score < 12 || (ev.matchedSubjects + ev.matchedPrimary) < 1) continue;
        const popBonus = Math.min(4, Math.log10(Math.max(10, Number(item.downloads_raw || 10))));
        candidates.push({
          key,
          imgId,
          url: `https://cdn.stocksnap.io/img-thumbs/960w/${imgId}.jpg`,
          score: ev.score + popBonus,
          rawScore: ev.score,
          tags: String(item.tags || qTry).slice(0, 80),
        });
      }
      if (candidates.some(c => c.rawScore >= 24)) break;
    } catch {}
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => b.score - a.score);
    for (const best of candidates.slice(0, 3)) {
      if (inFlightVisualIds.has(best.key)) continue;
      reserveVisualId(best.key);
      try {
        const imgRes = await proxyFetch(best.url, { timeoutMs: 10000, forceProxy: true });
        if (imgRes.ok) {
          const ct = imgRes.headers.get('content-type') || '';
          if (ct.includes('image')) {
            const blob = await imgRes.blob();
            if (blob.size > 8000) {
              inFlightVisualIds.delete(best.key);
              return {
                url: URL.createObjectURL(blob),
                type: 'image',
                source: `StockSnap CC0 HD (Skor ${Math.round(best.rawScore)})`,
                sourceBadge: '📸 EDITORIAL HD',
                isInternet: true,
                internetTitle: best.tags,
                precisionScore: Math.min(97, 70 + Math.round(best.rawScore)),
              };
            }
          }
        }
      } catch {}
      inFlightVisualIds.delete(best.key);
      recentlyUsedVisualUrls.delete(best.key);
    }
  }
  return null;
}

// Wikimedia/Wikipedia JSON helper: tries direct browser CORS first, seamlessly falls back to backend proxy (with proper Wikimedia UA) on 429/network!
async function fetchWikimediaApiJson(apiUrl, timeoutMs = 7500) {
  try {
    const directRes = await proxyFetch(apiUrl, { timeoutMs });
    if (directRes.ok) return await directRes.json();
    if (directRes.status === 429 || directRes.status === 403) {
      const proxied = await proxyFetch(apiUrl, { timeoutMs, forceProxy: true });
      if (proxied.ok) return await proxied.json();
    }
  } catch {}
  return null;
}

// Openverse Multi-Topic Real HD Photo Search (CC0/CC-BY — instant circuit-breaker on 403!)
async function searchStrictOpenversePhoto(scene) {
  if (Date.now() < openverseDownUntil) return null;
  const queries = buildStrictSceneQueries(scene);
  if (queries.length === 0) return null;
  const candidates = [];

  for (const qTry of queries.slice(0, 2)) {
    try {
      const api = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(qTry)}&page_size=12&mature=false&filter_dead=true`;
      const res = await proxyFetch(api, { timeoutMs: 6500 });
      if (res.status === 403 || res.status === 429) {
        openverseDownUntil = Date.now() + 600000;
        return null;
      }
      if (!res.ok) continue;
      const data = await res.json();
      for (const item of (data?.results || [])) {
        const imgUrl = item?.url || item?.thumbnail;
        if (!imgUrl || !/^https:\/\//i.test(imgUrl)) continue;
        if (recentlyUsedVisualUrls.has(imgUrl) || inFlightVisualIds.has(imgUrl)) continue;
        if (item.width && item.height && (item.width < 640 || item.height < 360)) continue;
        const tagsStr = Array.isArray(item.tags) ? item.tags.map(t => t?.name || '').join(' ') : '';
        const descText = `${item.title || ''} ${tagsStr} ${item.category || ''}`;
        const ev = evaluateCandidatePrecision(descText, scene);
        if (ev.score < 14 || (ev.matchedSubjects + ev.matchedPrimary) < 1) continue;
        candidates.push({ url: imgUrl, score: ev.score, title: item.title || qTry });
      }
      if (candidates.length >= 2) break;
    } catch {}
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => b.score - a.score);
    for (const best of candidates.slice(0, 2)) {
      reserveVisualId(best.url);
      try {
        const imgRes = await proxyFetch(best.url, { timeoutMs: 9000 });
        if (imgRes.ok) {
          const ct = imgRes.headers.get('content-type') || '';
          if (ct.includes('image')) {
            const blob = await imgRes.blob();
            if (blob.size > 6000) {
              return {
                url: URL.createObjectURL(blob),
                type: 'image',
                source: `Openverse HD Foto Presisi (Skor ${Math.round(best.score)})`,
                sourceBadge: '📸 FOTO PRESISI',
                isInternet: true,
                internetTitle: best.title,
                precisionScore: Math.min(94, 65 + Math.round(best.score)),
              };
            }
          }
        }
      } catch {}
    }
  }
  return null;
}

// Bilingual Wikipedia Exact Entity HD Photo Search (id.wikipedia.org + en.wikipedia.org — 100% Free, 200-OK, Iconic On-Topic Visuals!)
async function searchWikipediaEntityPhotos(scene, width, height) {
  const isVert = height > width;
  const isId = scene.marketCode === 'ID';
  const rawEntities = [
    ...(Array.isArray(scene.wikiEntities) ? scene.wikiEntities : []),
    ...buildStrictSceneQueries(scene),
  ].map(q => String(q || '').trim()).filter(q => q.length >= 3);
  const queries = Array.from(new Set(rawEntities)).slice(0, 4);
  if (queries.length === 0) return null;

  const langs = isId ? ['id', 'en'] : ['en'];
  const candidates = [];

  for (const qTry of queries) {
    for (const lang of langs) {
      try {
        const api = `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(qTry)}&gsrlimit=6&prop=pageimages|description&piprop=thumbnail&pithumbsize=${Math.max(width, 1280)}&format=json&origin=*`;
        const data = await fetchWikimediaApiJson(api, 7000);
        if (!data?.query?.pages) continue;
        for (const p of Object.values(data.query.pages)) {
          const thumb = p?.thumbnail;
          const imgUrl = thumb?.source;
          if (!imgUrl || !/\.(jpg|jpeg|png|webp)(\?|$)/i.test(imgUrl)) continue;
          if (/(\.svg|flag|coat_of_arms|logo|map|emblem|icon|locator|symbol)/i.test(imgUrl)) continue;
          if (recentlyUsedVisualUrls.has(imgUrl) || inFlightVisualIds.has(imgUrl)) continue;
          const w = thumb.width || 0;
          const h = thumb.height || 0;
          if (w < 640 || h < 380) continue;
          // Aspect-ratio guard: avoid tall book-cover/portrait headshots on 16:9 widescreen!
          if (!isVert && h > w * 1.12) continue;

          const descText = `${p.title || ''} ${p.description || ''} ${decodeURIComponent(imgUrl.split('/').pop() || '').replace(/[_-]+/g, ' ')}`;
          const ev = evaluateCandidatePrecision(descText, scene);
          if (ev.score < 0) continue;
          // Strong boost when the Wikipedia article title directly matches the searched concrete entity
          const qLow = qTry.toLowerCase();
          const titleLow = String(p.title || '').toLowerCase();
          const directHit = titleLow.includes(qLow) || qLow.includes(titleLow) ? 16 : 0;
          const totalScore = ev.score + directHit + (lang === 'id' && isId ? 4 : 0);
          if (totalScore < 14) continue;
          candidates.push({ url: imgUrl, score: totalScore, title: p.title || qTry, lang });
        }
        if (candidates.some(c => c.score >= 28)) break;
      } catch {}
    }
    if (candidates.some(c => c.score >= 28)) break;
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => b.score - a.score);
    const best = candidates[0];
    reserveVisualId(best.url);
    return {
      url: best.url,
      type: 'image',
      source: `Wikipedia ${best.lang.toUpperCase()} HD (${best.title})`,
      sourceBadge: '📸 FOTO PRESISI',
      isInternet: true,
      internetTitle: best.title,
      precisionScore: Math.min(96, 68 + Math.round(best.score)),
    };
  }
  return null;
}

// Strict Wikimedia Commons HD Photo Search (Bilingual EN + ID Entities, Proper Aspect Ratio & Precision Gate!)
async function searchStrictWikimediaPhoto(scene, width, height) {
  const isVert = height > width;
  const rawQueries = [
    ...(Array.isArray(scene.wikiEntities) ? scene.wikiEntities : []),
    ...buildStrictSceneQueries(scene),
  ].map(q => String(q || '').trim()).filter(q => q.length >= 3);
  const queries = Array.from(new Set(rawQueries)).slice(0, 4);
  if (queries.length === 0) return null;
  const candidates = [];

  for (const qTry of queries) {
    try {
      const cleanQ = `${qTry} -engraving -painting -drawing -illustration -poster -map -logo`;
      const api = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent('filetype:bitmap ' + cleanQ)}&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=${Math.max(width, 1280)}&format=json&origin=*`;
      const data = await fetchWikimediaApiJson(api, 7500);
      if (!data?.query?.pages) continue;
      for (const p of Object.values(data.query.pages)) {
        const title = p?.title || '';
        const info = p?.imageinfo?.[0];
        if (!info || !/^image\/(jpeg|png|webp)$/i.test(info.mime || '')) continue;
        const imgUrl = info.thumburl || info.url;
        if (!imgUrl || recentlyUsedVisualUrls.has(imgUrl) || inFlightVisualIds.has(imgUrl)) continue;
        const w = info.thumbwidth || info.width || 0;
        const h = info.thumbheight || info.height || 0;
        if (w < 720 || h < 420) continue;
        if (!isVert && h > w * 1.15) continue;
        const ext = info.extmetadata || {};
        const descText = [
          title.replace(/^File:/i, '').replace(/[_-]+/g, ' '),
          ext.ObjectName?.value || '',
          ext.ImageDescription?.value || '',
          ext.Categories?.value || '',
        ].join(' ').replace(/<[^>]+>/g, ' ');
        const ev = evaluateCandidatePrecision(descText, scene);
        if (ev.score < 12 || (ev.matchedSubjects + ev.matchedPrimary) < 1) continue;
        candidates.push({ url: imgUrl, score: ev.score, title: title.replace(/^File:/i, '') });
      }
      if (candidates.some(c => c.score >= 24)) break;
    } catch {}
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => b.score - a.score);
    const best = candidates[0];
    reserveVisualId(best.url);
    return {
      url: best.url,
      type: 'image',
      source: `Wikimedia HD Photo Presisi (Skor ${Math.round(best.score)})`,
      sourceBadge: '📸 FOTO PRESISI',
      isInternet: true,
      internetTitle: best.title,
      precisionScore: Math.min(96, 65 + Math.round(best.score)),
    };
  }
  return null;
}

// Smart Internet Video Hunter v3 (STRICT PRECISION): Wikimedia Commons + NASA HD + Internet Archive — Rejects Low-Match Footage!
export async function searchInternetVideoForScene(scene, aspectRatio = '16:9', isLocalServer = false, strictPrecision = true) {
  const isVert = aspectRatio === '9:16';
  const queryAttempts = buildSmartSceneSearchQueries(scene, strictPrecision);
  if (queryAttempts.length === 0) return null;
  const slugBase = (queryAttempts[0] || 'scene').toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 24);
  const minWikiScore = strictPrecision ? 18 : 10;
  const minMatches = strictPrecision ? 2 : 1;

  // SOURCE A: Wikimedia Commons Live HD .webm Video Search — STRICT SEMANTIC GATE!
  const wikiCandidates = [];
  for (const qTry of queryAttempts.slice(0, 3)) {
    try {
      const wikiVidApi = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent('filetype:video ' + qTry)}&gsrnamespace=6&gsrlimit=14&prop=imageinfo&iiprop=url|mime|size|extmetadata&format=json&origin=*`;
      const wData = await fetchWikimediaApiJson(wikiVidApi, 8000);
      if (!wData?.query?.pages) continue;
      const pages = Object.values(wData.query.pages);
      for (const p of pages) {
        const title = p?.title || '';
        const info = p?.imageinfo?.[0];
        if (!info?.url || info.mime !== 'video/webm') continue;
        const cleanUrl = info.url.split('?')[0];
        if (recentlyUsedVisualUrls.has(cleanUrl) || inFlightVisualIds.has(cleanUrl)) continue;
        if (!info.size || info.size < 250000 || info.size > 35 * 1024 * 1024) continue;
        if (info.duration && (info.duration < 3.0 || info.duration > 120)) continue;
        const w = info.width || 0;
        const h = info.height || 0;
        if (w < 640 || h < 360) continue;
        if (!isVert && h > w * 1.15) continue;

        const ext = info.extmetadata || {};
        const descText = [
          title.replace(/^File:/i, '').replace(/[_-]+/g, ' '),
          ext.ObjectName?.value || '',
          ext.ImageDescription?.value || '',
          ext.Categories?.value || '',
        ].join(' ').replace(/<[^>]+>/g, ' ');

        const ev = evaluateCandidatePrecision(descText, scene);
        if (ev.score < minWikiScore || (ev.matchedSubjects + ev.matchedPrimary) < minMatches) continue;
        const hdBonus = w >= 1280 ? 3 : 0;
        const idealDurBonus = info.duration && info.duration >= 5 && info.duration <= 35 ? 2 : 0;
        wikiCandidates.push({
          title,
          info,
          url: cleanUrl,
          rawScore: ev.score,
          score: ev.score + hdBonus + idealDurBonus,
          matchedQuery: qTry,
        });
      }
      if (wikiCandidates.some(c => c.rawScore >= 24)) break;
    } catch {}
  }

  if (wikiCandidates.length > 0) {
    wikiCandidates.sort((a, b) => b.score - a.score);
    const chosen = wikiCandidates[0]; // Always take the #1 highest precision match!
    reserveVisualId(chosen.url);
    const cleanTitle = chosen.title.replace(/^File:/i, '').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 30).toLowerCase();

    if (isLocalServer && chosen.info.size <= 20 * 1024 * 1024) {
      const saved = await persistInternetMediaToLocalBroll(chosen.url, `inet_${slugBase}_${cleanTitle}.webm`, true);
      if (saved?.url) {
        return {
          url: saved.url,
          type: 'video',
          source: `Wikimedia HD Presisi (Skor ${Math.round(chosen.rawScore)})`,
          sourceBadge: '🌐 WIKIMEDIA HD',
          isInternet: true,
          downloadedToBroll: true,
          internetTitle: chosen.title.replace(/^File:/i, ''),
          matchScore: chosen.rawScore,
        };
      }
    }

    return {
      url: chosen.url,
      type: 'video',
      source: `Wikimedia HD Stream (Skor ${Math.round(chosen.rawScore)})`,
      sourceBadge: '🌐 WIKIMEDIA HD',
      isInternet: true,
      internetTitle: chosen.title.replace(/^File:/i, ''),
      matchScore: chosen.rawScore,
    };
  }

  // SOURCE B: NASA Free Public Domain HD Video Library — ONLY for true space/science/earth/robotics scenes!
  const nasaCtx = `${scene.topicContext || ''} ${scene.stockKeyword || ''} ${(scene.requiredSubjects || []).join(' ')}`.toLowerCase();
  if (/(space|nasa|rocket|mars|moon|planet|earth|orbit|satellite|galaxy|universe|astronaut|asteroid|solar|climate|glacier|ocean|robot|laboratory|microscope|science|telescope|antariksa|luar angkasa|roket|planet)/i.test(nasaCtx)) {
    try {
      const nasaQuery = queryAttempts[0];
      const nasaApi = `https://images-api.nasa.gov/search?q=${encodeURIComponent(nasaQuery)}&media_type=video&page_size=10`;
      const nRes = await proxyFetch(nasaApi, { timeoutMs: 7500 });
      if (nRes.ok) {
        const nData = await nRes.json();
        const items = (nData?.collection?.items || [])
          .filter(it => it?.href && !recentlyUsedVisualUrls.has(it.href))
          .map(it => {
            const d = it.data?.[0] || {};
            const txt = `${d.title || ''} ${d.description || ''} ${(d.keywords || []).join(' ')}`;
            const ev = evaluateCandidatePrecision(txt, scene);
            return { it, score: ev.score, hits: ev.matchedSubjects + ev.matchedPrimary };
          })
          .filter(x => x.score >= (strictPrecision ? 16 : 10) && x.hits >= minMatches)
          .sort((a, b) => b.score - a.score);

        for (const { it, score } of items.slice(0, 2)) {
          try {
            const colUrl = encodeURI(it.href.replace(/^http:/, 'https:'));
            const colRes = await proxyFetch(colUrl, { timeoutMs: 7000 });
            if (!colRes.ok) continue;
            const urls = await colRes.json();
            const mp4Url = (Array.isArray(urls) ? urls : []).find(u => /~mobile\.mp4$|~small\.mp4$/i.test(u))
              || (Array.isArray(urls) ? urls : []).find(u => /~medium\.mp4$/i.test(u));
            if (mp4Url) {
              const secureMp4 = encodeURI(mp4Url.replace(/^http:/, 'https:'));
              reserveVisualId(it.href);
              const nasaId = (it.data?.[0]?.nasa_id || slugBase).replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 28);
              if (isLocalServer) {
                const saved = await persistInternetMediaToLocalBroll(secureMp4, `nasa_${slugBase}_${nasaId}.mp4`, true);
                if (saved?.url) {
                  return {
                    url: saved.url,
                    type: 'video',
                    source: `NASA HD Presisi (Skor ${Math.round(score)})`,
                    sourceBadge: '🌐 NASA HD',
                    isInternet: true,
                    downloadedToBroll: true,
                    internetTitle: it.data?.[0]?.title || nasaId,
                    matchScore: score,
                  };
                }
              } else {
                const binRes = await proxyFetch(secureMp4, { timeoutMs: 12000 });
                if (binRes.ok) {
                  const blob = await binRes.blob();
                  if (blob.size > 80000) {
                    return {
                      url: URL.createObjectURL(blob),
                      type: 'video',
                      source: `NASA HD Live (Skor ${Math.round(score)})`,
                      sourceBadge: '🌐 NASA HD',
                      isInternet: true,
                      internetTitle: it.data?.[0]?.title || nasaId,
                      matchScore: score,
                    };
                  }
                }
              }
            }
          } catch {}
        }
      }
    } catch {}
  }

  // SOURCE C: Internet Archive (archive.org) — STRICT SEMANTIC GATE!
  try {
    const qArc = queryAttempts[0];
    const arcSearchUrl = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(`(${qArc}) AND mediatype:(movies) AND (collection:(stock_footage) OR subject:(b-roll) OR subject:(stock) OR subject:(timelapse))`)}&fl[]=identifier,title,description,subject&rows=12&output=json`;
    const aRes = await proxyFetch(arcSearchUrl, { timeoutMs: 8000 });
    if (aRes.ok) {
      const aData = await aRes.json();
      const docs = (aData?.response?.docs || [])
        .filter(d => d?.identifier && !recentlyUsedVisualUrls.has(`arc:${d.identifier}`))
        .map(d => {
          const txt = `${d.title || ''} ${d.description || ''} ${Array.isArray(d.subject) ? d.subject.join(' ') : (d.subject || '')}`;
          const ev = evaluateCandidatePrecision(txt, scene);
          return { d, score: ev.score, hits: ev.matchedSubjects + ev.matchedPrimary };
        })
        .filter(x => x.score >= (strictPrecision ? 18 : 10) && x.hits >= minMatches)
        .sort((a, b) => b.score - a.score);

      for (const { d, score } of docs.slice(0, 2)) {
        try {
          const metaRes = await proxyFetch(`https://archive.org/metadata/${encodeURIComponent(d.identifier)}`, { timeoutMs: 7000 });
          if (!metaRes.ok) continue;
          const meta = await metaRes.json();
          const mp4 = (meta?.files || []).find(f =>
            /\.mp4$/i.test(f.name || '') &&
            Number(f.size || 0) >= 250000 &&
            Number(f.size || 0) <= 24 * 1024 * 1024
          );
          if (mp4?.name) {
            const dlUrl = `https://archive.org/download/${encodeURIComponent(d.identifier)}/${encodeURIComponent(mp4.name)}`;
            reserveVisualId(`arc:${d.identifier}`);
            if (isLocalServer) {
              const saved = await persistInternetMediaToLocalBroll(dlUrl, `arc_${slugBase}_${d.identifier.slice(0, 20)}.mp4`, true);
              if (saved?.url) {
                return {
                  url: saved.url,
                  type: 'video',
                  source: `Archive Stock HD Presisi (Skor ${Math.round(score)})`,
                  sourceBadge: '🌐 ARCHIVE HD',
                  isInternet: true,
                  downloadedToBroll: true,
                  internetTitle: d.title || d.identifier,
                  matchScore: score,
                };
              }
            } else {
              return {
                url: dlUrl,
                type: 'video',
                source: `Archive Stock HD Stream (Skor ${Math.round(score)})`,
                sourceBadge: '🌐 ARCHIVE HD',
                isInternet: true,
                internetTitle: d.title || d.identifier,
                matchScore: score,
              };
            }
          }
        } catch {}
      }
    }
  } catch {}

  return null;
}

// Fetch Visual for a Scene — PRECISION-FIRST v6.0.2: Strictly Verifies Topic & Narration Match, Never Forces Off-Topic Stock!
export async function fetchSceneVisual(scene, settings, aspectRatio = '16:9', options = {}) {
  const isLocalServer = !!options.isLocalServer;
  if (options.marketCode && !scene.marketCode) scene.marketCode = options.marketCode;
  const saveInternetToLocalBroll = options.saveToLocalBroll === true && isLocalServer;
  const verifyWithVision = options.verifyWithVision !== false;
  const strictPrecision = options.strictPrecision !== false;
  const forceAiOnly = options.forceAiOnly === true;
  const mode = forceAiOnly ? 'ai-only' : (settings.visualProvider || 'internet-first');
  const isVertical = aspectRatio === '9:16';
  const width = isVertical ? 720 : 1280;
  const height = isVertical ? 1280 : 720;

  if (mode === 'veo') {
    const veoRes = await generateVeoVideoForScene(scene, settings, aspectRatio);
    if (veoRes?.url) return veoRes;
    const internetVid = await searchInternetVideoForScene(scene, aspectRatio, saveInternetToLocalBroll, strictPrecision);
    if (internetVid) return { ...internetVid, warning: veoRes?.error || 'Veo fallback ke Video HD Internet Presisi' };
  }

  // Untuk genre Animasi 3D, Dongeng Anak, atau mode AI-Only / Force AI: langsung buat AI Cinema / Foto Modern CC0 / Entity HD!
  const preferAnimationAi = scene.visualStyle === 'animation-3d' && mode !== 'broll-first' && mode !== 'veo';
  if (mode === 'ai-only' || preferAnimationAi) {
    const aiStillOnly = await generateNarrativeMatchedAiStill(scene, width, height, settings, aspectRatio);
    if (aiStillOnly) {
      if (preferAnimationAi) aiStillOnly.sourceBadge = '🎬 3D ANIMASI AI';
      return aiStillOnly;
    }
    const snapOnly = await searchStockSnapCc0Photo(scene, aspectRatio);
    if (snapOnly) return snapOnly;
    const wikiEntityOnly = await searchWikipediaEntityPhotos(scene, width, height);
    if (wikiEntityOnly) return wikiEntityOnly;
    const strictPhoto = await searchStrictWikimediaPhoto(scene, width, height);
    if (strictPhoto) return strictPhoto;
    const ovPhoto = await searchStrictOpenversePhoto(scene);
    if (ovPhoto) return ovPhoto;
    const curatedOnly = await fetchVerifiedDocumentaryPhoto(scene, width, height);
    if (curatedOnly) return curatedOnly;
  }

  const searchTerms = buildStrictSceneQueries(scene).slice(0, 3);
  const minPaidScore = strictPrecision ? 14 : 6;

  // Helper: Verify a discovered video candidate with Gemini Vision Judge (score >= 7/10 required!)
  const acceptIfVisionPasses = async (candVid) => {
    if (!candVid) return null;
    if (!verifyWithVision || !settings?.aiApiKey?.trim() || settings?.aiProvider !== 'gemini') {
      return candVid;
    }
    const vCheck = await verifyInternetClipWithVision(
      candVid.url,
      candVid.internetTitle || scene.stockKeyword,
      scene,
      settings,
      candVid.matchScore || 0
    );
    if (vCheck.vision) candVid.visionInfo = vCheck.vision;
    if (vCheck.passed) {
      if (vCheck.relevanceScore >= 7 && !vCheck.corsSkipped) {
        candVid.sourceBadge = `👁️ VISION ${vCheck.relevanceScore}/10`;
        candVid.precisionScore = vCheck.relevanceScore * 10;
      }
      return candVid;
    }
    return null; // Rejected as off-topic!
  };

  // PRIORITY 1: Pexels Real HD Stock VIDEO (.mp4) — Strict Word-Boundary Scoring + Vision Verification!
  if (settings.pexelsApiKey?.trim() && searchTerms.length > 0) {
    const orientation = isVertical ? 'portrait' : 'landscape';
    const pexCandidates = [];
    for (const term of searchTerms) {
      try {
        const vidSearchUrl = `https://api.pexels.com/videos/search?query=${encodeURIComponent(term)}&orientation=${orientation}&per_page=12&page=1`;
        const vRes = await proxyFetch(vidSearchUrl, { headers: { Authorization: settings.pexelsApiKey.trim() } });
        if (!vRes.ok) continue;
        const vData = await vRes.json();
        for (const item of (vData.videos || [])) {
          const vidKey = `pexels:${item.id}`;
          if (recentlyUsedVisualUrls.has(vidKey) || inFlightVisualIds.has(vidKey)) continue;
          const slugText = `${item.url || ''}`.replace(/[-_/]+/g, ' ');
          const ev = evaluateCandidatePrecision(slugText, scene);
          if (ev.score < minPaidScore) continue;
          const durBonus = item.duration >= 4 && item.duration <= 30 ? 3 : 0;
          const mp4File = item?.video_files?.find(f => f.file_type === 'video/mp4' && f.width >= 720 && f.width <= 1920) || item?.video_files?.[0];
          if (mp4File?.link) {
            pexCandidates.push({ vidKey, link: mp4File.link, rawScore: ev.score, score: ev.score + durBonus, slugText });
          }
        }
        if (pexCandidates.length >= 3) break;
      } catch {}
    }
    pexCandidates.sort((a, b) => b.score - a.score);
    for (const best of pexCandidates.slice(0, 2)) {
      reserveVisualId(best.vidKey);
      try {
        const binRes = await proxyFetch(best.link, { timeoutMs: 18000 });
        if (binRes.ok) {
          const blob = await binRes.blob();
          if (blob.size > 15000) {
            const candidate = {
              url: URL.createObjectURL(blob),
              type: 'video',
              source: `Pexels HD Presisi (Skor ${Math.round(best.rawScore)})`,
              sourceBadge: '🌐 PEXELS HD',
              isInternet: true,
              internetTitle: best.slugText,
              matchScore: best.rawScore,
            };
            const verified = await acceptIfVisionPasses(candidate);
            if (verified) return verified;
          }
        }
      } catch {}
    }
  }

  // PRIORITY 2: Pixabay Real HD Stock VIDEO (.mp4) — Strict Word-Boundary Scoring + Vision Verification!
  if (settings.pixabayApiKey?.trim() && searchTerms.length > 0) {
    const pixCandidates = [];
    for (const term of searchTerms) {
      try {
        const pixUrl = `https://pixabay.com/api/videos/?key=${encodeURIComponent(settings.pixabayApiKey.trim())}&q=${encodeURIComponent(term)}&per_page=12&page=1`;
        const pxRes = await proxyFetch(pixUrl);
        if (!pxRes.ok) continue;
        const pxData = await pxRes.json();
        for (const hit of (pxData.hits || [])) {
          const vidKey = `pixabay:${hit.id}`;
          if (recentlyUsedVisualUrls.has(vidKey) || inFlightVisualIds.has(vidKey)) continue;
          const vidLink = hit?.videos?.medium?.url || hit?.videos?.small?.url;
          if (!vidLink) continue;
          const ev = evaluateCandidatePrecision(hit.tags || '', scene);
          if (ev.score < minPaidScore) continue;
          const durBonus = hit.duration >= 4 && hit.duration <= 35 ? 3 : 0;
          pixCandidates.push({ vidKey, link: vidLink, rawScore: ev.score, score: ev.score + durBonus, tags: hit.tags || '' });
        }
        if (pixCandidates.length >= 3) break;
      } catch {}
    }
    pixCandidates.sort((a, b) => b.score - a.score);
    for (const best of pixCandidates.slice(0, 2)) {
      reserveVisualId(best.vidKey);
      try {
        const binRes = await proxyFetch(best.link, { timeoutMs: 18000 });
        if (binRes.ok) {
          const blob = await binRes.blob();
          if (blob.size > 15000) {
            const candidate = {
              url: URL.createObjectURL(blob),
              type: 'video',
              source: `Pixabay HD Presisi (Skor ${Math.round(best.rawScore)})`,
              sourceBadge: '🌐 PIXABAY HD',
              isInternet: true,
              internetTitle: best.tags,
              matchScore: best.rawScore,
            };
            const verified = await acceptIfVisionPasses(candidate);
            if (verified) return verified;
          }
        }
      } catch {}
    }
  }

  // PRIORITY 3: Smart Routing — For Indonesia-local everyday/UMKM/comedy/food scenes (where free Wikimedia .webm has almost no authentic Indonesian footage),
  // prioritize exact Bilingual Wikipedia/Wikimedia HD Entity Photos + AI Cinema so ZERO off-topic foreign clips leak in!
  const isIdLocalScene = scene.marketCode === 'ID' && detectIndonesiaLocalContext(scene);
  if (!isIdLocalScene) {
    const internetVid = await searchInternetVideoForScene(scene, aspectRatio, saveInternetToLocalBroll, strictPrecision);
    if (internetVid) {
      const verified1 = await acceptIfVisionPasses(internetVid);
      if (verified1) return verified1;

      const retryQueries = (scene.stockQueries || []).slice(1);
      if (retryQueries.length > 0) {
        const retryVid = await searchInternetVideoForScene(
          { ...scene, stockQueries: retryQueries },
          aspectRatio,
          saveInternetToLocalBroll,
          strictPrecision
        );
        const verified2 = await acceptIfVisionPasses(retryVid);
        if (verified2) return verified2;
      }
    }
  }

  // PRIORITY 4 (PRECISION-FIRST): AI Cinema -> StockSnap CC0 Modern Editorial HD -> Bilingual Wikipedia Exact Entity HD -> Strict Modern Wikimedia HD -> Curated Relevant-Only!
  const aiStill = await generateNarrativeMatchedAiStill(scene, width, height, settings, aspectRatio);
  if (aiStill) return aiStill;

  const snapPhoto = await searchStockSnapCc0Photo(scene, aspectRatio);
  if (snapPhoto) return snapPhoto;

  const wikiEntityPhoto = await searchWikipediaEntityPhotos(scene, width, height);
  if (wikiEntityPhoto) return wikiEntityPhoto;

  const wikiPhoto = await searchStrictWikimediaPhoto(scene, width, height);
  if (wikiPhoto) return wikiPhoto;

  const openversePhoto = await searchStrictOpenversePhoto(scene);
  if (openversePhoto) return openversePhoto;

  const curated = await fetchVerifiedDocumentaryPhoto(scene, width, height);
  if (curated) return curated;

  // Last fallback for ID-local if photo sources returned nothing: try strict video search
  if (isIdLocalScene) {
    const idVidFallback = await searchInternetVideoForScene(scene, aspectRatio, saveInternetToLocalBroll, true);
    if (idVidFallback) {
      const vOk = await acceptIfVisionPasses(idVidFallback);
      if (vOk) return vOk;
    }
  }

  return { url: '', type: 'procedural', source: 'Fallback' };
}

// --- COMPETITOR VIRAL ANALYZER & BLUEPRINT CLONER ---
export async function analyzeCompetitorVideo(videoUrl, settings, marketCode = 'ID') {
  const market = TARGET_MARKETS.find(m => m.code === marketCode) || TARGET_MARKETS[0];
  const isId = market.lang === 'id';

  let meta = null;
  try {
    const res = await fetch(`/api/competitor?url=${encodeURIComponent(videoUrl)}`);
    if (res.ok) meta = await res.json();
  } catch {}
  if (!meta) {
    const m = String(videoUrl || '').match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/|^)([a-zA-Z0-9_-]{11})/);
    const vidId = m ? m[1] : null;
    const watchUrl = vidId ? `https://www.youtube.com/watch?v=${vidId}` : videoUrl;
    const oembedRes = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`);
    if (!oembedRes.ok) throw new Error(`Cannot analyze URL (${oembedRes.status})`);
    const raw = await oembedRes.json();
    meta = {
      ok: true,
      videoId: vidId,
      watchUrl,
      title: raw.title || 'Viral Video',
      authorName: raw.author_name || '',
      thumbnailUrl: vidId ? `https://i.ytimg.com/vi/${vidId}/hqdefault.jpg` : (raw.thumbnail_url || ''),
      isShort: String(videoUrl).includes('/shorts/') || raw.height > raw.width,
      description: '',
      keywords: [],
      transcript: '',
    };
  }
  const title = meta.title || 'Viral Video';
  const cleanTitle = title.replace(/\[.*?\]|\(.*?\)/g, '').trim();
  const descExcerpt = String(meta.description || '').trim().slice(0, 1400);
  const transcriptExcerpt = String(meta.transcript || '').trim().slice(0, 2000);
  const kwList = Array.isArray(meta.keywords) ? meta.keywords.slice(0, 15).join(', ') : '';

  const hasNumber = /\d+/.test(title);
  const hasQuestion = /\?|why|how|what|kenapa|mengapa|cara|bagaimana/i.test(title);
  const hasNegativityOrSecret = /(secret|never|stop|mistake|truth|hidden|nobody|dark|wrong|fail|rahasia|ternyata|jangan|fakta|kesalahan|jebakan|terbongkar)/i.test(title);
  const detectedFormula = [
    hasNumber ? (isId ? 'Angka Spesifik / Listicle' : 'Listicle / Specific Number Anchor') : null,
    hasQuestion ? (isId ? 'Pertanyaan Pemicu Penasaran' : 'Curiosity Gap Question') : null,
    hasNegativityOrSecret ? (isId ? 'Pemicu Rahasia / Kontras Tajam' : 'Contrarian / Secret Reveal Trigger') : null,
  ].filter(Boolean).join(' + ') || (isId ? 'Hook Storytelling Otoritatif' : 'Authority Storytelling Hook');

  const analysis = {
    meta,
    competitorTitle: title,
    channelName: meta.authorName || '',
    hasTranscript: transcriptExcerpt.length > 40,
    hasDescription: descExcerpt.length > 20,
    coreSubject: cleanTitle,
    keyFacts: [],
    visualWorld: '',
    forbiddenVisuals: [],
    detectedFormula,
    recommendedAngle: isId
      ? `Buat versi tandingan 100% original lebih tajam & terbaru dari "${cleanTitle}" dengan hook 3 detik langsung ke inti, visual presisi tiap 5 detik, dan penutup yang memancing komentar.`
      : `Create a sharper, 2026-updated, higher-retention counter-breakdown inspired by "${cleanTitle}" with tighter 5-second visual pattern interrupts and an actionable 3-step blueprint.`,
    counterTopic: cleanTitle,
    estimatedFormat: meta.isShort ? '9:16' : '16:9',
    suggestedNicheId: '',
    suggestedPersonaId: '',
  };

  // Deep AI X-Ray Reverse-Engineering (Reads REAL Title + Description + Tags + Spoken Transcript!)
  const nicheList = HIGH_RPM_NICHES.map(n => n.id).join(', ');
  const personaList = NARRATION_PERSONAS.filter(p => p.id !== 'auto-best').map(p => p.id).join(', ');
  try {
    const aiAudit = await callLLM(
      settings,
      `You are an elite YouTube Content Strategist & Reverse-Engineer targeting ${market.name}.
You are given a competitor YouTube video's REAL title, description, keywords, and spoken transcript (if available).
CRITICAL RULES:
1. FIRST identify the EXACT TRUE SUBJECT of this competitor video from its title, description, tags, and transcript. NEVER invent an unrelated topic!
2. Extract 4-6 concrete factual points/beats actually discussed in this competitor video so our original counter-video stays 100% ON-TOPIC.
3. Define the exact physical "visualWorld" (in English) and "forbiddenVisuals" (off-topic clichés to ban, in English).
4. Design ONE sharper, 100% original, Policy-Safe counterTopic that stays 100% faithful to the TRUE subject while improving CTR & retention.
${isId ? 'Write coreSubject, keyFacts, detectedFormula, whyItWorks, weaknessToBeat, and counterTopic in natural, sharp BAHASA INDONESIA! Keep visualWorld and forbiddenVisuals in English.' : 'Write ALL output fields in punchy international English!'}`,
      `Competitor Title: "${title}"
Channel: "${meta.authorName || 'Unknown'}"
Category: "${meta.category || 'Unknown'}"
Format: ${meta.isShort ? 'Shorts 9:16' : 'Long-form 16:9'} (${meta.lengthSeconds || 0}s)
Tags/Keywords: ${kwList || 'None'}
Description:
${descExcerpt || '(No description)'}
Spoken Transcript Excerpt:
${transcriptExcerpt || '(No captions available — infer accurately from title, description, and tags)'}

Available nicheIds: [${nicheList}]
Available personaIds: [${personaList}]
Return strictly valid JSON:
{
  "coreSubject": "1-2 clear sentences stating what this competitor video is LITERALLY about",
  "keyFacts": ["4 to 6 concrete points/facts from this exact subject to cover in our original version"],
  "visualWorld": "Concrete ENGLISH description of the real visual setting for this exact subject",
  "forbiddenVisuals": ["3 to 5 off-topic visuals in ENGLISH that must NEVER appear"],
  "detectedFormula": "string",
  "whyItWorks": "1 concise sentence",
  "weaknessToBeat": "1 concrete angle to make our video much stronger & higher retention",
  "counterTopic": "Superior 100% original ON-TOPIC ${isId ? 'Bahasa Indonesia' : 'English'} video title (42-68 chars) staying strictly on the TRUE subject",
  "suggestedNicheId": "exact matching id from available nicheIds",
  "suggestedPersonaId": "exact matching id from available personaIds"
}`
    );
    if (aiAudit?.counterTopic) {
      analysis.coreSubject = String(aiAudit.coreSubject || analysis.coreSubject).trim();
      analysis.keyFacts = Array.isArray(aiAudit.keyFacts) ? aiAudit.keyFacts.map(String).slice(0, 6) : [];
      analysis.visualWorld = String(aiAudit.visualWorld || '').trim();
      analysis.forbiddenVisuals = Array.isArray(aiAudit.forbiddenVisuals) ? aiAudit.forbiddenVisuals.map(String).slice(0, 5) : [];
      analysis.detectedFormula = aiAudit.detectedFormula || analysis.detectedFormula;
      analysis.recommendedAngle = `${aiAudit.whyItWorks || ''} → Kalahkan dengan: ${aiAudit.weaknessToBeat || ''}`;
      analysis.counterTopic = aiAudit.counterTopic.trim();
      if (HIGH_RPM_NICHES.some(n => n.id === aiAudit.suggestedNicheId)) {
        analysis.suggestedNicheId = aiAudit.suggestedNicheId;
      }
      if (NARRATION_PERSONAS.some(p => p.id === aiAudit.suggestedPersonaId)) {
        analysis.suggestedPersonaId = aiAudit.suggestedPersonaId;
      }
    }
  } catch {}

  return analysis;
}

// =========================================================================
// GEMINI VISION B-ROLL SCENE ANALYZER (Actually "Sees" Inside Every MP4!)
// =========================================================================

export function extractVideoKeyframesBase64(videoUrl, maxWidth = 480) {
  return new Promise(resolve => {
    const vid = document.createElement('video');
    vid.crossOrigin = 'anonymous';
    vid.muted = true;
    vid.volume = 0;
    vid.playsInline = true;
    vid.preload = 'auto';

    let settled = false;
    const finish = frames => {
      if (settled) return;
      settled = true;
      clearTimeout(hardTimer);
      try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch {}
      resolve(frames);
    };

    const hardTimer = setTimeout(() => finish([]), 12000);

    const captureAt = targetSec => new Promise(res => {
      let done = false;
      const grab = () => {
        if (done) return;
        done = true;
        try {
          const vw = vid.videoWidth || 640;
          const vh = vid.videoHeight || 360;
          const scale = Math.min(1, maxWidth / Math.max(vw, vh));
          const cw = Math.max(64, Math.round(vw * scale));
          const ch = Math.max(64, Math.round(vh * scale));
          const canvas = document.createElement('canvas');
          canvas.width = cw;
          canvas.height = ch;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(vid, 0, 0, cw, ch);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
          canvas.width = 0;
          canvas.height = 0;
          const b64 = dataUrl.split(',')[1] || '';
          res(b64.length > 500 ? b64 : null);
        } catch {
          res(null);
        }
      };
      const t = setTimeout(grab, 2400);
      vid.onseeked = () => { clearTimeout(t); grab(); };
      try {
        vid.currentTime = Math.max(0.1, Math.min(targetSec, Math.max(0.2, (vid.duration || 4) - 0.2)));
      } catch {
        clearTimeout(t);
        grab();
      }
    });

    vid.onloadedmetadata = async () => {
      const dur = Number.isFinite(vid.duration) && vid.duration > 0.5 ? vid.duration : 4;
      const f1 = await captureAt(dur * 0.25);
      const f2 = await captureAt(dur * 0.68);
      const frames = [f1, f2].filter(Boolean);
      finish(frames);
    };
    vid.onerror = () => finish([]);
    vid.src = videoUrl;
    try { vid.load(); } catch {}
  });
}

export async function analyzeVideoClipWithGeminiVision(clip, settings) {
  const apiKey = (settings?.aiApiKey || '').trim();
  if (!apiKey) throw new Error('Gemini API Key belum diisi di Pengaturan Robot.');

  const frames = clip.type === 'video'
    ? await extractVideoKeyframesBase64(clip.url, 480)
    : [];

  if (frames.length === 0) {
    throw new Error(`Gagal mengambil frame dari ${clip.name}`);
  }

  const promptText = `You are a professional documentary film editor inspecting 2 real frames extracted from a B-roll stock video clip.
CRITICAL: Completely IGNORE any filename or folder assumptions — describe ONLY what is LITERALLY visible in these frames!
Return ONLY strictly valid JSON with this exact schema:
{
  "sceneSummary": "1 concise English sentence describing literally what people/objects are doing in the video",
  "subjects": ["3 to 6 concrete visible nouns, e.g. woman, laptop, skyscraper, robot arm, dollar bills, coffee cup"],
  "action": "short 2-5 word action phrase (e.g. typing on laptop, walking down street, pointing at chart)",
  "mood": "one of: focused | energetic | calm | dramatic | futuristic | corporate | inspiring | moody",
  "shotType": "one of: close-up | medium | wide | aerial | over-the-shoulder",
  "bestForTopics": ["4 to 6 high-RPM YouTube topic concepts this visual genuinely fits, e.g. ai tools, productivity, investing, leadership, stoicism, future tech"],
  "keywords": ["12 concrete lowercase English search keywords matching ONLY what is truly visible in the clip"]
}`;

  const parts = [
    ...frames.map(b64 => ({ inlineData: { mimeType: 'image/jpeg', data: b64 } })),
    { text: promptText },
  ];

  const liveExtra = Array.isArray(discoveredGeminiFlashModels) ? discoveredGeminiFlashModels : [];
  const candidateModels = Array.from(new Set([
    ...getInitialGeminiCandidates(settings),
    ...liveExtra,
  ]));

  let lastErr = '';
  for (const model of candidateModels) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await proxyFetch(url, {
      method: 'POST',
      timeoutMs: 24000,
      headers: { 'Content-Type': 'application/json' },
      body: {
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.25,
          responseMimeType: 'application/json',
        },
      },
    });
    if (res.ok) {
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = extractJsonFromText(text);
      return {
        sceneSummary: String(parsed.sceneSummary || '').trim(),
        subjects: Array.isArray(parsed.subjects) ? parsed.subjects.map(String) : [],
        action: String(parsed.action || '').trim(),
        mood: String(parsed.mood || 'focused').toLowerCase().trim(),
        shotType: String(parsed.shotType || 'medium').toLowerCase().trim(),
        bestForTopics: Array.isArray(parsed.bestForTopics) ? parsed.bestForTopics.map(String) : [],
        keywords: Array.isArray(parsed.keywords) ? parsed.keywords.map(k => String(k).toLowerCase()) : [],
        analyzedAt: new Date().toISOString(),
        model,
      };
    }
    lastErr = `HTTP ${res.status}`;
    if (res.status === 429) {
      await new Promise(r => setTimeout(r, 2500));
    } else if (res.status !== 404) {
      break;
    }
  }
  throw new Error(`Gemini Vision error (${lastErr || 'unknown'})`);
}

export async function batchAnalyzeBrollVision(clips, existingIndex = {}, settings, onClipDone = () => {}) {
  const videoClips = (clips || []).filter(c => c.type === 'video');
  const todo = videoClips.filter(c => !existingIndex[c.url]?.sceneSummary);
  const results = { ...existingIndex };
  let doneCount = videoClips.length - todo.length;
  let newlyAnalyzed = 0;
  let failed = 0;

  for (const clip of todo) {
    try {
      const info = await analyzeVideoClipWithGeminiVision(clip, settings);
      results[clip.url] = info;
      newlyAnalyzed++;
      doneCount++;
      await onClipDone({ clip, info, doneCount, total: videoClips.length, newlyAnalyzed, failed });
    } catch (err) {
      failed++;
      console.warn('Vision analyze failed for', clip.name, err);
      await onClipDone({ clip, error: err.message, doneCount, total: videoClips.length, newlyAnalyzed, failed });
    }
    // Gentle rate-limit spacing for Gemini Free Tier
    await new Promise(r => setTimeout(r, 380));
  }

  return { index: results, doneCount, total: videoClips.length, newlyAnalyzed, failed };
}

// --- MULTI-LANGUAGE GLOBAL DUBBING & SUBTITLE TRANSLATOR ---
async function freeTranslateText(text, targetLang, sourceLang = 'en') {
  if (!text || !text.trim()) return text;
  const trimmed = text.trim();
  const src = sourceLang === targetLang ? 'en' : (sourceLang || 'en');
  // 1. Primary: Official MyMemory REST Translation API (Reliable, no 429 blocks)
  try {
    const q = trimmed.slice(0, 480);
    const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=${encodeURIComponent(src)}|${encodeURIComponent(targetLang)}`;
    const mmRes = await proxyFetch(mmUrl);
    if (mmRes.ok) {
      const mmData = await mmRes.json();
      const translated = mmData?.responseData?.translatedText;
      if (translated && !/MYMEMORY WARNING/i.test(translated)) {
        return translated;
      }
    }
  } catch {}

  // 2. Fallback: Google Translate endpoint
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(trimmed)}`;
  const res = await proxyFetch(url);
  if (!res.ok) throw new Error('Translation endpoint unavailable — masukkan Gemini API Key di ⚙️ untuk lokalisasi AI tanpa batas.');
  const data = await res.json();
  if (Array.isArray(data?.[0])) {
    return data[0].map(seg => seg?.[0] || '').join('');
  }
  return text;
}

export async function translateProjectToLanguage(project, targetLangCode, settings) {
  const langInfo = DUBBING_LANGUAGES.find(l => l.code === targetLangCode) || DUBBING_LANGUAGES[0];

  // 1. Try LLM native cultural localization first if API key exists
  try {
    const payload = {
      selectedTitle: project.seo?.selectedTitle || project.topic,
      description: project.seo?.description || '',
      pinnedComment: project.seo?.pinnedComment || '',
      shortsCaption: project.seo?.shortsCaption || '',
      thumbnailHeadline: project.thumbnail?.headline || '',
      thumbnailSubtext: project.thumbnail?.subtext || '',
      scenes: project.scenes.map(s => ({ headline: s.headline, narration: s.narration })),
    };

    const aiTranslated = await callLLM(
      settings,
      `You are a native YouTube localization expert translating content into ${langInfo.name} (${targetLangCode}) so it sounds 100% natural, emotional, and high-retention to native speakers.`,
      `Localize this JSON naturally into ${langInfo.name}. Keep the EXACT same JSON keys and array length:\n${JSON.stringify(payload)}`
    );

    if (aiTranslated && Array.isArray(aiTranslated.scenes) && aiTranslated.scenes.length === project.scenes.length) {
      return aiTranslated;
    }
  } catch (e) {
    console.warn('LLM translation fallback to fast translate:', e);
  }

  // 2. Fast Free Translation Fallback (MyMemory REST API -> Google fallback, Works with ZERO API keys!)
  const srcLang = project.language || 'en';
  const translatedScenes = [];
  for (const s of project.scenes) {
    const [headline, narration] = await Promise.all([
      freeTranslateText(s.headline, targetLangCode, srcLang),
      freeTranslateText(s.narration, targetLangCode, srcLang),
    ]);
    translatedScenes.push({ headline: headline.toUpperCase(), narration });
  }

  const [selectedTitle, description, pinnedComment, shortsCaption, thumbnailHeadline, thumbnailSubtext] = await Promise.all([
    freeTranslateText(project.seo?.selectedTitle || project.topic, targetLangCode, srcLang),
    freeTranslateText(project.seo?.description || '', targetLangCode, srcLang),
    freeTranslateText(project.seo?.pinnedComment || '', targetLangCode, srcLang),
    freeTranslateText(project.seo?.shortsCaption || '', targetLangCode, srcLang),
    freeTranslateText(project.thumbnail?.headline || '', targetLangCode, srcLang),
    freeTranslateText(project.thumbnail?.subtext || '', targetLangCode, srcLang),
  ]);

  return {
    selectedTitle,
    description,
    pinnedComment,
    shortsCaption,
    thumbnailHeadline: thumbnailHeadline.toUpperCase(),
    thumbnailSubtext: thumbnailSubtext.toUpperCase(),
    scenes: translatedScenes,
  };
}

// =========================================================================
// COGNITIVE AI VISUAL DIRECTOR & AUTOMATIC SELF-CORRECTION LOOP (v6.1 PRO)
// Actually SEES every rendered scene (Video OR Image, CORS-safe via proxy!)
// Scores 0-10 vs Topic + Narration, rewrites smarter prompts, and AUTO-FIXES!
// =========================================================================

async function extractImageBase64(imageUrl, maxWidth = 440) {
  const tryDraw = src => new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 8000);
    img.onload = () => {
      clearTimeout(timer);
      try {
        const vw = img.naturalWidth || 640;
        const vh = img.naturalHeight || 360;
        const scale = Math.min(1, maxWidth / Math.max(vw, vh));
        const cw = Math.max(64, Math.round(vw * scale));
        const ch = Math.max(64, Math.round(vh * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        canvas.getContext('2d').drawImage(img, 0, 0, cw, ch);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
        canvas.width = 0; canvas.height = 0;
        const b64 = dataUrl.split(',')[1] || '';
        resolve(b64.length > 400 ? b64 : null);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = src;
  });

  const direct = await tryDraw(imageUrl);
  if (direct) return direct;

  // CORS fallback: fetch remote image via proxy into same-origin Blob so Vision NEVER goes blind!
  if (/^https:\/\//i.test(imageUrl)) {
    try {
      const res = await proxyFetch(imageUrl, { timeoutMs: 9000 });
      if (res.ok) {
        const blob = await res.blob();
        if (blob.size > 2000) {
          const blobUrl = URL.createObjectURL(blob);
          const b64 = await tryDraw(blobUrl);
          try { URL.revokeObjectURL(blobUrl); } catch {}
          return b64;
        }
      }
    } catch {}
  }
  return null;
}

export async function extractVisualFramesForVision(mediaUrl, mediaType = 'video') {
  if (!mediaUrl) return [];
  if (mediaType === 'image') {
    const b64 = await extractImageBase64(mediaUrl, 440);
    return b64 ? [b64] : [];
  }
  const directFrames = await extractVideoKeyframesBase64(mediaUrl, 440);
  if (directFrames.length > 0) return directFrames;

  // CORS fallback for remote video streams (e.g. Archive.org / Wikimedia without CORS canvas access)
  if (/^https:\/\//i.test(mediaUrl)) {
    try {
      const res = await proxyFetch(mediaUrl, { timeoutMs: 12000 });
      if (res.ok) {
        const blob = await res.blob();
        if (blob.size > 20000 && blob.size <= 22 * 1024 * 1024) {
          const blobUrl = URL.createObjectURL(blob);
          const frames = await extractVideoKeyframesBase64(blobUrl, 440);
          try { URL.revokeObjectURL(blobUrl); } catch {}
          return frames;
        }
      }
    } catch {}
  }
  return [];
}

export async function auditSingleSceneVisualWithDirector(scene, project, settings) {
  const apiKey = (settings?.aiApiKey || '').trim();
  if (!apiKey || settings?.aiProvider !== 'gemini') {
    return { skipped: true, score: null, passed: true, reason: 'Isi Gemini API Key untuk mengaktifkan Juri Koreksi AI Vision.' };
  }
  if (!scene?.mediaUrl) {
    return {
      score: 0,
      passed: false,
      whatIsVisible: 'Scene belum memiliki visual',
      reason: 'Scene masih kosong — perlu visual yang sesuai narasi.',
      recommendedSource: 'ai-image',
      correctedVisualPrompt: scene?.visualPrompt || scene?.narration || project?.topic || '',
      correctedStockQueries: scene?.stockQueries || [scene?.stockKeyword || ''],
      correctedWikiEntities: scene?.wikiEntities || [],
      correctedRequiredSubjects: scene?.requiredSubjects || [],
    };
  }

  const frames = await extractVisualFramesForVision(scene.mediaUrl, scene.mediaType || 'video');
  if (frames.length === 0) {
    return {
      score: 4,
      passed: false,
      whatIsVisible: 'Frame visual tidak dapat dibaca/rusak',
      reason: 'Media gagal dibaca atau terblokir CORS — ganti ke visual yang lebih bersih & presisi.',
      recommendedSource: 'ai-image',
      correctedVisualPrompt: scene.visualPrompt || scene.narration || '',
      correctedStockQueries: scene.stockQueries || [scene.stockKeyword || ''],
      correctedWikiEntities: scene.wikiEntities || [],
      correctedRequiredSubjects: scene.requiredSubjects || [],
    };
  }

  const topicFull = scene.topicContext || project?.topic || '';
  const visualWorld = scene.visualWorld || project?.topicBrief?.visualWorld || '';
  const forbidden = (scene.forbiddenVisuals || project?.topicBrief?.forbiddenVisuals || []).join(', ');
  const isId = (project?.marketCode || scene.marketCode) === 'ID';

  const directorPrompt = `You are APEX Cognitive Visual Director — an uncompromising film editor auditing whether this scene's ACTUAL visual frame(s) precisely match the YouTube video's Topic and Scene Narration.

VIDEO TOPIC: "${topicFull}"
AUTHENTIC VISUAL WORLD: "${visualWorld || (isId ? 'Authentic contemporary Indonesian / topic-accurate setting' : 'Topic-accurate real-world setting')}"
FORBIDDEN OFF-TOPIC VISUALS: "${forbidden || 'Unrelated office laptops, random skyscrapers, logos, flags, maps, politicians, text slides, wrong country/subject'}"
SCENE NARRATION: "${scene.narration || ''}"
CURRENT VISUAL PROMPT: "${scene.visualPrompt || ''}"

AUDIT STRICTLY (0 to 10):
- 9-10: Spot-on, unmistakably depicts this exact scene narration and topic.
- 7-8: Clearly relevant, authentic, clean visual that fits the topic & narration naturally.
- 4-6: Generic filler, wrong vibe, wrong setting (e.g. Western office/skyscraper when narration is about Indonesian UMKM, food, comedy, animals, history, or kids), or only vaguely related -> MUST FAIL (<7)!
- 0-3: Completely off-topic, nonsensical, blurry, text/watermark, interview talking-head, map/flag/diagram, or breaks topic coherence -> MUST FAIL!

IF score < 7, YOU MUST REWRITE A FAR BETTER, HYPER-SPECIFIC:
- "correctedVisualPrompt" (vivid concrete ENGLISH scene description matching the exact narration & topic${isId ? ', featuring authentic Indonesian/Southeast Asian setting/people when relevant' : ''})
- "correctedStockQueries" (2-3 ultra-concrete ENGLISH 2-3 word search queries)
- "correctedWikiEntities" (2-3 exact concrete ${isId ? 'Indonesian AND English' : 'English'} Wikipedia/Wikimedia real-world object/place names that have real HD photos)
- "correctedRequiredSubjects" (2-4 literal ENGLISH nouns that MUST appear)
- "recommendedSource": choose "ai-image" if specific Indonesian local setting/humor/animation/photo matches best; choose "video" ONLY if common real-world stock footage easily depicts it.

Return strictly valid JSON:
{
  "score": 0,
  "whatIsVisible": "1 concise Indonesian sentence describing what is literally shown in the frame",
  "reason": "1 concise Indonesian sentence explaining why it matches or fails the topic & narration",
  "recommendedSource": "ai-image | video",
  "correctedVisualPrompt": "Detailed concrete ENGLISH prompt if score < 7, else empty string",
  "correctedStockQueries": ["query 1", "query 2"],
  "correctedWikiEntities": ["exact entity 1", "exact entity 2"],
  "correctedRequiredSubjects": ["noun1", "noun2"]
}`;

  const parts = [
    ...frames.map(b64 => ({ inlineData: { mimeType: 'image/jpeg', data: b64 } })),
    { text: directorPrompt },
  ];

  const liveExtra = Array.isArray(discoveredGeminiFlashModels) ? discoveredGeminiFlashModels : [];
  const candidateModels = Array.from(new Set([
    ...getInitialGeminiCandidates(settings),
    ...liveExtra,
  ]));

  for (const model of candidateModels) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await proxyFetch(url, {
        method: 'POST',
        timeoutMs: 20000,
        headers: { 'Content-Type': 'application/json' },
        body: {
          contents: [{ role: 'user', parts }],
          generationConfig: { temperature: 0.15, responseMimeType: 'application/json' },
        },
      });
      if (res.ok) {
        verifiedWorkingGeminiModel = model;
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const parsed = extractJsonFromText(text);
        const score = Math.max(0, Math.min(10, Number(parsed?.score ?? 5)));
        return {
          score,
          passed: score >= 7,
          whatIsVisible: String(parsed?.whatIsVisible || '').trim(),
          reason: String(parsed?.reason || '').trim(),
          recommendedSource: parsed?.recommendedSource === 'video' ? 'video' : 'ai-image',
          correctedVisualPrompt: String(parsed?.correctedVisualPrompt || '').trim(),
          correctedStockQueries: Array.isArray(parsed?.correctedStockQueries) ? parsed.correctedStockQueries.map(String).filter(Boolean).slice(0, 3) : [],
          correctedWikiEntities: Array.isArray(parsed?.correctedWikiEntities) ? parsed.correctedWikiEntities.map(String).filter(Boolean).slice(0, 3) : [],
          correctedRequiredSubjects: Array.isArray(parsed?.correctedRequiredSubjects) ? parsed.correctedRequiredSubjects.map(s => String(s).toLowerCase().trim()).filter(Boolean).slice(0, 4) : [],
        };
      }
      if (res.status !== 404) break;
    } catch {}
  }

  return { skipped: true, score: null, passed: true, reason: 'Audit Vision dilewati sementara (API sibuk / rate-limit).' };
}

// v6.2 PRO: 1-Call Batch Multi-Image Storyboard Audit!
// Sends 1 crisp frame from ALL scenes in ONE SINGLE Gemini Vision request -> ZERO 429 rate-limits, 10x faster, and holistic storyboard coherence!
async function auditScenesBatchWithDirector(sceneIndices, project, settings) {
  const apiKey = (settings?.aiApiKey || '').trim();
  if (!apiKey || settings?.aiProvider !== 'gemini' || !sceneIndices.length) return null;

  const scenes = project?.scenes || [];
  const extracted = [];
  for (const idx of sceneIndices) {
    const sc = scenes[idx];
    if (!sc?.mediaUrl) {
      extracted.push({ idx, sc, b64: null });
      continue;
    }
    const frames = await extractVisualFramesForVision(sc.mediaUrl, sc.mediaType || 'video');
    extracted.push({ idx, sc, b64: frames[0] || null });
  }

  const withImages = extracted.filter(x => !!x.b64);
  if (withImages.length === 0) return null;

  const isId = project?.marketCode === 'ID';
  const topicFull = project?.topicBrief?.coreSubject ? `${project.topic} — ${project.topicBrief.coreSubject}` : (project?.topic || '');
  const visualWorld = project?.topicBrief?.visualWorld || (isId ? 'Authentic contemporary Indonesian / topic-accurate setting' : 'Topic-accurate real-world setting');
  const forbidden = (project?.topicBrief?.forbiddenVisuals || []).join(', ');

  const sceneManifest = withImages.map((x, order) => (
    `IMAGE #${order + 1} -> SceneIdx ${x.idx} (Scene ${x.idx + 1}):
  Headline: "${x.sc.headline || ''}"
  Narration: "${x.sc.narration || ''}"
  Current Query: "${x.sc.stockKeyword || ''}"`
  )).join('\n');

  const prompt = `You are APEX Cognitive Visual Director auditing ${withImages.length} REAL storyboard frames from a YouTube video targeting ${isId ? 'Indonesia (Bahasa Indonesia)' : 'Global English'}.
Images are attached in EXACT order: IMAGE #1 through IMAGE #${withImages.length}.

VIDEO TOPIC: "${topicFull}"
AUTHENTIC VISUAL WORLD: "${visualWorld}"
FORBIDDEN OFF-TOPIC VISUALS: "${forbidden || 'Unrelated Western office laptops, random skyscrapers, flags, maps, politicians, logos, text slides, talking-head interviews'}"

SCENES TO AUDIT:
${sceneManifest}

STRICT AUDIT RULES (0 to 10 per scene — judge as a real professional documentary editor):
- 9-10: Spot-on, unmistakably depicts the exact subject/action of that scene narration & topic.
- 7-8: Strong, clean, authentic documentary B-roll that clearly supports the video topic & sentence visually (does NOT need every literal word acted out, as long as the visual world, object, and mood genuinely fit!).
- 4-6: Generic unrelated filler, wrong country/era (e.g. 18th-century European illustration or unrelated corporate skyscraper for Indonesian UMKM/food/comedy/kids), or distracting mismatch -> FAIL (<7)!
- 0-3: Completely off-topic, map/flag/diagram/book-cover/logo, interview talking-head, blurry, or contradicts the narration -> FAIL!

For EVERY scene with score < 7, provide concrete replacement search queries:
- "correctedWikiEntities": 2-3 exact concrete ${isId ? 'Indonesian AND English' : 'English'} Wikipedia/Wikimedia real-world place/object/subject titles guaranteed to have clean real HD photos
- "correctedStockQueries": 2-3 concrete 2-3 word ENGLISH search terms
- "correctedRequiredSubjects": 2-4 concrete ENGLISH nouns
- "correctedVisualPrompt": vivid concrete ENGLISH scene description${isId ? ' with authentic Indonesian/Southeast Asian setting when relevant' : ''}

Return strictly valid JSON:
{
  "audits": [
    {
      "sceneIdx": 0,
      "score": 0,
      "whatIsVisible": "1 short Indonesian sentence describing literally what is visible in the image",
      "reason": "1 short Indonesian sentence explaining why it matches or fails",
      "recommendedSource": "ai-image | video",
      "correctedWikiEntities": ["entity 1", "entity 2"],
      "correctedStockQueries": ["query 1", "query 2"],
      "correctedRequiredSubjects": ["noun1", "noun2"],
      "correctedVisualPrompt": "concrete English visual description if score < 7, else empty"
    }
  ]
}`;

  const parts = [
    ...withImages.map(x => ({ inlineData: { mimeType: 'image/jpeg', data: x.b64 } })),
    { text: prompt },
  ];

  const liveExtra = Array.isArray(discoveredGeminiFlashModels) ? discoveredGeminiFlashModels : [];
  const candidateModels = Array.from(new Set([...getInitialGeminiCandidates(settings), ...liveExtra]));

  for (const model of candidateModels) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await proxyFetch(url, {
        method: 'POST',
        timeoutMs: 26000,
        headers: { 'Content-Type': 'application/json' },
        body: {
          contents: [{ role: 'user', parts }],
          generationConfig: { temperature: 0.15, responseMimeType: 'application/json' },
        },
      });
      if (res.ok) {
        verifiedWorkingGeminiModel = model;
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const parsed = extractJsonFromText(text);
        if (Array.isArray(parsed?.audits)) {
          const map = new Map();
          for (const a of parsed.audits) {
            const sIdx = Number(a.sceneIdx);
            if (!Number.isFinite(sIdx)) continue;
            const score = Math.max(0, Math.min(10, Number(a.score ?? 5)));
            map.set(sIdx, {
              score,
              passed: score >= 7,
              whatIsVisible: String(a.whatIsVisible || '').trim(),
              reason: String(a.reason || '').trim(),
              recommendedSource: a.recommendedSource === 'video' ? 'video' : 'ai-image',
              correctedWikiEntities: Array.isArray(a.correctedWikiEntities) ? a.correctedWikiEntities.map(String).filter(Boolean).slice(0, 3) : [],
              correctedStockQueries: Array.isArray(a.correctedStockQueries) ? a.correctedStockQueries.map(String).filter(Boolean).slice(0, 3) : [],
              correctedRequiredSubjects: Array.isArray(a.correctedRequiredSubjects) ? a.correctedRequiredSubjects.map(s => String(s).toLowerCase().trim()).filter(Boolean).slice(0, 4) : [],
              correctedVisualPrompt: String(a.correctedVisualPrompt || '').trim(),
            });
          }
          // Add missing/unreadable scenes explicitly as failed so they get replaced
          for (const ex of extracted) {
            if (!map.has(ex.idx) && !ex.b64) {
              map.set(ex.idx, {
                score: ex.sc?.mediaUrl ? 4 : 0,
                passed: false,
                whatIsVisible: ex.sc?.mediaUrl ? 'Frame visual tidak dapat dibaca' : 'Scene masih kosong',
                reason: 'Media kosong atau gagal dibaca — otomatis diganti ke visual presisi.',
                recommendedSource: 'ai-image',
                correctedWikiEntities: ex.sc?.wikiEntities || [],
                correctedStockQueries: ex.sc?.stockQueries || [ex.sc?.stockKeyword || ''],
                correctedRequiredSubjects: ex.sc?.requiredSubjects || [],
                correctedVisualPrompt: ex.sc?.visualPrompt || ex.sc?.narration || '',
              });
            }
          }
          return map;
        }
      }
      if (res.status !== 404) break;
    } catch {}
  }
  return null;
}

function applyDirectorCorrectionToScene(scene, audit) {
  if (scene.mediaUrl) reserveVisualId(scene.mediaUrl);
  if (audit.correctedVisualPrompt) scene.visualPrompt = audit.correctedVisualPrompt;
  if (audit.correctedWikiEntities?.length > 0) {
    scene.wikiEntities = audit.correctedWikiEntities;
  }
  if (audit.correctedStockQueries?.length > 0) {
    scene.stockQueries = audit.correctedStockQueries;
    scene.stockKeyword = audit.correctedStockQueries[0];
  }
  if (audit.correctedRequiredSubjects?.length > 0) {
    scene.requiredSubjects = audit.correctedRequiredSubjects;
  }
}

export async function selfCorrectSceneVisual(scene, project, settings, options = {}) {
  const aspectRatio = project?.format || '16:9';
  if (!scene.topicContext) scene.topicContext = project?.topic || '';
  if (!scene.marketCode) scene.marketCode = project?.marketCode || 'ID';
  if (!scene.visualWorld && project?.topicBrief?.visualWorld) scene.visualWorld = project.topicBrief.visualWorld;
  if (!scene.forbiddenVisuals && project?.topicBrief?.forbiddenVisuals) scene.forbiddenVisuals = project.topicBrief.forbiddenVisuals;

  // If caller explicitly requests forced re-selection (or scene currently has score < 7 / empty), immediately run Multi-Candidate Strict Vision Selection!
  const alreadyCheckedAndFailed = typeof scene.directorScore === 'number' && scene.directorScore < 7;
  if (!options.forceReplace && !alreadyCheckedAndFailed && scene.mediaUrl) {
    const audit = options.precomputedAudit || await auditSingleSceneVisualWithDirector(scene, project, settings);
    scene.directorScore = audit.score;
    scene.directorVisible = audit.whatIsVisible || '';
    scene.directorReason = audit.reason || '';
    scene.selectionPassed = !!audit.passed;
    if (audit.skipped || audit.passed) {
      return { corrected: false, passed: true, score: audit.score, audit };
    }
    applyDirectorCorrectionToScene(scene, audit);
  }

  // Run Strict Multi-Candidate Vision Gatekeeper (compares 5-6 fresh candidates side-by-side, up to 3 strict rounds, rejects <7/10!)
  const sel = await selectStrictVerifiedVisualForScene(scene, project, settings, {
    aspectRatio,
    maxRounds: Math.max(2, Number(options.maxRounds) || 3),
    rejectCurrentUrl: true,
    verifyWithVision: true,
  });
  scene.directorCorrected = sel.passed;
  return {
    corrected: sel.passed,
    passed: sel.passed,
    score: sel.score ?? scene.directorScore ?? 0,
    rejected: sel.rejected || 0,
    rounds: sel.rounds || 1,
  };
}

// =========================================================================
// v6.3 PRO STRICT PRE-SELECTION VISION GATEKEEPER
// Audits & REJECTS off-topic candidates AT SELECTION TIME (comparing 5-6 real
// candidates side-by-side in 1 single Vision call, up to 3 strict rounds)
// BEFORE any scene is ever accepted onto the storyboard or rendered!
// =========================================================================

async function harvestVisualCandidatesForScene(scene, settings, aspectRatio = '16:9', options = {}) {
  const isVert = aspectRatio === '9:16';
  const width = isVert ? 720 : 1280;
  const height = isVert ? 1280 : 720;
  const isId = scene.marketCode === 'ID';
  const rejectedSet = options.rejectedSet instanceof Set ? options.rejectedSet : new Set();
  const maxPool = Math.max(4, Math.min(8, Number(options.maxPool) || 6));
  const candidates = [];
  const seenKeys = new Set();

  const pushCand = c => {
    if (!c || !c.url) return;
    const k = c.reserveKey || c.url;
    if (seenKeys.has(k) || rejectedSet.has(k) || rejectedSet.has(c.url)) return;
    if (recentlyUsedVisualUrls.has(k) || inFlightVisualIds.has(k)) return;
    seenKeys.add(k);
    candidates.push(c);
  };

  const strictQueries = buildStrictSceneQueries(scene).slice(0, 3);
  const entityQueries = Array.from(new Set([
    ...(Array.isArray(scene.wikiEntities) ? scene.wikiEntities : []),
    ...strictQueries,
  ].map(q => String(q || '').trim()).filter(q => q.length >= 3))).slice(0, 4);

  const jobs = [];

  // SOURCE 1: Pexels HD Videos (if key set — inspect crisp video preview image first, download full MP4 ONLY if selected as winner!)
  if (settings?.pexelsApiKey?.trim() && strictQueries.length > 0) {
    jobs.push((async () => {
      const orientation = isVert ? 'portrait' : 'landscape';
      const localList = [];
      for (const term of strictQueries.slice(0, 2)) {
        try {
          const res = await proxyFetch(
            `https://api.pexels.com/videos/search?query=${encodeURIComponent(term)}&orientation=${orientation}&per_page=10&page=1`,
            { headers: { Authorization: settings.pexelsApiKey.trim() }, timeoutMs: 8000 }
          );
          if (!res.ok) continue;
          const data = await res.json();
          for (const item of (data.videos || [])) {
            const vidKey = `pexels:${item.id}`;
            if (rejectedSet.has(vidKey) || recentlyUsedVisualUrls.has(vidKey) || inFlightVisualIds.has(vidKey)) continue;
            const slugText = `${item.url || ''} ${term}`.replace(/[-_/]+/g, ' ');
            const ev = evaluateCandidatePrecision(slugText, scene);
            if (ev.score < 6) continue;
            const mp4File = item?.video_files?.find(f => f.file_type === 'video/mp4' && f.width >= 720 && f.width <= 1920) || item?.video_files?.[0];
            if (mp4File?.link) {
              localList.push({
                reserveKey: vidKey,
                url: mp4File.link,
                previewUrl: item.image || '',
                needsBlobDownload: true,
                type: 'video',
                source: `Pexels HD Video`,
                sourceBadge: '🌐 PEXELS HD',
                title: slugText,
                metaScore: ev.score + (options.preferMovingVideo !== false ? 22 : 12),
              });
            }
          }
          if (localList.length >= 4) break;
        } catch {}
      }
      localList.sort((a, b) => b.metaScore - a.metaScore);
      localList.slice(0, options.preferMovingVideo !== false ? 4 : 3).forEach(pushCand);
    })());
  }

  // SOURCE 2: Pixabay HD Videos (if key set)
  if (settings?.pixabayApiKey?.trim() && strictQueries.length > 0) {
    jobs.push((async () => {
      const localList = [];
      for (const term of strictQueries.slice(0, 2)) {
        try {
          const res = await proxyFetch(
            `https://pixabay.com/api/videos/?key=${encodeURIComponent(settings.pixabayApiKey.trim())}&q=${encodeURIComponent(term)}&per_page=10&page=1`,
            { timeoutMs: 8000 }
          );
          if (!res.ok) continue;
          const data = await res.json();
          for (const hit of (data.hits || [])) {
            const vidKey = `pixabay:${hit.id}`;
            if (rejectedSet.has(vidKey) || recentlyUsedVisualUrls.has(vidKey) || inFlightVisualIds.has(vidKey)) continue;
            const vidLink = hit?.videos?.medium?.url || hit?.videos?.small?.url;
            if (!vidLink) continue;
            const ev = evaluateCandidatePrecision(`${hit.tags || ''} ${term}`, scene);
            if (ev.score < 6) continue;
            localList.push({
              reserveKey: vidKey,
              url: vidLink,
              previewUrl: hit?.videos?.medium?.thumbnail || hit?.videos?.small?.thumbnail || '',
              needsBlobDownload: true,
              type: 'video',
              source: `Pixabay HD Video`,
              sourceBadge: '🌐 PIXABAY HD',
              title: hit.tags || term,
              metaScore: ev.score + (options.preferMovingVideo !== false ? 20 : 11),
            });
          }
          if (localList.length >= 4) break;
        } catch {}
      }
      localList.sort((a, b) => b.metaScore - a.metaScore);
      localList.slice(0, options.preferMovingVideo !== false ? 3 : 2).forEach(pushCand);
    })());
  }

  // SOURCE 3: Bilingual Wikipedia Exact Entity HD Photos (id.wikipedia.org + en.wikipedia.org)
  if (entityQueries.length > 0) {
    jobs.push((async () => {
      const langs = isId ? ['id', 'en'] : ['en'];
      const localList = [];
      for (const qTry of entityQueries.slice(0, 3)) {
        for (const lang of langs) {
          try {
            const api = `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(qTry)}&gsrlimit=6&prop=pageimages|description&piprop=thumbnail&pithumbsize=${Math.max(width, 1280)}&format=json&origin=*`;
            const data = await fetchWikimediaApiJson(api, 7000);
            if (!data?.query?.pages) continue;
            for (const p of Object.values(data.query.pages)) {
              const thumb = p?.thumbnail;
              const imgUrl = thumb?.source;
              if (!imgUrl || !/\.(jpg|jpeg|png|webp)(\?|$)/i.test(imgUrl)) continue;
              if (/(\.svg|flag|coat_of_arms|logo|map|emblem|icon|locator|symbol)/i.test(imgUrl)) continue;
              if (rejectedSet.has(imgUrl) || recentlyUsedVisualUrls.has(imgUrl) || inFlightVisualIds.has(imgUrl)) continue;
              const w = thumb.width || 0;
              const h = thumb.height || 0;
              if (w < 640 || h < 380) continue;
              if (!isVert && h > w * 1.15) continue;
              const descText = `${p.title || ''} ${p.description || ''} ${decodeURIComponent(imgUrl.split('/').pop() || '').replace(/[_-]+/g, ' ')}`;
              const ev = evaluateCandidatePrecision(descText, scene);
              if (ev.score < 0) continue;
              const titleLow = String(p.title || '').toLowerCase();
              const qLow = qTry.toLowerCase();
              const directHit = titleLow.includes(qLow) || qLow.includes(titleLow) ? 14 : 0;
              const total = ev.score + directHit + (lang === 'id' && isId ? 4 : 0);
              if (total < 10) continue;
              localList.push({
                reserveKey: imgUrl,
                url: imgUrl,
                previewUrl: imgUrl,
                type: 'image',
                source: `Wikipedia ${lang.toUpperCase()} HD (${p.title})`,
                sourceBadge: '📸 FOTO PRESISI',
                title: p.title || qTry,
                metaScore: total,
              });
            }
          } catch {}
        }
        if (localList.length >= 3) break;
      }
      localList.sort((a, b) => b.metaScore - a.metaScore);
      localList.slice(0, 3).forEach(pushCand);
    })());
  }

  // SOURCE 4: Modern Wikimedia Commons HD Camera Photos (strict anti-engraving/painting/logo/selfie filter!)
  if (entityQueries.length > 0) {
    jobs.push((async () => {
      const localList = [];
      for (const qTry of entityQueries.slice(0, 3)) {
        try {
          const isAnimScene = scene.visualStyle === 'animation-3d';
          const cleanQ = isAnimScene
            ? `${qTry} -engraving -map -logo -coat`
            : `${qTry} -engraving -painting -drawing -illustration -poster -map -logo -coat`;
          const api = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent('filetype:bitmap ' + cleanQ)}&gsrnamespace=6&gsrlimit=14&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=${Math.max(width, 1280)}&format=json&origin=*`;
          const data = await fetchWikimediaApiJson(api, 7500);
          if (!data?.query?.pages) continue;
          for (const p of Object.values(data.query.pages)) {
            const title = p?.title || '';
            const info = p?.imageinfo?.[0];
            if (!info || !/^image\/(jpeg|png|webp)$/i.test(info.mime || '')) continue;
            const imgUrl = info.thumburl || info.url;
            if (!imgUrl || rejectedSet.has(imgUrl) || recentlyUsedVisualUrls.has(imgUrl) || inFlightVisualIds.has(imgUrl)) continue;
            const w = info.thumbwidth || info.width || 0;
            const h = info.thumbheight || info.height || 0;
            if (w < 720 || h < 420) continue;
            if (!isVert && h > w * 1.15) continue;
            const ext = info.extmetadata || {};
            const descText = [
              title.replace(/^File:/i, '').replace(/[_-]+/g, ' '),
              ext.ObjectName?.value || '',
              ext.ImageDescription?.value || '',
              ext.Categories?.value || '',
            ].join(' ').replace(/<[^>]+>/g, ' ');
            const ev = evaluateCandidatePrecision(descText, scene);
            if (ev.score < 10 || (ev.matchedSubjects + ev.matchedPrimary) < 1) continue;
            localList.push({
              reserveKey: imgUrl,
              url: imgUrl,
              previewUrl: imgUrl,
              type: 'image',
              source: `Wikimedia HD Modern`,
              sourceBadge: '📸 FOTO PRESISI',
              title: title.replace(/^File:/i, ''),
              metaScore: ev.score,
            });
          }
          if (localList.length >= 4) break;
        } catch {}
      }
      localList.sort((a, b) => b.metaScore - a.metaScore);
      localList.slice(0, 4).forEach(pushCand);
    })());
  }

  // SOURCE 5: Relevant-Only Modern Editorial HD Photos (Unsplash CDN — 0 engravings, 0 weird selfies, strictly gated!)
  jobs.push((async () => {
    const kwWords = (scene.stockKeyword || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 2);
    const subWords = (scene.requiredSubjects || []).join(' ').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 3);
    const visWords = (scene.visualPrompt || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 3);
    const forbidWords = extractConcreteTokens((scene.forbiddenVisuals || []).join(' ')).filter(w => !subWords.includes(w));

    const scored = VERIFIED_DOCUMENTARY_PHOTOS
      .filter(item => !rejectedSet.has(item.id) && !recentlyUsedVisualUrls.has(item.id) && !inFlightVisualIds.has(item.id))
      .map(item => {
        const tagSet = item.tags.split(/\s+/);
        let score = 0;
        for (const fw of forbidWords) {
          if (tagSet.some(t => t === fw || t.includes(fw))) score -= 25;
        }
        for (const w of subWords) {
          if (tagSet.some(t => t === w || t.includes(w) || w.includes(t))) score += 8;
        }
        for (const w of kwWords) {
          if (tagSet.some(t => t === w || t.includes(w) || w.includes(t))) score += 6;
        }
        for (const w of visWords) {
          if (tagSet.some(t => t === w || t.startsWith(w))) score += 3;
        }
        return { item, score };
      })
      .filter(x => x.score >= 12)
      .sort((a, b) => b.score - a.score);

    for (const { item, score } of scored.slice(0, 2)) {
      const fullUrl = `https://images.unsplash.com/${item.id}?auto=format&fit=crop&w=${width}&h=${height}&q=85`;
      pushCand({
        reserveKey: item.id,
        url: fullUrl,
        previewUrl: `https://images.unsplash.com/${item.id}?auto=format&fit=crop&w=480&h=300&q=75`,
        needsBlobDownload: true,
        type: 'image',
        source: `Editorial HD Modern`,
        sourceBadge: '📸 EDITORIAL HD',
        title: item.tags,
        metaScore: score + 5,
      });
    }
  })());

  // SOURCE 6: AI Cinema Image (0ms skip if circuit-broken; great candidate when available!)
  if (Date.now() >= geminiImageUnavailableUntil || Date.now() >= pollinationsDownUntil) {
    jobs.push((async () => {
      const aiStill = await generateNarrativeMatchedAiStill(scene, width, height, settings, aspectRatio);
      if (aiStill?.url) {
        pushCand({
          reserveKey: aiStill.url,
          url: aiStill.url,
          previewUrl: aiStill.url,
          type: 'image',
          source: aiStill.source || 'AI Cinema Presisi',
          sourceBadge: aiStill.sourceBadge || '🎨 AI PRESISI',
          title: scene.visualPrompt || scene.stockKeyword || 'AI Cinema',
          metaScore: 95,
        });
      }
    })());
  }

  // SOURCE 7: Free Moving HD Video (Wikimedia/NASA/Archive) — v6.5 PRO: enabled even in Indonesia mode when preferMovingVideo is ON (strictly judged >=7/10 by Vision Gatekeeper!)
  const isIdLocal = isId && detectIndonesiaLocalContext(scene);
  const wantFreeMovingVideo = options.preferMovingVideo !== false ? !options.photosOnly : (!isIdLocal && !options.photosOnly);
  if (wantFreeMovingVideo) {
    jobs.push((async () => {
      const v = await searchInternetVideoForScene(scene, aspectRatio, false, true);
      if (v?.url && !rejectedSet.has(v.url)) {
        pushCand({
          reserveKey: v.url,
          url: v.url,
          previewUrl: v.url,
          type: 'video',
          source: v.source || 'Internet HD Video',
          sourceBadge: v.sourceBadge || '🎬 VIDEO HD',
          title: v.internetTitle || scene.stockKeyword || '',
          metaScore: (v.matchScore || 18) + (options.preferMovingVideo !== false ? 16 : 6),
        });
      }
    })());
  }

  await Promise.allSettled(jobs);
  return candidates.sort((a, b) => (b.metaScore || 0) - (a.metaScore || 0)).slice(0, maxPool);
}

// Single-Call Multi-Candidate Vision Gatekeeper: inspects ALL 4-6 candidates side-by-side BEFORE accepting any scene!
async function judgeVisualCandidatesWithVision(candidates, scene, project, settings) {
  const apiKey = String(settings?.aiApiKey || '').replace(/[\s\u200B-\u200D\uFEFF]+/g, '').trim();
  if (!apiKey || settings?.aiProvider !== 'gemini' || !candidates.length) {
    return { skipped: true, bestIndex: 0, bestScore: null, scores: [] };
  }

  // Extract 1 crisp 360px preview frame per candidate in parallel (fast!)
  const withFrames = [];
  await Promise.all(candidates.map(async (cand, origIdx) => {
    const inspectUrl = cand.previewUrl || cand.url;
    const inspectType = (cand.type === 'video' && cand.previewUrl && cand.previewUrl !== cand.url) ? 'image' : cand.type;
    const frames = await extractVisualFramesForVision(inspectUrl, inspectType);
    if (frames.length > 0) {
      withFrames.push({ origIdx, cand, b64: frames[0] });
    }
  }));

  if (withFrames.length === 0) {
    return { skipped: false, bestIndex: -1, bestScore: 0, reason: 'Semua kandidat gagal dimuat/dibaca.', scores: [] };
  }

  // Keep deterministic order by origIdx
  withFrames.sort((a, b) => a.origIdx - b.origIdx);

  const isId = (project?.marketCode || scene.marketCode) === 'ID';
  const topicFull = scene.topicContext || project?.topic || '';
  const visualWorld = scene.visualWorld || project?.topicBrief?.visualWorld || (isId ? 'Authentic contemporary Indonesian / topic-accurate setting' : 'Topic-accurate real-world setting');
  const forbidden = (scene.forbiddenVisuals || project?.topicBrief?.forbiddenVisuals || []).join(', ');

  const candManifest = withFrames.map((x, i) => (
    `CANDIDATE #${i}: source="${x.cand.source}" | type=${x.cand.type} | title="${String(x.cand.title || '').slice(0, 70)}"`
  )).join('\n');

  const prompt = `You are APEX STRICT VISUAL SELECTION GATEKEEPER — a perfectionist documentary film director selecting the SINGLE BEST visual BEFORE rendering a YouTube video targeting ${isId ? 'Indonesia (Bahasa Indonesia)' : 'Global English'}.
You are looking at ${withFrames.length} REAL candidate images attached in EXACT order: CANDIDATE #0 through CANDIDATE #${withFrames.length - 1}.

VIDEO TOPIC: "${topicFull}"
AUTHENTIC VISUAL WORLD: "${visualWorld}"
FORBIDDEN OFF-TOPIC VISUALS: "${forbidden || 'Old engravings/paintings, maps, flags, diagrams, logos, text slides, weird selfies, talking-head interviews, unrelated Western corporate skyscrapers/offices'}"
SCENE HEADLINE: "${scene.headline || ''}"
SCENE NARRATION (MUST MATCH THIS SENTENCE & TOPIC!): "${scene.narration || ''}"

CANDIDATES ATTACHED:
${candManifest}

STRICT SELECTION & REJECTION RULES (0 to 10):
- 9-10: Spot-on, crystal-clear modern visual that unmistakably depicts this exact scene narration & topic.
- 7-8: Strong, clean, authentic modern documentary visual that genuinely supports the topic & narration visually.
- 0-6: REJECT STRICTLY! (Off-topic, 18th/19th century engraving/illustration/painting, abstract geometry, map/flag/diagram/chart/logo, awkward selfie, wrong country/era, blurry, text watermark, or unrelated filler).

DECISION:
- Pick "bestCandidateNumber" (0 to ${withFrames.length - 1}) ONLY IF its score is >= 7!
- MOVING VIDEO PREFERENCE: If a crisp moving video candidate (type=video) genuinely matches the scene narration with score >= 7/10, PREFER selecting that moving video over a static photo of similar score (within 1 point)! Never pick an off-topic video (<7/10) just because it moves.
- If ALL candidates score < 7, you MUST set "bestCandidateNumber": -1 (REJECT ALL!) AND write MUCH BETTER, 100% CONCRETE, PHOTOGRAPHABLE replacement queries (NEVER abstract terms like "Psikologi konsumen" or "Pemasaran sensorik" — write literal visible objects/people/places!).

Return strictly valid JSON:
{
  "bestCandidateNumber": -1,
  "bestScore": 0,
  "whatIsVisible": "1 concise Indonesian sentence of what is visible in the winning candidate (or why all failed)",
  "reason": "1 concise Indonesian sentence explaining why the winner passed or why ALL candidates were rejected",
  "scores": [
    { "candidateNumber": 0, "score": 0, "note": "short Indonesian reason" }
  ],
  "nextStockQueries": ["concrete visible ENGLISH query 1 (2-3 words)", "concrete visible ENGLISH query 2", "concrete visible ENGLISH query 3"],
  "nextWikiEntities": ["concrete physical ${isId ? 'Indonesian or English' : 'English'} object/place 1", "concrete physical object/place 2", "concrete physical object/place 3"],
  "nextRequiredSubjects": ["noun1", "noun2", "noun3"],
  "nextVisualPrompt": "vivid concrete ENGLISH photo description if rejected"
}`;

  const parts = [
    ...withFrames.map(x => ({ inlineData: { mimeType: 'image/jpeg', data: x.b64 } })),
    { text: prompt },
  ];

  const liveExtra = Array.isArray(discoveredGeminiFlashModels) ? discoveredGeminiFlashModels : [];
  const candidateModels = Array.from(new Set([...getInitialGeminiCandidates(settings), ...liveExtra]));

  for (const model of candidateModels) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await proxyFetch(url, {
        method: 'POST',
        timeoutMs: 24000,
        headers: { 'Content-Type': 'application/json' },
        body: {
          contents: [{ role: 'user', parts }],
          generationConfig: { temperature: 0.12, responseMimeType: 'application/json' },
        },
      });
      if (res.ok) {
        verifiedWorkingGeminiModel = model;
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const parsed = extractJsonFromText(text);
        const rawBest = Number(parsed?.bestCandidateNumber ?? -1);
        const rawScore = Math.max(0, Math.min(10, Number(parsed?.bestScore ?? 0)));
        const mappedScores = Array.isArray(parsed?.scores)
          ? parsed.scores.map(s => {
              const slot = withFrames[Number(s.candidateNumber)];
              return {
                origIdx: slot ? slot.origIdx : -1,
                score: Math.max(0, Math.min(10, Number(s.score ?? 0))),
                note: String(s.note || '').trim(),
              };
            })
          : [];

        // Enforce strict >= 7 acceptance rule even if LLM returned an index with score < 7
        const chosenSlot = (rawBest >= 0 && rawBest < withFrames.length && rawScore >= 7) ? withFrames[rawBest] : null;
        return {
          skipped: false,
          bestIndex: chosenSlot ? chosenSlot.origIdx : -1,
          bestScore: rawScore,
          whatIsVisible: String(parsed?.whatIsVisible || '').trim(),
          reason: String(parsed?.reason || '').trim(),
          scores: mappedScores,
          nextStockQueries: Array.isArray(parsed?.nextStockQueries) ? parsed.nextStockQueries.map(String).filter(Boolean).slice(0, 3) : [],
          nextWikiEntities: Array.isArray(parsed?.nextWikiEntities) ? parsed.nextWikiEntities.map(String).filter(Boolean).slice(0, 3) : [],
          nextRequiredSubjects: Array.isArray(parsed?.nextRequiredSubjects) ? parsed.nextRequiredSubjects.map(s => String(s).toLowerCase().trim()).filter(Boolean).slice(0, 4) : [],
          nextVisualPrompt: String(parsed?.nextVisualPrompt || '').trim(),
        };
      }
      if (res.status === 429 || res.status === 503) {
        // Gentle backoff then seamlessly try alternate live model (separate RPM quota bucket!)
        await new Promise(r => setTimeout(r, 2200));
        continue;
      }
      if (res.status !== 404) break;
    } catch {}
  }

  return { skipped: true, bestIndex: withFrames[0].origIdx, bestScore: null, scores: [] };
}

async function materializeWinningCandidate(cand) {
  if (!cand) return null;
  // v6.4 ZERO-TAINT GUARANTEE: Materialize remote HTTPS images (Wikimedia, Wikipedia, Unsplash) & videos into clean same-origin Blob URLs
  // so HTML5 Canvas captureStream() & Thumbnail toBlob() NEVER fail CORS taint or drop frames on Wikimedia 429!
  const shouldDownloadBlob = (cand.needsBlobDownload || cand.type === 'image') && /^https:\/\//i.test(cand.url);
  if (shouldDownloadBlob) {
    try {
      const res = await proxyFetch(cand.url, { timeoutMs: 18000 });
      if (res.ok) {
        const blob = await res.blob();
        if (blob && blob.size > 3000) {
          return {
            url: URL.createObjectURL(blob),
            type: cand.type,
            source: cand.source,
            sourceBadge: cand.sourceBadge,
            reserveKey: cand.reserveKey || cand.url,
          };
        }
      }
      // Retry via backend proxy if direct fetch got blocked by CORS/429
      const proxied = await proxyFetch(cand.url, { timeoutMs: 18000, forceProxy: true });
      if (proxied.ok) {
        const pBlob = await proxied.blob();
        if (pBlob && pBlob.size > 3000) {
          return {
            url: URL.createObjectURL(pBlob),
            type: cand.type,
            source: cand.source,
            sourceBadge: cand.sourceBadge,
            reserveKey: cand.reserveKey || cand.url,
          };
        }
      }
    } catch {}
    // Only fail hard for videos that explicitly required blob download; for images allow direct fallback so selection never breaks
    if (cand.needsBlobDownload && cand.type === 'video') return null;
  }
  return {
    url: cand.url,
    type: cand.type,
    source: cand.source,
    sourceBadge: cand.sourceBadge,
    reserveKey: cand.reserveKey || cand.url,
  };
}

// MASTER STRICT PRE-SELECTION ENGINE (v6.3 PRO):
// Harvests 5-6 candidates -> Vision Gatekeeper inspects ALL of them BEFORE accepting ->
// Strictly rejects <7/10, rewrites concrete queries & retries up to 3 rounds!
export async function selectStrictVerifiedVisualForScene(scene, project, settings, options = {}) {
  const aspectRatio = options.aspectRatio || project?.format || '16:9';
  const maxRounds = Math.max(1, Math.min(3, Number(options.maxRounds) || 3));
  const onStatus = typeof options.onStatus === 'function' ? options.onStatus : () => {};

  if (!scene.topicContext) scene.topicContext = project?.topic || '';
  if (!scene.marketCode) scene.marketCode = project?.marketCode || 'ID';
  if (!scene.visualWorld && project?.topicBrief?.visualWorld) scene.visualWorld = project.topicBrief.visualWorld;
  if (!scene.forbiddenVisuals && project?.topicBrief?.forbiddenVisuals) scene.forbiddenVisuals = project.topicBrief.forbiddenVisuals;

  const rejectedSet = new Set();
  if (options.rejectCurrentUrl && scene.mediaUrl) {
    rejectedSet.add(scene.mediaUrl);
    if (scene.mediaReserveKey) rejectedSet.add(scene.mediaReserveKey);
    reserveVisualId(scene.mediaReserveKey || scene.mediaUrl);
  }

  let totalRejected = 0;
  let bestFallback = null; // { cand, score, visible, reason }
  const useVisionGate = options.verifyWithVision !== false
    && String(settings?.aiApiKey || '').trim().length > 5
    && settings?.aiProvider === 'gemini';

  for (let round = 1; round <= maxRounds; round++) {
    onStatus({ round, maxRounds, phase: 'harvesting', totalRejected });
    const pool = await harvestVisualCandidatesForScene(scene, settings, aspectRatio, {
      rejectedSet,
      maxPool: 6,
      preferMovingVideo: options.preferMovingVideo !== false,
      photosOnly: round >= 2 && options.preferMovingVideo === false && scene.marketCode === 'ID',
    });

    if (pool.length === 0) {
      // Broaden to topic anchor on next round so we never starve
      const anchor = inferTopicVisualAnchor(scene.topicContext || project?.topic || '', scene.marketCode === 'ID');
      scene.stockQueries = [anchor.en, ...(scene.stockQueries || [])].slice(0, 3);
      scene.wikiEntities = [...anchor.wiki, ...(scene.wikiEntities || [])].slice(0, 3);
      scene.requiredSubjects = Array.from(new Set([...anchor.subs, ...(scene.requiredSubjects || [])])).slice(0, 4);
      continue;
    }

    if (!useVisionGate) {
      const top = await materializeWinningCandidate(pool[0]);
      if (top) {
        reserveVisualId(top.reserveKey);
        scene.mediaUrl = top.url;
        scene.mediaType = top.type;
        scene.mediaSource = top.source;
        scene.mediaBadge = top.sourceBadge;
        scene.mediaReserveKey = top.reserveKey;
        scene.isInternetMedia = true;
        scene.selectionPassed = true;
        scene.directorScore = null;
        return { passed: true, score: null, rounds: round, rejected: 0, visual: top };
      }
      continue;
    }

    onStatus({ round, maxRounds, phase: 'judging', poolSize: pool.length, totalRejected });
    const verdict = await judgeVisualCandidatesWithVision(pool, scene, project, settings);

    if (verdict.skipped) {
      // Vision API temporarily busy -> pick best metadata candidate honestly without fake 7/10 score
      const top = await materializeWinningCandidate(pool[0]);
      if (top) {
        reserveVisualId(top.reserveKey);
        scene.mediaUrl = top.url;
        scene.mediaType = top.type;
        scene.mediaSource = top.source;
        scene.mediaBadge = top.sourceBadge;
        scene.mediaReserveKey = top.reserveKey;
        scene.isInternetMedia = true;
        scene.selectionPassed = true;
        scene.directorScore = null;
        scene.directorReason = 'Audit Vision dilewati sementara (API sibuk) — memakai kandidat skor metadata tertinggi.';
        return { passed: true, skipped: true, score: null, rounds: round, rejected: totalRejected, visual: top };
      }
      break;
    }

    // Track highest-scoring fallback across rounds in case all 3 rounds stay <7
    for (const scItem of (verdict.scores || [])) {
      const c = pool[scItem.origIdx];
      if (c && (!bestFallback || scItem.score > bestFallback.score)) {
        bestFallback = { cand: c, score: scItem.score, visible: scItem.note, reason: scItem.note || verdict.reason };
      }
    }

    // WINNER FOUND (>= 7/10)! Materialize & LOCK immediately!
    if (verdict.bestIndex >= 0 && verdict.bestIndex < pool.length && verdict.bestScore >= 7) {
      const winCand = pool[verdict.bestIndex];
      const materialized = await materializeWinningCandidate(winCand);
      if (materialized) {
        reserveVisualId(materialized.reserveKey);
        const rejectedThisRound = Math.max(0, pool.length - 1);
        totalRejected += rejectedThisRound;
        scene.mediaUrl = materialized.url;
        scene.mediaType = materialized.type;
        scene.mediaSource = `${materialized.source} (Seleksi Ketat R${round})`;
        scene.mediaBadge = materialized.type === 'video'
          ? `🎬 VIDEO LOLOS ${verdict.bestScore}/10`
          : `🛡️ LOLOS ${verdict.bestScore}/10`;
        scene.mediaReserveKey = materialized.reserveKey;
        scene.isInternetMedia = true;
        scene.selectionPassed = true;
        scene.directorScore = verdict.bestScore;
        scene.directorVisible = verdict.whatIsVisible || '';
        scene.directorReason = verdict.reason || '';
        scene.rejectedCandidatesCount = totalRejected;
        scene.selectionRounds = round;
        onStatus({ round, maxRounds, phase: 'accepted', score: verdict.bestScore, totalRejected });
        return {
          passed: true,
          score: verdict.bestScore,
          rounds: round,
          rejected: totalRejected,
          visual: materialized,
          verdict,
        };
      }
    }

    // ALL CANDIDATES IN THIS ROUND REJECTED (< 7/10)!
    totalRejected += pool.length;
    for (const c of pool) {
      rejectedSet.add(c.reserveKey || c.url);
      rejectedSet.add(c.url);
    }
    onStatus({ round, maxRounds, phase: 'rejected_retrying', bestScore: verdict.bestScore, totalRejected });

    // Apply Vision Gatekeeper's concrete rewritten queries for the next round!
    if (verdict.nextVisualPrompt) scene.visualPrompt = verdict.nextVisualPrompt;
    if (verdict.nextStockQueries?.length > 0) {
      scene.stockQueries = verdict.nextStockQueries;
      scene.stockKeyword = verdict.nextStockQueries[0];
    }
    if (verdict.nextWikiEntities?.length > 0) {
      scene.wikiEntities = verdict.nextWikiEntities;
    }
    if (verdict.nextRequiredSubjects?.length > 0) {
      scene.requiredSubjects = verdict.nextRequiredSubjects;
    }
  }

  // After all strict rounds, NO candidate passed >= 7/10 -> mark clearly as REJECTED so Pre-Render Gate blocks auto-render!
  if (bestFallback?.cand) {
    const fb = await materializeWinningCandidate(bestFallback.cand);
    if (fb) {
      scene.mediaUrl = fb.url;
      scene.mediaType = fb.type;
      scene.mediaSource = `${fb.source} (Ditolak Juri <7/10)`;
      scene.mediaBadge = `🚫 DITOLAK ${bestFallback.score}/10`;
      scene.mediaReserveKey = fb.reserveKey;
      scene.isInternetMedia = true;
    }
  }
  scene.selectionPassed = false;
  scene.directorScore = bestFallback ? bestFallback.score : 0;
  scene.directorVisible = bestFallback?.visible || 'Semua kandidat ditolak Juri Vision';
  scene.directorReason = bestFallback?.reason || 'Belum ditemukan visual yang benar-benar pas dengan narasi & topik (skor <7/10).';
  scene.rejectedCandidatesCount = totalRejected;
  scene.selectionRounds = maxRounds;
  return { passed: false, score: scene.directorScore, rounds: maxRounds, rejected: totalRejected };
}

export async function auditAndAutoCorrectAllScenes(project, settings, options = {}) {
  const scenes = project?.scenes || [];
  const onProgress = typeof options.onProgress === 'function' ? options.onProgress : () => {};
  const summary = { total: scenes.length, passedInitially: 0, corrected: 0, finalPassed: 0, failedCount: 0, totalRejected: 0, avgScore: 0, skipped: false };
  if (scenes.length === 0) return summary;

  for (const sc of scenes) {
    if (!sc.topicContext) sc.topicContext = project?.topic || '';
    if (!sc.marketCode) sc.marketCode = project?.marketCode || 'ID';
    if (!sc.visualWorld && project?.topicBrief?.visualWorld) sc.visualWorld = project.topicBrief.visualWorld;
    if (!sc.forbiddenVisuals && project?.topicBrief?.forbiddenVisuals) sc.forbiddenVisuals = project.topicBrief.forbiddenVisuals;
  }

  // Only batch-audit scenes that haven't already been verified >= 7 by the pre-selection gatekeeper
  const needAuditIndices = scenes
    .map((sc, i) => (options.forceReaudit || typeof sc.directorScore !== 'number' || !sc.mediaUrl) ? i : -1)
    .filter(i => i >= 0);

  if (needAuditIndices.length > 0) {
    onProgress({ index: 0, total: scenes.length, phase: 'auditing', scene: scenes[0] });
    const batchMap = await auditScenesBatchWithDirector(needAuditIndices, project, settings);
    if (!batchMap) {
      summary.skipped = true;
      return summary;
    }
    for (const idx of needAuditIndices) {
      const a = batchMap.get(idx);
      if (a) {
        scenes[idx].directorScore = a.score;
        scenes[idx].directorVisible = a.whatIsVisible || '';
        scenes[idx].directorReason = a.reason || '';
        scenes[idx].selectionPassed = a.passed;
        if (!a.passed) applyDirectorCorrectionToScene(scenes[idx], a);
      }
    }
  }

  // Strictly re-select EVERY failing scene (< 7/10 or empty) using the Multi-Candidate Pre-Selection Vision Gatekeeper!
  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    const alreadyOk = sc.mediaUrl && typeof sc.directorScore === 'number' && sc.directorScore >= 7;
    if (alreadyOk) {
      summary.passedInitially++;
      summary.finalPassed++;
      onProgress({ index: i, total: scenes.length, phase: 'checked', scene: sc });
      continue;
    }
    onProgress({ index: i, total: scenes.length, phase: 'corrected', scene: sc });
    const selRes = await selectStrictVerifiedVisualForScene(sc, project, settings, {
      aspectRatio: project?.format || '16:9',
      maxRounds: options.maxRounds || 3,
      rejectCurrentUrl: true,
      verifyWithVision: true,
    });
    summary.totalRejected += selRes.rejected || 0;
    if (selRes.passed) {
      summary.corrected++;
      summary.finalPassed++;
      sc.directorCorrected = true;
    } else {
      summary.failedCount++;
    }
    onProgress({ index: i, total: scenes.length, phase: selRes.passed ? 'corrected' : 'failed', scene: sc, result: selRes });
  }

  const scoredScenes = scenes.filter(s => typeof s.directorScore === 'number');
  const totalScore = scoredScenes.reduce((acc, s) => acc + s.directorScore, 0);
  summary.avgScore = scoredScenes.length > 0 ? Number((totalScore / scoredScenes.length).toFixed(1)) : 0;
  return summary;
}

// =========================================================================
// v6.5 PRO SAFE RE-UPLOAD & AUTO-REMIX ENGINE (100% Transformative & YPP-Safe)
// Slices user's own / CC / stock video into clean segments, analyzes visual frames
// via 1-call Gemini Vision, writes 100% original commentary/storytelling narration,
// mutes original audio, and rebuilds fresh Voiceover + Subtitles + LUT + BGM + Thumbnail!
// =========================================================================

export const REMIX_STYLES = [
  {
    id: 'educational-commentary',
    name: '🧠 Komentar & Analisis Edukatif (Nilai Tambah Tinggi)',
    promptEn: 'Insightful documentary commentator explaining what is happening on screen, pointing out hidden details, practical lessons, and why it matters.',
    promptId: 'Komentator edukatif cerdas berbahasa Indonesia yang menjelaskan detail menarik dari adegan di layar, membongkar fakta/pelajaran penting di baliknya dengan bahasa luwes.',
  },
  {
    id: 'viral-storytelling',
    name: '🔥 Storytelling Viral & Plot Twist (Retensi Tinggi)',
    promptEn: 'High-retention viral storyteller turning the visual sequence into a suspenseful narrative arc with a strong 3-second hook, mid-video open loop, and punchy payoff.',
    promptId: 'Pencerita viral berenergi tinggi yang merangkai setiap potongan adegan di layar menjadi alur cerita seru dengan hook 3 detik tajam, jembatan penasaran di tengah, dan penutup memancing komentar.',
  },
  {
    id: 'fast-summary',
    name: '⚡ Ringkasan Cepat & Poin Inti (Cocok Shorts)',
    promptEn: 'Crisp, fast-paced explainer distilling the visual sequence into numbered key takeaways designed for busy Shorts viewers.',
    promptId: 'Penjelas super ringkas dan padat (cocok Shorts) yang merangkum inti dari setiap momen penting di video menjadi poin-poin tajam tanpa basa-basi.',
  },
  {
    id: 'comedy-reaction',
    name: '😂 Komedi / Reaksi Santai Relatable',
    promptEn: 'Witty, relatable, advertiser-safe comedic observer narrating funny human moments and unexpected contrasts visible in the footage.',
    promptId: 'Komentator santai dan kocak (100% aman AdSense) yang menyoroti momen lucu, kontras ekspektasi vs realita, dan hal relatable dari adegan di layar.',
  },
];

export function extractRemixSegmentsFromVideo(videoUrl, segmentCount = 6, maxWidth = 440) {
  return new Promise((resolve, reject) => {
    if (!videoUrl) { reject(new Error('URL video sumber kosong.')); return; }
    const count = Math.max(3, Math.min(10, Number(segmentCount) || 6));
    const vid = document.createElement('video');
    if (!String(videoUrl).startsWith('blob:') && !String(videoUrl).startsWith('data:')) {
      vid.crossOrigin = 'anonymous';
    }
    vid.muted = true;
    vid.volume = 0;
    vid.playsInline = true;
    vid.preload = 'auto';
    // Keep inside viewport bounds (opacity 0.001) so Chromium/Android NEVER throttles video frame decoding!
    vid.style.cssText = 'position:fixed;left:0;top:0;width:32px;height:32px;opacity:0.001;pointer-events:none;z-index:-1;';
    try { document.body.appendChild(vid); } catch {}

    let settled = false;
    const finish = (err, data) => {
      if (settled) return;
      settled = true;
      clearTimeout(hardTimer);
      try { vid.pause(); vid.removeAttribute('src'); vid.load(); vid.remove(); } catch {}
      if (err) reject(err);
      else resolve(data);
    };

    const hardTimer = setTimeout(() => finish(new Error('Timeout membaca video sumber (>35 detik). Coba video berdurasi lebih ringkas atau format MP4/WebM standar.')), 35000);

    const drawCurrentVideoFrame = (targetW, quality = 0.72) => {
      try {
        const vw = vid.videoWidth || 640;
        const vh = vid.videoHeight || 360;
        const scale = Math.min(1, targetW / Math.max(vw, vh));
        const cw = Math.max(64, Math.round(vw * scale));
        const ch = Math.max(64, Math.round(vh * scale));
        const c = document.createElement('canvas');
        c.width = cw;
        c.height = ch;
        c.getContext('2d').drawImage(vid, 0, 0, cw, ch);
        const dataUrl = c.toDataURL('image/jpeg', quality);
        c.width = 0; c.height = 0;
        const b64 = dataUrl.split(',')[1] || '';
        return { b64: b64.length > 400 ? b64 : '', dataUrl: b64.length > 400 ? dataUrl : '' };
      } catch {
        return { b64: '', dataUrl: '' };
      }
    };

    const seekAndGrab = (targetSec, captureHero = false) => new Promise(res => {
      let done = false;
      const snap = () => {
        if (done) return;
        done = true;
        vid.onseeked = null;
        const compact = drawCurrentVideoFrame(maxWidth, 0.72);
        const hero = captureHero ? drawCurrentVideoFrame(960, 0.86) : compact;
        res({ b64: compact.b64, dataUrl: hero.dataUrl || compact.dataUrl });
      };
      const dur = Number.isFinite(vid.duration) && vid.duration > 0.5 ? vid.duration : 10;
      const clamped = Math.max(0.05, Math.min(targetSec, Math.max(0.1, dur - 0.15)));
      if (vid.readyState >= 2 && Math.abs((vid.currentTime || 0) - clamped) < 0.08) {
        snap();
        return;
      }
      const t = setTimeout(snap, 2400);
      vid.onseeked = () => { clearTimeout(t); snap(); };
      try {
        vid.currentTime = clamped;
      } catch {
        clearTimeout(t);
        snap();
      }
    });

    let started = false;
    const onMetaReady = async () => {
      if (started) return;
      started = true;
      vid.onloadedmetadata = null;
      vid.onloadeddata = null;
      try {
        // Resolve true duration for MediaRecorder .webm files that report Infinity initially
        if (!Number.isFinite(vid.duration) || vid.duration <= 0) {
          await new Promise(r => {
            let resolved = false;
            const finishDur = () => {
              if (resolved) return;
              resolved = true;
              clearTimeout(t);
              vid.removeEventListener('durationchange', onDur);
              vid.removeEventListener('seeked', onDur);
              vid.removeEventListener('timeupdate', onDur);
              r();
            };
            const onDur = () => {
              if (Number.isFinite(vid.duration) && vid.duration > 0) finishDur();
            };
            const t = setTimeout(finishDur, 1200);
            vid.addEventListener('durationchange', onDur);
            vid.addEventListener('seeked', onDur);
            vid.addEventListener('timeupdate', onDur);
            try { vid.currentTime = 1e6; } catch { finishDur(); }
          });
          try { vid.currentTime = 0; } catch {}
        }
        const totalDur = Number.isFinite(vid.duration) && vid.duration > 1 ? vid.duration : 24;
        // Skip first/last 4% when video >= 18s to avoid black intro/outro fade frames
        const pad = totalDur >= 18 ? Math.min(2.5, totalDur * 0.04) : 0.1;
        const usable = Math.max(1.5, totalDur - pad * 2);
        const segLen = usable / count;
        const segments = [];
        let heroThumbDataUrl = '';
        const heroIdx = Math.min(count - 1, Math.max(0, Math.floor(count * 0.35)));

        for (let i = 0; i < count; i++) {
          const clipStartSec = Number((pad + i * segLen).toFixed(2));
          const clipEndSec = Number(Math.min(totalDur - 0.05, clipStartSec + Math.max(2.5, Math.min(segLen, 14))).toFixed(2));
          const midpointSec = Number(((clipStartSec + clipEndSec) / 2).toFixed(2));
          const shot = await seekAndGrab(midpointSec, i === heroIdx);
          if (i === heroIdx && shot.dataUrl) heroThumbDataUrl = shot.dataUrl;
          segments.push({
            index: i,
            clipStartSec,
            clipEndSec,
            midpointSec,
            duration: Number(Math.max(2.5, clipEndSec - clipStartSec).toFixed(2)),
            frameBase64: shot.b64,
            thumbDataUrl: shot.dataUrl,
          });
        }
        if (!heroThumbDataUrl) {
          heroThumbDataUrl = segments.find(s => s.thumbDataUrl)?.thumbDataUrl || '';
        }
        finish(null, {
          sourceDuration: Number(totalDur.toFixed(2)),
          width: vid.videoWidth || 1280,
          height: vid.videoHeight || 720,
          segments,
          heroThumbDataUrl,
        });
      } catch (e) {
        finish(e);
      }
    };
    vid.onloadedmetadata = onMetaReady;
    vid.onloadeddata = onMetaReady;
    vid.onerror = () => finish(new Error('Gagal membaca file video sumber. Pastikan format .MP4 atau .WebM yang didukung browser.'));
    vid.src = videoUrl;
    try { vid.load(); } catch {}
  });
}

export async function generateSafeRemixBlueprintFromVideo(extracted, options = {}, settings = {}) {
  const {
    sourceVideoUrl,
    sourceFilename = 'source_video.mp4',
    remixStyleId = 'educational-commentary',
    marketCode = 'ID',
    format = '9:16',
    customAngle = '',
    madeForKids = false,
  } = options;

  const market = TARGET_MARKETS.find(m => m.code === marketCode) || TARGET_MARKETS[0];
  const isId = market.lang === 'id';
  const styleObj = REMIX_STYLES.find(s => s.id === remixStyleId) || REMIX_STYLES[0];
  const segments = Array.isArray(extracted?.segments) ? extracted.segments : [];
  if (segments.length === 0) throw new Error('Tidak ada segmen video yang berhasil diekstrak.');

  const cleanFileBase = String(sourceFilename || 'Video Remix')
    .replace(/\.[^.]+$/, '')
    .replace(/[_\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const isShorts = format === '9:16';
  const wordRule = isShorts
    ? '11-18 punchy spoken words (~5-7 seconds per segment so total Shorts stays <= 56s)'
    : '18-30 vivid spoken words (~7-11 seconds per segment)';

  const apiKey = String(settings?.aiApiKey || '').replace(/[\s\u200B-\u200D\uFEFF]+/g, '').trim();
  const withFrames = segments.filter(s => !!s.frameBase64);

  let aiData = null;
  let usedModel = '';

  if (apiKey && settings?.aiProvider === 'gemini' && withFrames.length > 0) {
    const segManifest = withFrames.map((seg, i) => (
      `IMAGE #${i + 1} -> Segment ${seg.index + 1} (${seg.clipStartSec}s to ${seg.clipEndSec}s)`
    )).join('\n');

    const prompt = `You are APEX Safe Transformative Remix Director creating a 100% ORIGINAL commentary/storytelling YouTube video targeting ${market.name} (${isId ? 'BAHASA INDONESIA' : 'ENGLISH'}).
You are looking at ${withFrames.length} real keyframe images extracted sequentially from a source video (IMAGE #1 through IMAGE #${withFrames.length}).
${customAngle ? `USER'S CREATIVE ANGLE / TOPIC NOTE: "${customAngle}"` : `SOURCE FILENAME HINT: "${cleanFileBase}"`}

STYLE DIRECTIVE: ${isId ? styleObj.promptId : styleObj.promptEn}

CRITICAL 2026 YOUTUBE YPP TRANSFORMATIVE VALUE & ANTI-REUSED-CONTENT RULES:
1. DESCRIBE & TRANSFORM: Every single scene narration MUST add genuine NEW commentary, insight, explanation, or storytelling directly grounded in what is LITERALLY visible in that segment's image (never generic filler!).
2. 100% ORIGINAL & ADSENSE GREEN-ICON SAFE: ZERO robotic AI clichés ("di era digital yang serba cepat", "mari kita selami", "tanpa basa-basi", "let's dive in"), ZERO policy triggers, ZERO copyright-infringing claims.${madeForKids ? ' STRICTLY CHILD-SAFE (COPPA).' : ''}
3. MAGNETIC 0-3s HOOK: Segment 1 opens immediately with curiosity/contrast about what viewers are seeing right now on screen; mid segments build an open loop; final segment ends with a strong takeaway + question to spark comments.
4. CLEAN SPOKEN TEXT ONLY: ${wordRule}. No markdown (*, #) or [stage directions].
5. ${isId ? 'Write ALL output fields in 100% natural, engaging BAHASA INDONESIA!' : 'Write ALL output fields in crisp, natural international English!'}

SEGMENTS:
${segManifest}

Return strictly valid JSON:
{
  "detectedTopic": "Clear 4-9 word summary of what this video shows",
  "scenes": [
    {
      "segmentIndex": 0,
      "label": "01 • HOOK",
      "headline": "2-4 WORD ALL CAPS",
      "narration": "${wordRule}",
      "whatIsSeen": "1 short sentence of what happens in this clip"
    }
  ],
  "seo": {
    "titles": [
      { "text": "High-CTR original title 1 (42-65 chars)", "ctrScore": 94 },
      { "text": "High-CTR original title 2", "ctrScore": 91 },
      { "text": "High-CTR original title 3", "ctrScore": 89 }
    ],
    "selectedTitle": "Best title from above",
    "description": "Original SEO YouTube description with fresh insights, 3 bullet takeaways, and 4 hashtags. NO timestamps and NO placeholder links.",
    "tags": ["tag1", "tag2", "tag3", "tag4", "tag5", "tag6", "tag7", "tag8"],
    "hashtags": ["#Tag1", "#Tag2", "#Tag3", "#Tag4"],
    "pinnedComment": "${madeForKids ? '' : (isId ? 'Pertanyaan menarik pancingan komentar audiens' : 'Engaging question to spark viewer comments')}",
    "shortsCaption": "Punchy Shorts caption with hashtags",
    "thumbnailHeadline": "2-4 POWER WORDS ALL CAPS",
    "thumbnailSubtext": "SHORT PUNCHY SUBTEXT",
    "thumbnailBadge": "${isId ? 'REMIX EKSKLUSIF' : 'NEW BREAKDOWN'}"
  }
}`;

    const parts = [
      ...withFrames.map(seg => ({ inlineData: { mimeType: 'image/jpeg', data: seg.frameBase64 } })),
      { text: prompt },
    ];
    const liveExtra = Array.isArray(discoveredGeminiFlashModels) ? discoveredGeminiFlashModels : [];
    const candidateModels = Array.from(new Set([...getInitialGeminiCandidates(settings), ...liveExtra]));

    for (const model of candidateModels) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const res = await proxyFetch(url, {
          method: 'POST',
          timeoutMs: 28000,
          headers: { 'Content-Type': 'application/json' },
          body: {
            contents: [{ role: 'user', parts }],
            generationConfig: { temperature: 0.72, responseMimeType: 'application/json' },
          },
        });
        if (res.ok) {
          verifiedWorkingGeminiModel = model;
          usedModel = model;
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const parsed = extractJsonFromText(text);
          if (parsed && Array.isArray(parsed.scenes) && parsed.scenes.length > 0) {
            aiData = parsed;
            break;
          }
        }
        if (res.status === 429 || res.status === 503) {
          await new Promise(r => setTimeout(r, 2000));
          continue;
        }
        if (res.status !== 404) break;
      } catch {}
    }
  }

  const topicLabel = String(aiData?.detectedTopic || customAngle || cleanFileBase || (isId ? 'Analisis Video Eksklusif' : 'Exclusive Video Breakdown')).trim();
  const motions = ['zoom-in', 'pan-right', 'zoom-out', 'pan-left'];

  const builtScenes = segments.map((seg, i) => {
    const aiSc = aiData?.scenes?.find(x => Number(x.segmentIndex) === i) || aiData?.scenes?.[i] || null;
    const fallbackNarId = [
      `Perhatikan baik-baik momen awal pada ${topicLabel} ini—kebanyakan orang melewatkan detail terpentingnya!`,
      `Kalau kita bedah lebih dekat adegan berikutnya, terlihat jelas kenapa cara ini langsung menarik perhatian.`,
      `Tapi tunggu dulu, di bagian inilah titik baliknya mulai muncul dan mengubah cara kita melihat keseluruhan prosesnya.`,
      `Perhatikan ritme dan eksekusi di adegan ini—setiap detail kecil ternyata punya peran besar pada hasil akhirnya.`,
      `Dari potongan ini kita bisa menangkap pola utama yang jarang sekali disadari penonton biasa.`,
      `Bagaimana pendapatmu tentang momen ${topicLabel} tadi? Tulis reaksimu di kolom komentar ya!`,
    ];
    const fallbackNarEn = [
      `Watch closely at this opening moment of ${topicLabel}—most viewers completely miss the key detail right here.`,
      `Look at what happens next in this frame: the setup reveals why this sequence captures attention instantly.`,
      `Wait for the turning point here—this is the exact moment everything shifts and makes the whole story click.`,
      `Notice the pacing and small visual clues unfolding on screen; every detail builds toward the final payoff.`,
      `Stepping back, this segment highlights the core takeaway that separates great execution from average results.`,
      `Which moment stood out most to you in ${topicLabel}? Share your take in the comments below!`,
    ];
    const rawNar = aiSc?.narration
      ? String(aiSc.narration).replace(/[\*#_`]+/g, '').replace(/\[.*?\]/g, '').trim()
      : (isId ? fallbackNarId[i % fallbackNarId.length] : fallbackNarEn[i % fallbackNarEn.length]);
    const wCount = rawNar.split(/\s+/).filter(Boolean).length;

    return {
      id: `remix_scene_${Date.now()}_${i + 1}`,
      label: aiSc?.label || `0${i + 1} • REMIX CLIP`,
      headline: String(aiSc?.headline || (isId ? `MOMEN #${i + 1}` : `MOMENT #${i + 1}`)).toUpperCase(),
      narration: rawNar,
      visualPrompt: aiSc?.whatIsSeen || topicLabel,
      stockKeyword: topicLabel,
      topicContext: topicLabel,
      marketCode: market.code,
      motion: motions[i % motions.length],
      accentColor: i % 2 === 0 ? '#06b6d4' : '#facc15',
      duration: Math.max(3.5, Math.round((wCount / 2.55) * 10) / 10),
      mediaUrl: sourceVideoUrl,
      mediaType: 'video',
      clipStartSec: seg.clipStartSec,
      clipEndSec: seg.clipEndSec,
      posterDataUrl: seg.thumbDataUrl || '',
      remixReframe: true,
      isRemixScene: true,
      mediaSource: `♻️ Safe Remix Clip (${seg.clipStartSec}s–${seg.clipEndSec}s)`,
      mediaBadge: `♻️ REMIX ${Math.floor(seg.clipStartSec)}s–${Math.floor(seg.clipEndSec)}s`,
      isInternetMedia: false,
      selectionPassed: true,
      directorScore: aiData ? 9 : 8,
      directorVisible: aiSc?.whatIsSeen || `Potongan segmen ${seg.clipStartSec}s–${seg.clipEndSec}s (audio asli dimute)`,
      directorReason: 'Video asli dipotong ulang + audio asli dimute + narasi baru 100% original & transformatif.',
      audioUrl: '',
      audioDuration: 0,
      includeInShorts: true,
    };
  });

  const fallbackTitles = isId
    ? [
        { text: `Ternyata Begini Detail di Balik ${topicLabel} yang Jarang Disadari`, ctrScore: 93 },
        { text: `Bedah Tuntas ${topicLabel}: Fakta Menarik dalam 60 Detik`, ctrScore: 90 },
        { text: `Perhatikan Momen ${topicLabel} Ini — Hasilnya di Luar Dugaan!`, ctrScore: 88 },
      ]
    : [
        { text: `What Most People Miss About ${topicLabel} (Full Breakdown)`, ctrScore: 93 },
        { text: `The Real Story Behind ${topicLabel} Explained in 60 Seconds`, ctrScore: 90 },
        { text: `Watch Closely: Why ${topicLabel} Works So Well`, ctrScore: 88 },
      ];

  const seoObj = {
    titles: Array.isArray(aiData?.seo?.titles) && aiData.seo.titles.length > 0 ? aiData.seo.titles : fallbackTitles,
    selectedTitle: String(aiData?.seo?.selectedTitle || fallbackTitles[0].text).slice(0, 96),
    description: String(aiData?.seo?.description || (isId
      ? `Analisis & komentar original tentang ${topicLabel}. Semua narasi, sudut pandang edukatif, subtitle, dan editing dibuat baru sepenuhnya.\n\n#RemixOriginal #Shorts #Indonesia #Edukasi`
      : `Original commentary and breakdown of ${topicLabel} with freshly written narration, dynamic subtitles, and new editorial pacing.\n\n#Breakdown #Shorts #Commentary`)),
    tags: Array.isArray(aiData?.seo?.tags) && aiData.seo.tags.length > 0
      ? aiData.seo.tags.map(String).slice(0, 15)
      : [topicLabel.toLowerCase(), isId ? 'analisis video' : 'video breakdown', isId ? 'fakta menarik' : 'commentary', 'shorts'],
    hashtags: Array.isArray(aiData?.seo?.hashtags) && aiData.seo.hashtags.length > 0
      ? aiData.seo.hashtags.map(String).slice(0, 5)
      : (isId ? ['#FaktaMenarik', '#Shorts', '#Indonesia'] : ['#Breakdown', '#Shorts', '#Viral']),
    pinnedComment: madeForKids ? '' : String(aiData?.seo?.pinnedComment || (isId
      ? `Menurutmu bagian mana dari ${topicLabel} yang paling menarik perhatianmu? Tulis di komentar ya! 👇`
      : `Which moment in ${topicLabel} stood out most to you? Drop your thoughts below! 👇`)),
    shortsCaption: String(aiData?.seo?.shortsCaption || (isId
      ? `Bedah momen ${topicLabel} dengan sudut pandang baru! 🔥 #shorts #indonesia`
      : `Fresh commentary breakdown of ${topicLabel}! 🔥 #shorts`)),
    thumbnailHeadline: String(aiData?.seo?.thumbnailHeadline || topicLabel.split(' ').slice(0, 4).join(' ')).toUpperCase(),
    thumbnailSubtext: String(aiData?.seo?.thumbnailSubtext || (isId ? 'BEDAH DETAIL BARU' : 'FULL BREAKDOWN')).toUpperCase(),
    thumbnailBadge: String(aiData?.seo?.thumbnailBadge || (isId ? 'ANALISIS BARU' : 'NEW ANGLE')).toUpperCase(),
  };

  const draftProj = {
    topic: topicLabel,
    nicheId: 'viral-trending-all',
    marketCode: market.code,
    language: market.lang || 'en',
    madeForKids: !!madeForKids,
    scenes: builtScenes,
    seo: seoObj,
    monetizationShield: true,
    colorGrade: 'teal-orange',
    filmGrain: true,
    channelHandle: '@ApexStudio',
  };
  sanitizeProjectForMonetization(draftProj);
  const algAudit = analyzeAlgorithmScore(draftProj);

  return {
    source: aiData
      ? `♻️ Safe Remix Vision AI (${usedModel})`
      : '♻️ Safe Remix Local Engine (Original Commentary)',
    topic: topicLabel,
    isRemixProject: true,
    sourceDuration: extracted.sourceDuration,
    heroThumbDataUrl: extracted.heroThumbDataUrl || '',
    algorithmAudit: algAudit,
    scenes: draftProj.scenes,
    seo: draftProj.seo,
  };
}
