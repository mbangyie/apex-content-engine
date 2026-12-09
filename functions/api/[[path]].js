// APEX Content Engine v5.3 — All-in-One Cloudflare Pages Edge API
// Handles: /api/health, /api/trends, /api/tts/multilang, /api/proxy, /api/competitor, /api/youtube/cloud-upload

const ALLOWED_PROXY_HOSTS = new Set([
  "generativelanguage.googleapis.com",
  "storage.googleapis.com",
  "api.openai.com",
  "api.elevenlabs.io",
  "api.groq.com",
  "openrouter.ai",
  "api.pexels.com",
  "images.pexels.com",
  "videos.pexels.com",
  "player.vimeo.com",
  "pixabay.com",
  "cdn.pixabay.com",
  "commons.wikimedia.org",
  "upload.wikimedia.org",
  "thumb.wikimedia.org",
  "en.wikipedia.org",
  "images.unsplash.com",
  "images-api.nasa.gov",
  "images-assets.nasa.gov",
  "picsum.photos",
  "fastly.picsum.photos",
  "image.pollinations.ai",
  "suggestqueries.google.com",
  "api.mymemory.translated.net",
  "translate.googleapis.com",
  "www.youtube.com",
  "i.ytimg.com",
]);

async function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchSuggestions(query, gl = "US", hl = "en", source = "yt") {
  const ds = source === "yt" ? "&ds=yt" : "";
  const tries = [query];
  const shortQ = String(query || "").trim().split(/\s+/).slice(0, 2).join(" ");
  if (shortQ && shortQ.toLowerCase() !== String(query || "").trim().toLowerCase()) tries.push(shortQ);
  for (const qTry of tries) {
    const url = `https://suggestqueries.google.com/complete/search?client=firefox${ds}&hl=${encodeURIComponent(hl)}&gl=${encodeURIComponent(gl)}&q=${encodeURIComponent(qTry)}`;
    try {
      const res = await fetchWithTimeout(url, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" } }, 3500);
      if (!res.ok) continue;
      const data = await res.json();
      if (Array.isArray(data?.[1]) && data[1].length > 0) return data[1];
    } catch {}
  }
  return [];
}

function decodeXml(str = "") {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchBingNewsRss(query, gl = "US", hl = "en") {
  const region = gl && gl.length === 2 ? gl.toUpperCase() : "US";
  const lang = hl && hl.length >= 2 ? hl.slice(0, 2).toLowerCase() : "en";
  const mkt = `${lang}-${region}`;
  const url = `https://www.bing.com/news/search?q=${encodeURIComponent(query)}&format=rss&mkt=${encodeURIComponent(mkt)}`;
  try {
    const res = await fetchWithTimeout(url, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
    }, 4500);
    if (!res.ok) return [];
    const xml = await res.text();
    const items = [];
    const rx = /<item>([\s\S]*?)<\/item>/gi;
    let m;
    while ((m = rx.exec(xml)) !== null && items.length < 12) {
      const block = m[1];
      const titleM = block.match(/<title>([\s\S]*?)<\/title>/i);
      const descM = block.match(/<description>([\s\S]*?)<\/description>/i);
      const pubM = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
      const srcM = block.match(/<(?:News:Source|source)[^>]*>([\s\S]*?)<\/(?:News:Source|source)>/i);
      let title = titleM ? decodeXml(titleM[1]) : "";
      title = title.replace(/Published on:.*$/i, "").trim();
      const summary = descM ? decodeXml(descM[1]).slice(0, 220) : "";
      const source = srcM ? decodeXml(srcM[1]) : "US News";
      if (title.length >= 16) {
        items.push({ title, summary, source, pubDate: pubM ? decodeXml(pubM[1]) : "" });
      }
    }
    return items;
  } catch {
    return [];
  }
}

async function fetchGoogleNewsRss(query, gl = "US", hl = "en") {
  const region = gl && gl.length === 2 ? gl.toUpperCase() : "US";
  const lang = hl && hl.length >= 2 ? hl.slice(0, 2).toLowerCase() : "en";
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(`${query} when:7d`)}&hl=${lang}-${region}&gl=${region}&ceid=${region}:${lang}`;
  try {
    const res = await fetchWithTimeout(url, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
    }, 3500);
    if (!res.ok) return [];
    const xml = await res.text();
    const items = [];
    const rx = /<item>([\s\S]*?)<\/item>/gi;
    let m;
    while ((m = rx.exec(xml)) !== null && items.length < 10) {
      const block = m[1];
      const titleM = block.match(/<title>([\s\S]*?)<\/title>/i);
      const pubM = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
      const srcM = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
      const source = srcM ? decodeXml(srcM[1]) : "";
      let title = titleM ? decodeXml(titleM[1]) : "";
      if (source && title.endsWith(` - ${source}`)) {
        title = title.slice(0, -(source.length + 3)).trim();
      } else {
        title = title.replace(/\s+-\s+[^-]+$/, "").trim();
      }
      if (title.length >= 16) {
        items.push({ title, summary: "", source, pubDate: pubM ? decodeXml(pubM[1]) : "" });
      }
    }
    return items;
  } catch {
    return [];
  }
}

async function fetchGoogleDailyTrends(gl = "US") {
  const geo = gl && gl.length === 2 ? gl.toUpperCase() : "US";
  try {
    const res = await fetchWithTimeout(`https://trends.google.com/trending/rss?geo=${encodeURIComponent(geo)}`, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
    }, 3500);
    if (!res.ok) return [];
    const xml = await res.text();
    const out = [];
    const rx = /<item>([\s\S]*?)<\/item>/gi;
    let m;
    while ((m = rx.exec(xml)) !== null && out.length < 12) {
      const t = m[1].match(/<title>([\s\S]*?)<\/title>/i);
      const clean = t ? decodeXml(t[1]) : "";
      if (clean.length >= 3) out.push(clean);
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchBreakingNewsRss(query, gl = "US", hl = "en") {
  const [bing, gnews] = await Promise.all([
    fetchBingNewsRss(query, gl, hl),
    fetchGoogleNewsRss(query, gl, hl),
  ]);
  const seen = new Set();
  const merged = [];
  for (const item of [...bing, ...gnews]) {
    const k = item.title.toLowerCase().slice(0, 48);
    if (!seen.has(k)) {
      seen.add(k);
      merged.push(item);
    }
  }
  return merged.slice(0, 14);
}

function splitTtsChunks(text, maxLen = 175) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const sentences = clean.split(/(?<=[.!?,;:])\s+/);
  const chunks = [];
  let cur = "";
  for (const s of sentences) {
    if ((cur + " " + s).trim().length <= maxLen) {
      cur = (cur + " " + s).trim();
    } else {
      if (cur) chunks.push(cur);
      if (s.length <= maxLen) {
        cur = s;
      } else {
        let part = "";
        for (const w of s.split(" ")) {
          if ((part + " " + w).trim().length <= maxLen) {
            part = (part + " " + w).trim();
          } else {
            if (part) chunks.push(part);
            part = w;
          }
        }
        cur = part;
      }
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

function extractYouTubeId(input) {
  const str = String(input || "").trim();
  for (const p of [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ]) {
    const m = str.match(p);
    if (m) return m[1];
  }
  return null;
}

export async function onRequest(context) {
  const req = context.request;
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "");

  // 1. GET /api/health
  if (path === "/api/health" && req.method === "GET") {
    const colo = req.cf?.colo || "Edge";
    return Response.json({
      ok: true,
      mode: "cloud",
      engine: "APEX Content Engine v5.3 Cloud (Cloudflare Pages)",
      region: `Cloudflare-${colo}`,
      voices: [],
      features: {
        localDiskStorage: false,
        cloudBrowserStorage: true,
        liveTrends: true,
        competitorAnalyzer: true,
        multiLangTts: true,
        videoBrollProxy: true,
      },
      timestamp: new Date().toISOString(),
    });
  }

  // 2. GET /api/trends
  if (path === "/api/trends" && req.method === "GET") {
    const q = (url.searchParams.get("q") || "").trim();
    const gl = url.searchParams.get("gl") || "US";
    const hl = url.searchParams.get("hl") || "en";
    if (!q) return Response.json({ error: "Missing query 'q'" }, { status: 400 });

    const [ytBase, ytHow, ytWhy, webSug, breakingNews, dailyTrends] = await Promise.all([
      fetchSuggestions(q, gl, hl, "yt"),
      fetchSuggestions(`how to ${q}`, gl, hl, "yt"),
      fetchSuggestions(`why ${q}`, gl, hl, "yt"),
      fetchSuggestions(q, gl, hl, "web"),
      fetchBreakingNewsRss(q, gl, hl),
      fetchGoogleDailyTrends(gl),
    ]);
    const seen = new Set();
    const all = [];
    for (const item of [...ytBase, ...ytHow, ...ytWhy, ...webSug]) {
      const s = String(item || "").trim();
      const k = s.toLowerCase();
      if (k.length > 2 && !seen.has(k)) {
        seen.add(k);
        all.push(s);
      }
    }
    return Response.json({ query: q, market: gl, language: hl, youtube: ytBase, howTo: ytHow, curiosity: ytWhy, web: webSug, breakingNews, dailyTrends, all });
  }

  // 3. POST /api/tts/multilang
  if (path === "/api/tts/multilang" && req.method === "POST") {
    try {
      const body = await req.json();
      const text = String(body?.text || "").trim();
      const lang = String(body?.lang || "en").trim();
      if (!text) return Response.json({ error: "Text is required" }, { status: 400 });

      const chunks = splitTtsChunks(text, 175);
      const buffers = [];
      for (const chunk of chunks) {
        const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(chunk)}`;
        const res = await fetch(ttsUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
            Referer: "https://translate.google.com/",
          },
        });
        if (!res.ok) return Response.json({ error: `Cloud TTS returned ${res.status}` }, { status: 502 });
        buffers.push(new Uint8Array(await res.arrayBuffer()));
      }
      const totalLen = buffers.reduce((sum, b) => sum + b.length, 0);
      const merged = new Uint8Array(totalLen);
      let offset = 0;
      for (const b of buffers) {
        merged.set(b, offset);
        offset += b.length;
      }
      return new Response(merged, {
        status: 200,
        headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
      });
    } catch (err) {
      return Response.json({ error: err.message || "TTS failed" }, { status: 500 });
    }
  }

  // 4. POST /api/proxy
  if (path === "/api/proxy" && req.method === "POST") {
    try {
      const payload = await req.json();
      const targetUrl = String(payload?.url || "").trim();
      const method = String(payload?.method || "GET").toUpperCase();
      if (!targetUrl) return Response.json({ error: "Target URL required" }, { status: 400 });

      const parsed = new URL(targetUrl);
      if (parsed.protocol !== "https:" || !ALLOWED_PROXY_HOSTS.has(parsed.hostname.toLowerCase())) {
        return Response.json({ error: `Host not allowed: ${parsed.hostname}` }, { status: 403 });
      }
      const headers = new Headers();
      headers.set("User-Agent", "APEX-Content-Engine/5.3");
      if (payload.headers && typeof payload.headers === "object") {
        for (const [k, v] of Object.entries(payload.headers)) {
          if (k.toLowerCase() !== "host" && k.toLowerCase() !== "content-length") {
            headers.set(k, String(v));
          }
        }
      }
      let bodyInit;
      if (payload.body != null && (method === "POST" || method === "PUT")) {
        bodyInit = typeof payload.body === "string" ? payload.body : JSON.stringify(payload.body);
        if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json; charset=utf-8");
      }
      const upstream = await fetch(targetUrl, { method, headers, body: bodyInit });
      return new Response(await upstream.arrayBuffer(), {
        status: upstream.status,
        headers: {
          "Content-Type": upstream.headers.get("content-type") || "application/octet-stream",
          "Cache-Control": "no-store",
        },
      });
    } catch (err) {
      return Response.json({ error: err.message || "Proxy failed" }, { status: 502 });
    }
  }

  // 5. GET /api/competitor
  if (path === "/api/competitor" && req.method === "GET") {
    const target = (url.searchParams.get("url") || "").trim();
    if (!target) return Response.json({ error: "Missing 'url'" }, { status: 400 });
    const videoId = extractYouTubeId(target);
    const watchUrl = videoId ? `https://www.youtube.com/watch?v=${videoId}` : target;
    try {
      const res = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`, {
        headers: { "User-Agent": "APEX-Content-Engine/5.3" },
      });
      if (!res.ok) return Response.json({ error: `YouTube metadata (${res.status})` }, { status: res.status });
      const meta = await res.json();
      return Response.json({
        ok: true,
        videoId,
        watchUrl,
        title: meta.title || "",
        authorName: meta.author_name || "",
        authorUrl: meta.author_url || "",
        thumbnailUrl: videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : (meta.thumbnail_url || ""),
        isShort: target.includes("/shorts/") || meta.height > meta.width,
        width: meta.width,
        height: meta.height,
      });
    } catch (err) {
      return Response.json({ error: err.message || "Competitor lookup failed" }, { status: 500 });
    }
  }

  // 6. POST /api/youtube/cloud-upload
  if (path === "/api/youtube/cloud-upload" && req.method === "POST") {
    try {
      const payload = await req.json();
      const accessToken = String(payload?.accessToken || "").trim();
      if (!accessToken) return Response.json({ error: "Missing YouTube OAuth accessToken" }, { status: 401 });
      const action = payload.action || "init_upload";

      if (action === "channel_info") {
        const chRes = await fetch("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        return Response.json(await chRes.json(), { status: chRes.status });
      }

      if (action === "init_upload") {
        const snippet = {
          title: String(payload.title || "APEX Viral Video").slice(0, 100),
          description: String(payload.description || ""),
          tags: Array.isArray(payload.tags) ? payload.tags.slice(0, 30) : [],
          categoryId: String(payload.categoryId || "22"),
          defaultLanguage: String(payload.language || "en"),
          defaultAudioLanguage: String(payload.language || "en"),
        };
        const status = {
          privacyStatus: payload.publishAtIso ? "private" : (payload.privacyStatus || "private"),
          selfDeclaredMadeForKids: false,
        };
        if (payload.publishAtIso) status.publishAt = payload.publishAtIso;

        const reqOrigin = req.headers.get("origin") || url.origin;
        const initRes = await fetch(
          "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              Origin: reqOrigin,
              "Content-Type": "application/json; charset=UTF-8",
              "X-Upload-Content-Type": payload.mimeType || "video/webm",
              ...(payload.fileSize ? { "X-Upload-Content-Length": String(payload.fileSize) } : {}),
            },
            body: JSON.stringify({ snippet, status }),
          }
        );
        if (!initRes.ok) return Response.json({ error: await initRes.text() }, { status: initRes.status });
        return Response.json({ ok: true, uploadUrl: initRes.headers.get("location"), publishAtIso: payload.publishAtIso || null });
      }
      return Response.json({ error: "Unknown action" }, { status: 400 });
    } catch (err) {
      return Response.json({ error: err.message || "YouTube Cloud API error" }, { status: 500 });
    }
  }

  return Response.json({ error: "Local-only endpoint" }, { status: 404 });
}
