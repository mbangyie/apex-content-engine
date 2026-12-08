// Unified AI Intelligence, Real Stock Video B-Roll Fetcher, Competitor Analyzer & Multi-Language Translator

import { HIGH_RPM_NICHES, TARGET_MARKETS } from './niches.js';
import { DUBBING_LANGUAGES } from './audio-engine.js';

export async function proxyFetch(url, options = {}) {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs || 22000;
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

export async function fetchOverseasTrends(keyword, marketCode = 'US') {
  const market = TARGET_MARKETS.find(m => m.code === marketCode) || TARGET_MARKETS[0];
  const gl = market.code === 'GLOBAL' ? 'US' : market.code;
  const hl = market.lang || 'en';
  const res = await fetch(`/api/trends?q=${encodeURIComponent(keyword)}&gl=${encodeURIComponent(gl)}&hl=${encodeURIComponent(hl)}`);
  if (!res.ok) throw new Error('Failed to fetch live trends');
  return await res.json();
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

async function callLLM(settings, systemPrompt, userPrompt) {
  const provider = settings.aiProvider || 'local';
  const apiKey = (settings.aiApiKey || '').trim();

  if (provider === 'local' || !apiKey) {
    return null;
  }

  if (provider === 'gemini') {
    const requested = (settings.aiModel || '').trim();
    const candidateModels = Array.from(new Set([
      requested && requested !== 'gemini-2.5-flash' ? requested : 'gemini-3.5-flash-lite',
      'gemini-3.5-flash-lite',
      'gemini-3.0-flash',
      'gemini-2.5-flash-lite',
    ]));

    let lastErr = '';
    for (const model of candidateModels) {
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
            temperature: 0.75,
            responseMimeType: 'application/json',
          },
        },
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const parsed = extractJsonFromText(text);
        if (parsed && typeof parsed === 'object') parsed.__usedModel = model;
        return parsed;
      }
      const errText = await res.text();
      lastErr = `Gemini API Error (${res.status}): ${errText.slice(0, 220)}`;
      if (res.status !== 404) break; // Only auto-retry next model on 404 model-unavailable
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

// High-Craft Smart Local Content Architect
function buildSmartLocalBlueprint({ topic, nicheId, marketCode, format, sceneCount }) {
  const niche = HIGH_RPM_NICHES.find(n => n.id === nicheId) || HIGH_RPM_NICHES[0];
  const market = TARGET_MARKETS.find(m => m.code === marketCode) || TARGET_MARKETS[0];
  const cleanTopic = (topic || niche.sampleTopics[0]).trim();
  const count = Math.max(4, Math.min(12, Number(sceneCount) || 6));

  const motions = ['zoom-in', 'pan-right', 'zoom-out', 'pan-left', 'zoom-in', 'pan-right'];
  const roles = [
    {
      label: '01 • VIRAL HOOK (0-3s)',
      headline: 'THE HIDDEN SHIFT',
      narration: `Stop scrolling right now, because almost everyone is completely misunderstanding ${cleanTopic}. What looks ordinary today is quietly separating the top one percent from everyone else.`,
      visualPrompt: `photorealistic 35mm documentary close-up of a focused young entrepreneur reacting with surprise looking at laptop screen in a sunlit modern New York loft, real human emotion, natural cinema lighting`,
      stockKeyword: `person surprised looking laptop`,
      fallbackKeyword: `entrepreneur working office`,
      accentColor: niche.palette[1],
    },
    {
      label: '02 • CURIOSITY GAP',
      headline: 'WHY 95% MISS THIS',
      narration: `Most people chase surface-level tricks around ${cleanTopic}, while completely ignoring the real system that compounds results every single week.`,
      visualPrompt: `photorealistic candid documentary shot of diverse professionals walking rapidly through a busy downtown Manhattan street during golden hour, cinematic shallow depth of field, real people in motion`,
      stockKeyword: `people walking busy city street`,
      fallbackKeyword: `business people walking`,
      accentColor: niche.palette[2],
    },
    {
      label: '03 • PATTERN INTERRUPT',
      headline: 'THE REAL MECHANISM',
      narration: `Watch how top performers approach ${cleanTopic}. Instead of working harder, they build leverage using smart automation, sharp hooks, and asymmetric upside.`,
      visualPrompt: `photorealistic Netflix documentary shot of two strategists analyzing live financial charts together at a warm studio glass table, real human interaction, natural window light`,
      stockKeyword: `business team discussing laptop`,
      fallbackKeyword: `people meeting modern office`,
      accentColor: niche.palette[1],
    },
    {
      label: '04 • PROOF & BREAKDOWN',
      headline: 'THE 3-STEP BLUEPRINT',
      narration: `Step one: lock onto the highest-value metric. Step two: cut every boring second. Step three: multiply one winning idea across every global feed.`,
      visualPrompt: `photorealistic over-the-shoulder cinema shot of a creator editing video and writing strategy on dual monitors in a cozy warm studio, real hands typing, realistic film grain`,
      stockKeyword: `person typing laptop studio desk`,
      fallbackKeyword: `creator working computer`,
      accentColor: niche.palette[2],
    },
    {
      label: '05 • SURPRISING TWIST',
      headline: 'THE UNFAIR ADVANTAGE',
      narration: `Once this flywheel locks in around ${cleanTopic}, the algorithm stops hiding your work and starts pushing it to high-value audiences worldwide.`,
      visualPrompt: `photorealistic cinematic medium shot of a confident founder standing by a skyscraper window overlooking London skyline at sunset, warm golden rim light, documentary realism`,
      stockKeyword: `confident person looking city window`,
      fallbackKeyword: `successful entrepreneur skyline`,
      accentColor: niche.palette[1],
    },
    {
      label: '06 • MONETIZATION & CTA',
      headline: 'YOUR NEXT MOVE',
      narration: `Save this breakdown before it vanishes from your feed. Comment "BLUEPRINT" below for part two, and subscribe now so you never miss the next deep dive.`,
      visualPrompt: `photorealistic warm close-up of a smiling creator speaking passionately into a broadcast podcast microphone in a cinematic studio, authentic human connection, 35mm lens`,
      stockKeyword: `person talking podcast microphone studio`,
      fallbackKeyword: `person smiling coffee shop laptop`,
      accentColor: niche.palette[2],
    },
  ];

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
      accentColor: base.accentColor,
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

  return {
    source: 'APEX Smart Local Algorithm Engine',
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
  const { topic, nicheId, marketCode, format, sceneCount, tone } = params;
  const niche = HIGH_RPM_NICHES.find(n => n.id === nicheId) || HIGH_RPM_NICHES[0];
  const market = TARGET_MARKETS.find(m => m.code === marketCode) || TARGET_MARKETS[0];
  const count = Math.max(4, Math.min(18, Number(sceneCount) || 6));
  const isMidRollDeep = count >= 12;
  const wordRule = isMidRollDeep
    ? 'Rich documentary narration (55-85 words per scene so the full video builds strong 5-8+ minute Watch Time for YouTube Mid-Roll AdSense, conversational English, no stage directions)'
    : 'Tight, natural spoken human voiceover (16-28 words = ideal 5-9 second high-retention viral beat, conversational English, no stage directions)';

  const systemPrompt = `You are APEX, an elite international YouTube & TikTok viral strategist, retention scriptwriter, and monetization architect targeting Tier-1 English-speaking markets (${market.name}, high RPM).
Engineer photorealistic, natural, human-feeling documentary scripts with high CTR, 3-second hook retention, and zero policy risk. NEVER include fake placeholder URLs like [Insert Link] or duplicate timestamps in descriptions.`;

  const userPrompt = `Create a complete production blueprint for this topic:
- Topic: "${topic}"
- High-RPM Niche: "${niche.name}" (Est. RPM $${niche.rpmRange[0]}-$${niche.rpmRange[1]})
- Target Market: ${market.name} (Write ALL script narration, titles, subtitles, descriptions in natural, punchy conversational international English!)
- Format: ${format === '9:16' ? 'Vertical Short-Form (Shorts/TikTok/Reels, punchy 35-55s)' : (isMidRollDeep ? 'Deep AdSense Mid-Roll Documentary (16:9 Long-Form + Shorts highlights)' : 'Horizontal YouTube Long-form + auto-repurposable Shorts highlights')}
- Tone: ${tone || 'Cinematic natural documentary storytelling'}
- Exact Number of Scenes: ${count}

Return strictly valid JSON with this exact shape:
{
  "strategy": {
    "targetAudience": "string",
    "hookPsychology": "string",
    "pacingRule": "string",
    "monetizationAngle": "string"
  },
  "scenes": [
    {
      "label": "01 • VIRAL HOOK",
      "headline": "SHORT 2-4 WORD ON-SCREEN TEXT",
      "narration": "${wordRule}",
      "visualPrompt": "Photorealistic 35mm Netflix documentary shot featuring REAL PEOPLE in authentic action/emotion (e.g. entrepreneur, crowd, creator, reaction, real life environment — AVOID empty abstract backgrounds), natural lighting, no text",
      "stockKeyword": "2-3 concrete English keywords showing real people or real-life action for HD stock video search (e.g. 'person working laptop', 'people walking city', 'founder talking office')",
      "motion": "zoom-in | zoom-out | pan-left | pan-right",
      "includeInShorts": true
    }
  ],
  "seo": {
    "titles": [
      { "text": "High CTR viral title 1 (45-68 chars)", "ctrScore": 94 },
      { "text": "High CTR viral title 2", "ctrScore": 91 },
      { "text": "High CTR viral title 3", "ctrScore": 89 }
    ],
    "selectedTitle": "Best title from above",
    "description": "Clean SEO-optimized YouTube description with hook, 3 bullet key takeaways, educational disclaimer, and 4 hashtags. DO NOT include [Insert Link] placeholders and DO NOT include Timestamps (chapters are added automatically).",
    "tags": ["tag1", "tag2", "tag3", "tag4", "tag5", "tag6", "tag7", "tag8"],
    "hashtags": ["#Tag1", "#Tag2", "#Tag3", "#Tag4"],
    "pinnedComment": "Engaging question to boost comment velocity",
    "shortsCaption": "Viral short-form caption with hashtags",
    "thumbnailHeadline": "2-4 POWER WORDS ALL CAPS",
    "thumbnailSubtext": "SHORT SHOCKING SUBTEXT",
    "thumbnailBadge": "NEW / EXPOSED / TOP 1%"
  }
}`;

  try {
    const aiResult = await callLLM(settings, systemPrompt, userPrompt);
    if (aiResult && Array.isArray(aiResult.scenes) && aiResult.scenes.length > 0) {
      const palette = niche.palette;
      const normalizedScenes = aiResult.scenes.map((s, idx) => {
        const nar = (s.narration || '').trim();
        const words = nar.split(/\s+/).filter(Boolean).length;
        return {
          id: `scene_${Date.now()}_${idx + 1}`,
          label: s.label || `0${idx + 1} • SCENE`,
          headline: (s.headline || 'KEY INSIGHT').toUpperCase(),
          narration: nar,
          visualPrompt: s.visualPrompt || topic,
          stockKeyword: s.stockKeyword || topic.split(' ').slice(0, 3).join(' '),
          motion: ['zoom-in', 'zoom-out', 'pan-left', 'pan-right'].includes(s.motion) ? s.motion : 'zoom-in',
          accentColor: palette[(idx % 2) + 1] || '#06b6d4',
          duration: Math.max(3.5, Math.round((words / 2.6) * 10) / 10),
          mediaUrl: '',
          mediaType: 'procedural',
          audioUrl: '',
          audioDuration: 0,
          includeInShorts: typeof s.includeInShorts === 'boolean' ? s.includeInShorts : idx < 4,
        };
      });

      return {
        source: `${settings.aiProvider.toUpperCase()} AI (${aiResult.__usedModel || settings.aiModel || 'gemini-3.5-flash-lite'})`,
        strategy: aiResult.strategy || {},
        scenes: normalizedScenes,
        seo: aiResult.seo || {},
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

// Fetch Natural Real Video B-Roll OR Photorealistic Cinema Image!
// Priority: Pexels HD Stock Video (.mp4) -> Pixabay HD Stock Video (.mp4) -> Pexels Photo -> Photorealistic AI Cinema Photo -> Procedural
export async function fetchSceneVisual(scene, settings, aspectRatio = '16:9') {
  const isVertical = aspectRatio === '9:16';
  const width = isVertical ? 768 : 1280;
  const height = isVertical ? 1344 : 720;
  const HUMAN_FALLBACKS = ['entrepreneur working laptop', 'people walking city street', 'business team meeting', 'person talking studio', 'person thinking window', 'creator editing computer'];
  const fallbackKw = scene.fallbackKeyword || HUMAN_FALLBACKS[Math.floor(Math.random() * HUMAN_FALLBACKS.length)];
  const searchTerms = [scene.stockKeyword || scene.headline || 'people working', fallbackKw];

  // 1. Pexels Real HD Stock VIDEO (.mp4) with Human-Action Smart Retry!
  if (settings.pexelsApiKey?.trim() && settings.visualProvider !== 'procedural') {
    const orientation = isVertical ? 'portrait' : 'landscape';
    for (const term of searchTerms) {
      try {
        const vidSearchUrl = `https://api.pexels.com/videos/search?query=${encodeURIComponent(term)}&orientation=${orientation}&per_page=5`;
        const vRes = await proxyFetch(vidSearchUrl, {
          headers: { Authorization: settings.pexelsApiKey.trim() },
        });
        if (vRes.ok) {
          const vData = await vRes.json();
          if (vData.videos && vData.videos.length > 0) {
            const item = vData.videos[Math.floor(Math.random() * Math.min(4, vData.videos.length))];
            const mp4File = item?.video_files?.find(f => f.file_type === 'video/mp4' && f.width >= 720 && f.width <= 1920)
              || item?.video_files?.[0];
            if (mp4File?.link) {
              const binRes = await proxyFetch(mp4File.link);
              if (binRes.ok) {
                const blob = await binRes.blob();
                if (blob.size > 15000) {
                  return { url: URL.createObjectURL(blob), type: 'video', source: 'Pexels HD B-Roll Video' };
                }
              }
            }
          }
        }
      } catch (e) {
        console.warn('Pexels video B-roll retry:', e);
      }
    }

    // Fallback to Pexels High-Res Photo of real people/scenes
    try {
      const photoUrl = `https://api.pexels.com/v1/search?query=${encodeURIComponent(searchTerms[0])}&orientation=${orientation}&per_page=5`;
      const pRes = await proxyFetch(photoUrl, {
        headers: { Authorization: settings.pexelsApiKey.trim() },
      });
      if (pRes.ok) {
        const data = await pRes.json();
        const photo = data.photos?.[Math.floor(Math.random() * Math.min(3, data.photos.length))];
        const imgUrl = photo?.src?.large2x || photo?.src?.large;
        if (imgUrl) {
          const imgRes = await proxyFetch(imgUrl);
          if (imgRes.ok) {
            const blob = await imgRes.blob();
            return { url: URL.createObjectURL(blob), type: 'image', source: 'Pexels Cinema Photo' };
          }
        }
      }
    } catch {}
  }

  // 2. Pixabay Real HD Stock VIDEO (.mp4) with Human-Action Smart Retry!
  if (settings.pixabayApiKey?.trim() && settings.visualProvider !== 'procedural') {
    for (const term of searchTerms) {
      try {
        const pixUrl = `https://pixabay.com/api/videos/?key=${encodeURIComponent(settings.pixabayApiKey.trim())}&q=${encodeURIComponent(term)}&per_page=5`;
        const pxRes = await proxyFetch(pixUrl);
        if (pxRes.ok) {
          const pxData = await pxRes.json();
          if (pxData.hits && pxData.hits.length > 0) {
            const hit = pxData.hits[Math.floor(Math.random() * Math.min(4, pxData.hits.length))];
            const vidLink = hit?.videos?.medium?.url || hit?.videos?.small?.url;
            if (vidLink) {
              const binRes = await proxyFetch(vidLink);
              if (binRes.ok) {
                const blob = await binRes.blob();
                if (blob.size > 15000) {
                  return { url: URL.createObjectURL(blob), type: 'video', source: 'Pixabay HD B-Roll Video' };
                }
              }
            }
          }
        }
      } catch (e) {
        console.warn('Pixabay video retry:', e);
      }
    }
  }

  // 3. ZERO-API-KEY Free Stock VIDEO B-Roll via Wikimedia Commons (480p/720p .webm, safe filtered!)
  if (settings.visualProvider !== 'procedural') {
    const WIKI_UNSAFE = /(police|shooting|kill|murder|victim|memorial|war|crash|accident|funeral|protest|riot|arrest|blood)/i;
    const WIKI_VIDEO_QUERIES = [
      scene.stockKeyword || 'city people',
      'timelapse city street',
      'people walking city',
      'technology computer working',
      'ocean sunset nature drone',
    ];
    for (const qTerm of WIKI_VIDEO_QUERIES.slice(0, 2)) {
      try {
        const cleanQ = qTerm.replace(/[^a-zA-Z0-9\s]/g, ' ').trim().split(/\s+/).slice(0, 3).join(' ');
        const wikiApi = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent('filetype:video ' + cleanQ)}&gsrnamespace=6&gsrlimit=8&prop=videoinfo&viprop=url|size|mime|derivatives&format=json`;
        const wRes = await proxyFetch(wikiApi, { timeoutMs: 10000 });
        if (wRes.ok) {
          const wData = await wRes.json();
          const pages = Object.values(wData?.query?.pages || {});
          const safeCandidates = [];
          for (const page of pages) {
            const title = String(page?.title || '');
            if (WIKI_UNSAFE.test(title)) continue;
            const vi = page?.videoinfo?.[0];
            if (!vi) continue;
            const derivs = Array.isArray(vi.derivatives) ? vi.derivatives : [];
            const goodDeriv = derivs.find(d => /720p.*webm/i.test(d.src))
              || derivs.find(d => /480p.*webm/i.test(d.src))
              || derivs.find(d => /360p.*webm/i.test(d.src));
            if (goodDeriv?.src && goodDeriv.src.startsWith('https://upload.wikimedia.org/')) {
              safeCandidates.push(goodDeriv.src);
            } else if (vi.url && vi.size > 200000 && vi.size < 10000000 && /webm|mp4/i.test(vi.mime || '')) {
              safeCandidates.push(vi.url);
            }
          }
          if (safeCandidates.length > 0) {
            const pickUrl = safeCandidates[Math.floor(Math.random() * Math.min(3, safeCandidates.length))];
            const binRes = await proxyFetch(pickUrl, { timeoutMs: 18000 });
            if (binRes.ok) {
              const blob = await binRes.blob();
              if (blob.size > 30000 && blob.size < 25000000) {
                return { url: URL.createObjectURL(blob), type: 'video', source: 'Free Zero-Key HD B-Roll Video' };
              }
            }
          }
        }
      } catch (e) {
        console.warn('Wikimedia zero-key video fallback:', e);
      }
    }
  }

  // 4. Photorealistic AI Cinema Still (Free, No API Key, CORS-safe via proxy!)
  if (settings.visualProvider !== 'procedural') {
    const prompt = encodeURIComponent(
      `${scene.visualPrompt || scene.stockKeyword}, photorealistic 35mm cinema still, natural realistic lighting, documentary film shot, ultra sharp, no text, no watermark`
    );
    const seed = Math.floor(Math.random() * 99999);
    const url = `https://image.pollinations.ai/prompt/${prompt}?width=${width}&height=${height}&seed=${seed}&nologo=true&model=flux`;
    try {
      const imgRes = await proxyFetch(url, { timeoutMs: 16000 });
      if (imgRes.ok) {
        const ct = imgRes.headers.get('content-type') || '';
        if (ct.includes('image')) {
          const blob = await imgRes.blob();
          if (blob.size > 4000) {
            return { url: URL.createObjectURL(blob), type: 'image', source: 'AI Photorealistic Cinema' };
          }
        }
      }
    } catch (e) {
      console.warn('AI image generation fallback to Wikimedia photo:', e);
    }

  // 5. Guaranteed Real-World Photo Fallback (Wikimedia Commons 1280px — NEVER falls back to blank blue slide!)
    const GUARANTEED_REAL_QUERIES = [
      scene.fallbackKeyword || 'business office laptop',
      'people working office',
      'city street skyline',
      'person computer desk',
    ];
    for (const qPhoto of GUARANTEED_REAL_QUERIES) {
      try {
        const cleanQ = qPhoto.split(/\s+/).slice(0, 3).join(' ');
        const photoApi = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent('filetype:bitmap ' + cleanQ)}&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url|mime&iiurlwidth=1280&format=json`;
        const pRes = await proxyFetch(photoApi, { timeoutMs: 10000 });
        if (pRes.ok) {
          const pData = await pRes.json();
          const pages = Object.values(pData?.query?.pages || {});
          const urls = pages
            .filter(p => !/(logo|icon|svg|map|diagram|chart|flag)/i.test(p?.title || ''))
            .map(p => p?.imageinfo?.[0]?.thumburl)
            .filter(Boolean);
          if (urls.length > 0) {
            const pick = urls[Math.floor(Math.random() * Math.min(3, urls.length))];
            const imgRes = await proxyFetch(pick, { timeoutMs: 12000 });
            if (imgRes.ok) {
              const blob = await imgRes.blob();
              if (blob.size > 4000) {
                return { url: URL.createObjectURL(blob), type: 'image', source: 'Real Documentary Photo' };
              }
            }
          }
        }
      } catch {}
    }
  }

  return { url: '', type: 'procedural', source: 'Fallback' };
}

// --- COMPETITOR VIRAL ANALYZER & BLUEPRINT CLONER ---
export async function analyzeCompetitorVideo(videoUrl, settings) {
  const res = await fetch(`/api/competitor?url=${encodeURIComponent(videoUrl)}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Cannot analyze URL (${res.status})`);
  }
  const meta = await res.json();
  const title = meta.title || 'Viral Video';

  // Analyze title psychology locally + optionally enhance via LLM
  const hasNumber = /\d+/.test(title);
  const hasQuestion = /\?|why|how|what/i.test(title);
  const hasNegativityOrSecret = /(secret|never|stop|mistake|truth|hidden|nobody|dark|wrong|fail)/i.test(title);
  const detectedFormula = [
    hasNumber ? 'Listicle / Specific Number Anchor' : null,
    hasQuestion ? 'Curiosity Gap Question' : null,
    hasNegativityOrSecret ? 'Contrarian / Secret Reveal Trigger' : null,
  ].filter(Boolean).join(' + ') || 'Authority Storytelling Hook';

  const analysis = {
    meta,
    detectedFormula,
    recommendedAngle: `Create a sharper, 2026-updated, higher-retention counter-breakdown inspired by "${title}" with tighter 5-second visual pattern interrupts and an actionable 3-step blueprint.`,
    counterTopic: `${title.replace(/\[.*?\]|\(.*?\)/g, '').trim()} — The Hidden 2026 Strategy Explained`,
    estimatedFormat: meta.isShort ? '9:16' : '16:9',
  };

  // Optional deep AI reverse-engineering if user has API key
  try {
    const aiAudit = await callLLM(
      settings,
      'You are a YouTube algorithm reverse-engineer. Analyze why a competitor video works and propose a 100% original superior angle.',
      `Competitor Title: "${title}"\nChannel: "${meta.authorName}"\nFormat: ${meta.isShort ? 'Shorts 9:16' : 'Long-form 16:9'}\nReturn JSON: { "detectedFormula": "string", "whyItWorks": "string", "weaknessToBeat": "string", "counterTopic": "Superior original English topic title to beat it" }`
    );
    if (aiAudit?.counterTopic) {
      analysis.detectedFormula = aiAudit.detectedFormula || analysis.detectedFormula;
      analysis.recommendedAngle = `${aiAudit.whyItWorks || ''} → Beat it by: ${aiAudit.weaknessToBeat || ''}`;
      analysis.counterTopic = aiAudit.counterTopic;
    }
  } catch {}

  return analysis;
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
