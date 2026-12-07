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
    const model = settings.aiModel || 'gemini-2.5-flash';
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
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini API Error (${res.status}): ${errText.slice(0, 220)}`);
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return extractJsonFromText(text);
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
      narration: `Stop scrolling for ten seconds, because almost everyone is completely misunderstanding ${cleanTopic}. What looks ordinary on the surface is actually reshaping how the top one percent win right now.`,
      visualPrompt: `photorealistic 35mm cinema still representing ${cleanTopic}, natural golden hour lighting, shallow depth of field, documentary film`,
      stockKeyword: `${cleanTopic.split(' ').slice(0, 2).join(' ')} cinematic`,
      accentColor: niche.palette[1],
    },
    {
      label: '02 • CURIOSITY GAP',
      headline: 'WHY 95% MISS THIS',
      narration: `Here is the uncomfortable truth nobody talks about. Most people chase surface-level tactics around ${cleanTopic}, while ignoring the underlying system that quietly compounds results every single week.`,
      visualPrompt: `photorealistic candid shot of modern analytical workspace, natural window lighting, film grain, 8k editorial photography`,
      stockKeyword: `business strategy modern office`,
      accentColor: niche.palette[2],
    },
    {
      label: '03 • PATTERN INTERRUPT',
      headline: 'THE REAL MECHANISM',
      narration: `Look closely at how international top performers approach ${cleanTopic}. Instead of working harder, they engineer leverage: high-retention hooks, data-driven decisions, and asymmetric upside.`,
      visualPrompt: `real aerial drone cinematography of modern city skyline at dusk, warm golden lights, anamorphic lens flare, photorealistic`,
      stockKeyword: `city skyline night timelapse`,
      accentColor: niche.palette[1],
    },
    {
      label: '04 • PROOF & BREAKDOWN',
      headline: 'THE 3-STEP BLUEPRINT',
      narration: `First, isolate the single highest-leverage metric that drives audience attention. Second, eliminate every wasted second that causes viewers to drop off. Third, turn every core asset into multi-platform distribution.`,
      visualPrompt: `photorealistic close-up of filmmaker and strategist working at studio desk, warm tungsten key light, Netflix documentary style`,
      stockKeyword: `creator studio desk laptop`,
      accentColor: niche.palette[2],
    },
    {
      label: '05 • SURPRISING TWIST',
      headline: 'THE UNFAIR ADVANTAGE',
      narration: `And here is the twist that changes everything: once this flywheel starts spinning around ${cleanTopic}, the algorithm stops treating you like a beginner and starts pushing your work to high-value audiences worldwide.`,
      visualPrompt: `photorealistic cinematic wide shot of earth horizon and glowing global cities from orbit, ultra realistic documentary film`,
      stockKeyword: `earth night space lights`,
      accentColor: niche.palette[1],
    },
    {
      label: '06 • MONETIZATION & CTA',
      headline: 'YOUR NEXT MOVE',
      narration: `Save this breakdown before it disappears from your feed. Comment "BLUEPRINT" below if you want part two, and subscribe right now so you never miss the next high-leverage deep dive.`,
      visualPrompt: `photorealistic warm luxury minimal studio silhouette with natural sunlight rays through tall windows, 35mm film photography`,
      stockKeyword: `sunlight luxury architecture minimal`,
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
    `🚀 FREE RESOURCES & TOOLS MENTIONED:`,
    `► Recommended Tool #1 (Affiliate Link): https://yourlink.com/tool1`,
    `► Free Checklist & Template: https://yourlink.com/blueprint`,
    '',
    `⏱️ TIMESTAMPS / CHAPTERS:`,
    ...chapters,
    '',
    `💡 KEY TAKEAWAYS:`,
    `• Why 95% of beginners fail to trigger the recommendation engine`,
    `• The exact 3-step retention framework used by top Tier-1 channels`,
    `• How to scale one idea across Long-form + Shorts automatically`,
    '',
    `📩 Business & Sponsorships: business@yourchannel.com`,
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

  const systemPrompt = `You are APEX, an elite international YouTube & TikTok viral strategist, retention scriptwriter, and monetization architect targeting Tier-1 English-speaking markets (${market.name}, high RPM).
Engineer photorealistic, natural, human-feeling documentary scripts with high CTR, 3-second hook retention, and zero policy risk.`;

  const userPrompt = `Create a complete production blueprint for this topic:
- Topic: "${topic}"
- High-RPM Niche: "${niche.name}" (Est. RPM $${niche.rpmRange[0]}-$${niche.rpmRange[1]})
- Target Market: ${market.name} (Write ALL script narration, titles, subtitles, descriptions in natural, punchy conversational international English!)
- Format: ${format === '9:16' ? 'Vertical Short-Form (Shorts/TikTok/Reels, punchy 35-55s)' : 'Horizontal YouTube Long-form + auto-repurposable Shorts highlights'}
- Tone: ${tone || 'Cinematic natural documentary storytelling'}
- Number of Scenes: ${sceneCount || 6}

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
      "narration": "Natural spoken human voiceover (20-45 words, conversational English, smooth rhythm, no stage directions)",
      "visualPrompt": "Photorealistic 35mm cinema photography prompt, natural lighting, documentary realism, no text",
      "stockKeyword": "2-3 simple English keywords for stock B-roll video search",
      "motion": "zoom-in | zoom-out | pan-left | pan-right",
      "includeInShorts": true
    }
  ],
  "seo": {
    "titles": [
      { "text": "High CTR viral title 1 (45-65 chars)", "ctrScore": 94 },
      { "text": "High CTR viral title 2", "ctrScore": 91 },
      { "text": "High CTR viral title 3", "ctrScore": 89 }
    ],
    "selectedTitle": "Best title from above",
    "description": "Full SEO-optimized YouTube description with hook, affiliate CTA placeholders, chapters, and hashtags",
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
        source: `${settings.aiProvider.toUpperCase()} AI (${settings.aiModel || 'default'})`,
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
  const q = encodeURIComponent(scene.stockKeyword || scene.headline || 'cinematic');

  // 1. Pexels Real HD Stock VIDEO (.mp4) for ultra-natural live motion B-Roll!
  if (settings.pexelsApiKey?.trim() && settings.visualProvider !== 'procedural') {
    const orientation = isVertical ? 'portrait' : 'landscape';
    try {
      const vidSearchUrl = `https://api.pexels.com/videos/search?query=${q}&orientation=${orientation}&per_page=4`;
      const vRes = await proxyFetch(vidSearchUrl, {
        headers: { Authorization: settings.pexelsApiKey.trim() },
      });
      if (vRes.ok) {
        const vData = await vRes.json();
        const item = vData.videos?.[Math.floor(Math.random() * Math.min(3, vData.videos.length))];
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
    } catch (e) {
      console.warn('Pexels video B-roll fallback:', e);
    }

    // Fallback to Pexels High-Res Photo
    try {
      const photoUrl = `https://api.pexels.com/v1/search?query=${q}&orientation=${orientation}&per_page=5`;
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

  // 2. Pixabay Real HD Stock VIDEO (.mp4) if Pixabay key provided
  if (settings.pixabayApiKey?.trim() && settings.visualProvider !== 'procedural') {
    try {
      const pixUrl = `https://pixabay.com/api/videos/?key=${encodeURIComponent(settings.pixabayApiKey.trim())}&q=${q}&per_page=4`;
      const pxRes = await proxyFetch(pixUrl);
      if (pxRes.ok) {
        const pxData = await pxRes.json();
        const hit = pxData.hits?.[Math.floor(Math.random() * Math.min(3, pxData.hits.length))];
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
    } catch (e) {
      console.warn('Pixabay video fallback:', e);
    }
  }

  // 3. Photorealistic AI Cinema Still (Free, No API Key, CORS-safe via proxy!)
  if (settings.visualProvider !== 'procedural') {
    const prompt = encodeURIComponent(
      `${scene.visualPrompt || scene.stockKeyword}, photorealistic 35mm cinema still, natural realistic lighting, documentary film shot, ultra sharp, no text, no watermark`
    );
    const seed = Math.floor(Math.random() * 99999);
    const url = `https://image.pollinations.ai/prompt/${prompt}?width=${width}&height=${height}&seed=${seed}&nologo=true&model=flux`;
    try {
      const imgRes = await proxyFetch(url);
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
      console.warn('AI image generation fallback to procedural:', e);
    }
  }

  return { url: '', type: 'procedural', source: 'APEX Procedural Cinema' };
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
