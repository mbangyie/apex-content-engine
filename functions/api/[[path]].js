// Cloudflare Pages Catch-All API Bridge for APEX Content Robot v6.4 PRO
// Handles: /api/health, /api/trends, /api/competitor, /api/tts/multilang, /api/proxy, /api/youtube/cloud-upload

const ALLOWED_PROXY_HOSTS = new Set([
  'generativelanguage.googleapis.com',
  'storage.googleapis.com',
  'api.openai.com',
  'api.elevenlabs.io',
  'api.groq.com',
  'openrouter.ai',
  'api.pexels.com',
  'images.pexels.com',
  'videos.pexels.com',
  'player.vimeo.com',
  'pixabay.com',
  'cdn.pixabay.com',
  'commons.wikimedia.org',
  'upload.wikimedia.org',
  'thumb.wikimedia.org',
  'en.wikipedia.org',
  'id.wikipedia.org',
  'images.unsplash.com',
  'images-api.nasa.gov',
  'images-assets.nasa.gov',
  'picsum.photos',
  'fastly.picsum.photos',
  'image.pollinations.ai',
  'suggestqueries.google.com',
  'api.mymemory.translated.net',
  'translate.googleapis.com',
  'www.youtube.com',
  'i.ytimg.com',
  'archive.org',
  'trends.google.com',
  'api.openverse.org',
  'stocksnap.io',
  'cdn.stocksnap.io',
  'live.staticflickr.com',
]);

function isAllowedProxyHost(hostname) {
  const h = String(hostname || '').toLowerCase();
  return ALLOWED_PROXY_HOSTS.has(h) || h.endsWith('.archive.org');
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Cache-Control': 'no-store',
    },
  });
}

function splitTextIntoChunks(text, maxLen = 175) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sentences = clean.split(/(?<=[.!?,;:])\s+/);
  const chunks = [];
  let current = '';
  for (const s of sentences) {
    if ((current + ' ' + s).trim().length <= maxLen) {
      current = (current + ' ' + s).trim();
    } else {
      if (current) chunks.push(current);
      if (s.length <= maxLen) {
        current = s;
      } else {
        const words = s.split(' ');
        let part = '';
        for (const w of words) {
          if ((part + ' ' + w).trim().length <= maxLen) {
            part = (part + ' ' + w).trim();
          } else {
            if (part) chunks.push(part);
            part = w;
          }
        }
        current = part;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function fetchTimed(targetUrl, options = {}, timeoutMs = 4200) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(targetUrl, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

async function fetchSuggestions(query, gl = 'US', hl = 'en', source = 'yt') {
  const ds = source === 'yt' ? '&ds=yt' : '';
  const region = gl && gl.length === 2 ? gl.toUpperCase() : 'US';
  const lang = hl && hl.length >= 2 ? hl.slice(0, 2).toLowerCase() : 'en';
  const mkt = region === 'ID' ? 'id-ID' : `${lang}-${region}`;
  const urls = [
    `https://suggestqueries.google.com/complete/search?client=firefox${ds}&hl=${encodeURIComponent(lang)}&gl=${encodeURIComponent(region)}&q=${encodeURIComponent(query)}`,
    `https://suggestqueries.google.com/complete/search?client=chrome${ds}&hl=${encodeURIComponent(lang)}&gl=${encodeURIComponent(region)}&q=${encodeURIComponent(query)}`,
    `https://api.bing.com/osjson.aspx?query=${encodeURIComponent(query)}&market=${encodeURIComponent(mkt)}`,
  ];
  for (const url of urls) {
    try {
      const res = await fetchTimed(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept': 'application/json, text/javascript, */*; q=0.01',
          'Accept-Language': `${mkt},${lang};q=0.9,en;q=0.7`,
        },
      }, 3600);
      if (!res.ok) continue;
      const rawText = await res.text();
      if (!rawText || rawText.trim()[0] !== '[') continue;
      const data = JSON.parse(rawText);
      if (Array.isArray(data?.[1]) && data[1].length > 0) {
        return data[1].map(x => String(x || '').trim()).filter(Boolean);
      }
    } catch {}
  }
  return [];
}

function decodeXml(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
}

async function fetchBreakingNewsRss(query, gl = 'US', hl = 'en') {
  const region = gl && gl.length === 2 ? gl.toUpperCase() : 'US';
  const lang = hl && hl.length >= 2 ? hl.slice(0, 2).toLowerCase() : 'en';
  const mkt = region === 'ID' ? 'id-ID' : `${lang}-${region}`;
  const urls = [
    `https://www.bing.com/news/search?q=${encodeURIComponent(query)}&format=rss&mkt=${encodeURIComponent(mkt)}`,
    `https://news.google.com/rss/search?q=${encodeURIComponent(`${query} when:7d`)}&hl=${lang}-${region}&gl=${region}&ceid=${region}:${lang}`,
  ];
  for (const rssUrl of urls) {
    try {
      const res = await fetchTimed(rssUrl, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } }, 4000);
      if (!res.ok) continue;
      const xml = await res.text();
      const items = [];
      const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
      let m;
      while ((m = itemRegex.exec(xml)) !== null && items.length < 12) {
        const block = m[1];
        const titleM = block.match(/<title>([\s\S]*?)<\/title>/i);
        const pubM = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
        const srcM = block.match(/<(?:news:)?source[^>]*>([\s\S]*?)<\/(?:news:)?source>/i);
        const descM = block.match(/<description>([\s\S]*?)<\/description>/i);
        const source = srcM ? decodeXml(srcM[1]) : '';
        let title = titleM ? decodeXml(titleM[1]) : '';
        if (source && title.endsWith(` - ${source}`)) {
          title = title.slice(0, -(source.length + 3)).trim();
        } else {
          title = title.replace(/\s+-\s+[^-]+$/, '').trim();
        }
        const summary = descM ? decodeXml(descM[1]).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 220) : '';
        if (title.length >= 14) {
          items.push({ title, source, summary, pubDate: pubM ? decodeXml(pubM[1]) : '' });
        }
      }
      if (items.length > 0) return items;
    } catch {}
  }
  return [];
}

async function fetchGoogleDailyBreakoutTrends(gl = 'US') {
  const geo = gl && gl.length === 2 ? gl.toUpperCase() : 'US';
  const rssUrls = [
    `https://trends.google.com/trending/rss?geo=${geo}`,
  ];
  for (const rssUrl of rssUrls) {
    try {
      const res = await fetchTimed(rssUrl, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } }, 3800);
      if (!res.ok) continue;
      const xml = await res.text();
      const items = [];
      const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
      let m;
      while ((m = itemRegex.exec(xml)) !== null && items.length < 15) {
        const block = m[1];
        const titleM = block.match(/<title>([\s\S]*?)<\/title>/i);
        const trafficM = block.match(/<ht:approx_traffic>([\s\S]*?)<\/ht:approx_traffic>/i);
        const newsM = block.match(/<ht:news_item_title>([\s\S]*?)<\/ht:news_item_title>/i);
        const pubM = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
        const title = titleM ? decodeXml(titleM[1]) : '';
        if (title.length >= 3) {
          items.push({
            title,
            traffic: trafficM ? decodeXml(trafficM[1]) : 'Rising',
            newsTitle: newsM ? decodeXml(newsM[1]) : '',
            pubDate: pubM ? decodeXml(pubM[1]) : '',
          });
        }
      }
      if (items.length > 0) return items;
    } catch {}
  }
  return [];
}

function extractBalancedJson(text, marker) {
  const idx = text.indexOf(marker);
  if (idx === -1) return null;
  const start = text.indexOf('{', idx + marker.length);
  if (start === -1) return null;
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < text.length && i < start + 350000; i++) {
    const ch = text[i];
    if (esc) { esc = false; continue; }
    if (ch === '\\' && inStr) { esc = true; continue; }
    if (ch === '"') { inStr = !inStr; continue; }
    if (!inStr) {
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          try { return JSON.parse(text.slice(start, i + 1)); } catch { return null; }
        }
      }
    }
  }
  return null;
}

async function scrapeYouTubeDeepDetails(videoId) {
  const details = { description: '', keywords: [], lengthSeconds: 0, viewCount: 0, category: '', transcript: '', transcriptLang: '' };
  if (!videoId) return details;
  try {
    const watchRes = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&hl=id`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
      },
    });
    if (!watchRes.ok) return details;
    const html = await watchRes.text();
    const pr = extractBalancedJson(html, 'ytInitialPlayerResponse =') || extractBalancedJson(html, 'var ytInitialPlayerResponse =');
    const vd = pr?.videoDetails;
    if (vd) {
      details.description = String(vd.shortDescription || '').trim().slice(0, 1800);
      details.keywords = Array.isArray(vd.keywords) ? vd.keywords.map(String).slice(0, 18) : [];
      details.lengthSeconds = Number(vd.lengthSeconds || 0);
      details.viewCount = Number(vd.viewCount || 0);
    }
    const micro = pr?.microformat?.playerMicroformatRenderer;
    if (micro?.category) details.category = String(micro.category);

    // Extract real YouTube subtitles / transcript if available
    const tracks = pr?.captions?.playerCaptionsTracklistRenderer?.captionTracks;
    if (Array.isArray(tracks) && tracks.length > 0) {
      const preferred = tracks.find(t => t.languageCode === 'id' && !t.kind)
        || tracks.find(t => t.languageCode === 'id')
        || tracks.find(t => String(t.languageCode || '').startsWith('en') && !t.kind)
        || tracks.find(t => String(t.languageCode || '').startsWith('en'))
        || tracks[0];
      if (preferred?.baseUrl) {
        try {
          const capRes = await fetch(preferred.baseUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
          if (capRes.ok) {
            const xml = await capRes.text();
            const chunks = [];
            const re = /<text[^>]*>([\s\S]*?)<\/text>/gi;
            let m;
            while ((m = re.exec(xml)) !== null) {
              const seg = decodeXml(m[1]).replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/\s+/g, ' ').trim();
              if (seg) chunks.push(seg);
            }
            details.transcript = chunks.join(' ').slice(0, 2400);
            details.transcriptLang = String(preferred.languageCode || '');
          }
        } catch {}
      }
    }
  } catch {}
  return details;
}

export async function onRequest(context) {
  const { request } = context;
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '');

  if (path === '/api/health') {
    return jsonResponse({
      ok: true,
      mode: 'cloud',
      region: 'Cloudflare Pages',
      engine: 'APEX Cloud Edge v6.4 PRO',
      voices: [],
    });
  }

  if (path === '/api/trends') {
    const q = (url.searchParams.get('q') || '').trim();
    const gl = url.searchParams.get('gl') || 'US';
    const hl = url.searchParams.get('hl') || 'en';
    if (!q) return jsonResponse({ error: "Missing 'q'" }, 400);

    const isIdLang = String(hl || '').toLowerCase().startsWith('id');
    const [ytBase, ytHow, ytWhy, ytVs, webSug, breakingNews, breakoutTrends] = await Promise.all([
      fetchSuggestions(q, gl, hl, 'yt'),
      fetchSuggestions(isIdLang ? `cara ${q}` : `how to ${q}`, gl, hl, 'yt'),
      fetchSuggestions(isIdLang ? `kenapa ${q}` : `why ${q}`, gl, hl, 'yt'),
      fetchSuggestions(`${q} vs`, gl, hl, 'yt'),
      fetchSuggestions(q, gl, hl, 'web'),
      fetchBreakingNewsRss(q, gl, hl),
      fetchGoogleDailyBreakoutTrends(gl),
    ]);

    const seen = new Set();
    const all = [];
    for (const item of [...ytBase, ...ytHow, ...ytWhy, ...ytVs, ...webSug]) {
      const s = String(item || '').trim();
      const k = s.toLowerCase();
      if (k.length > 2 && !seen.has(k)) {
        seen.add(k);
        all.push(s);
      }
    }
    return jsonResponse({ query: q, market: gl, language: hl, youtube: ytBase, howTo: ytHow, curiosity: ytWhy, vsCompare: ytVs, web: webSug, breakingNews, breakoutTrends, all });
  }

  if (path === '/api/competitor') {
    const target = (url.searchParams.get('url') || '').trim();
    if (!target) return jsonResponse({ error: "Missing 'url'" }, 400);
    const m = target.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/|^)([a-zA-Z0-9_-]{11})/);
    const videoId = m ? m[1] : null;
    const watchUrl = videoId ? `https://www.youtube.com/watch?v=${videoId}` : target;
    try {
      const [oembedRes, deep] = await Promise.all([
        fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`, {
          headers: { 'User-Agent': 'APEX-Content-Engine/6.1' },
        }),
        scrapeYouTubeDeepDetails(videoId),
      ]);
      if (!oembedRes.ok) return jsonResponse({ error: `YouTube metadata unavailable (${oembedRes.status})` }, oembedRes.status);
      const meta = await oembedRes.json();
      return jsonResponse({
        ok: true,
        videoId,
        watchUrl,
        title: meta.title || '',
        authorName: meta.author_name || '',
        authorUrl: meta.author_url || '',
        thumbnailUrl: videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : (meta.thumbnail_url || ''),
        isShort: target.includes('/shorts/') || meta.height > meta.width || (deep.lengthSeconds > 0 && deep.lengthSeconds <= 62),
        width: meta.width,
        height: meta.height,
        description: deep.description || '',
        keywords: deep.keywords || [],
        category: deep.category || '',
        lengthSeconds: deep.lengthSeconds || 0,
        viewCount: deep.viewCount || 0,
        transcript: deep.transcript || '',
        transcriptLang: deep.transcriptLang || '',
      });
    } catch (err) {
      return jsonResponse({ error: err.message }, 500);
    }
  }

  if (path === '/api/tts/multilang' && request.method === 'POST') {
    try {
      const body = await request.json();
      const text = String(body?.text || '').trim();
      const lang = String(body?.lang || 'en').trim();
      if (!text) return jsonResponse({ error: 'Text required' }, 400);

      const chunks = splitTextIntoChunks(text, 175);
      const buffers = [];
      for (const chunk of chunks) {
        const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(chunk)}`;
        const res = await fetch(ttsUrl, {
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', Referer: 'https://translate.google.com/' },
        });
        if (!res.ok) return jsonResponse({ error: `TTS upstream ${res.status}` }, 502);
        buffers.push(new Uint8Array(await res.arrayBuffer()));
      }
      const totalLen = buffers.reduce((s, b) => s + b.length, 0);
      const merged = new Uint8Array(totalLen);
      let off = 0;
      for (const b of buffers) { merged.set(b, off); off += b.length; }
      return new Response(merged, {
        status: 200,
        headers: { 'Content-Type': 'audio/mpeg', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' },
      });
    } catch (err) {
      return jsonResponse({ error: err.message }, 500);
    }
  }

  if (path === '/api/proxy' && request.method === 'POST') {
    try {
      const payload = await request.json();
      const targetUrl = String(payload?.url || '').trim();
      const method = String(payload?.method || 'GET').toUpperCase();
      const parsed = new URL(targetUrl);
      if (parsed.protocol !== 'https:' || !isAllowedProxyHost(parsed.hostname)) {
        return jsonResponse({ error: `Host not allowed: ${parsed.hostname}` }, 403);
      }
      const headers = new Headers();
      const isWikiHost = parsed.hostname.endsWith('wikimedia.org') || parsed.hostname.endsWith('wikipedia.org');
      headers.set('User-Agent', isWikiHost
        ? 'APEXContentEngine/6.4 (https://apex-content-engine.pages.dev)'
        : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36');
      if (payload.headers && typeof payload.headers === 'object') {
        for (const [k, v] of Object.entries(payload.headers)) {
          if (!['host', 'content-length'].includes(k.toLowerCase())) headers.set(k, String(v));
        }
      }
      let bodyInit = undefined;
      if (payload.body != null && (method === 'POST' || method === 'PUT')) {
        bodyInit = typeof payload.body === 'string' ? payload.body : JSON.stringify(payload.body);
        if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json; charset=utf-8');
      }
      const upstream = await fetch(targetUrl, { method, headers, body: bodyInit });
      const data = await upstream.arrayBuffer();
      return new Response(data, {
        status: upstream.status,
        headers: {
          'Content-Type': upstream.headers.get('content-type') || 'application/octet-stream',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-store',
        },
      });
    } catch (err) {
      return jsonResponse({ error: err.message }, 502);
    }
  }

  if (path === '/api/youtube/cloud-upload' && request.method === 'POST') {
    try {
      const payload = await request.json();
      const accessToken = String(payload?.accessToken || '').trim();
      if (!accessToken) return jsonResponse({ error: 'Missing accessToken' }, 401);

      const action = payload.action || 'init_upload';
      if (action === 'channel_info') {
        const chRes = await fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        return jsonResponse(await chRes.json(), chRes.status);
      }

      const snippet = {
        title: String(payload.title || 'APEX Viral Video').slice(0, 100),
        description: String(payload.description || ''),
        tags: Array.isArray(payload.tags) ? payload.tags.slice(0, 30) : [],
        categoryId: String(payload.categoryId || '22'),
        defaultLanguage: String(payload.language || 'en'),
        defaultAudioLanguage: String(payload.language || 'en'),
      };
      const status = {
        privacyStatus: payload.publishAtIso ? 'private' : (payload.privacyStatus || 'private'),
        selfDeclaredMadeForKids: !!payload.madeForKids,
        ...(payload.publishAtIso ? { publishAt: payload.publishAtIso } : {}),
      };
      const initRes = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Origin: request.headers.get('origin') || url.origin,
          'Content-Type': 'application/json; charset=UTF-8',
          'X-Upload-Content-Type': payload.mimeType || 'video/webm',
          ...(payload.fileSize ? { 'X-Upload-Content-Length': String(payload.fileSize) } : {}),
        },
        body: JSON.stringify({ snippet, status }),
      });
      if (!initRes.ok) {
        const rawErr = await initRes.text();
        return jsonResponse({ ok: false, error: rawErr, status: initRes.status }, initRes.status);
      }
      const uploadUrl = initRes.headers.get('location') || initRes.headers.get('Location') || '';
      if (!uploadUrl) {
        return jsonResponse({ ok: false, error: 'YouTube API tidak mengembalikan Resumable Upload URL.' }, 502);
      }
      return jsonResponse({ ok: true, uploadUrl, publishAtIso: payload.publishAtIso || null });
    } catch (err) {
      return jsonResponse({ error: err.message }, 500);
    }
  }

  return jsonResponse({ error: 'Endpoint not found' }, 404);
}
