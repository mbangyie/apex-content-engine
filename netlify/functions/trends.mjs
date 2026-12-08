async function fetchSuggestions(query, gl = "US", hl = "en", source = "yt") {
  const ds = source === "yt" ? "&ds=yt" : "";
  const url = `https://suggestqueries.google.com/complete/search?client=firefox${ds}&hl=${encodeURIComponent(hl)}&gl=${encodeURIComponent(gl)}&q=${encodeURIComponent(query)}`;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.[1]) ? data[1] : [];
  } catch {
    return [];
  }
}

function decodeXmlEntities(str = "") {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
}

async function fetchBreakingNewsRss(query, gl = "US", hl = "en") {
  const region = gl && gl.length === 2 ? gl.toUpperCase() : "US";
  const lang = hl && hl.length >= 2 ? hl.slice(0, 2).toLowerCase() : "en";
  const urls = [
    `https://news.google.com/rss/search?q=${encodeURIComponent(`${query} when:14d`)}&hl=${lang}-${region}&gl=${region}&ceid=${region}:${lang}`,
    `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=${lang}-${region}&gl=${region}&ceid=${region}:${lang}`,
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
      });
      if (!res.ok) continue;
      const xml = await res.text();
      const items = [];
      const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
      let m;
      while ((m = itemRegex.exec(xml)) !== null && items.length < 12) {
        const block = m[1];
        const titleM = block.match(/<title>([\s\S]*?)<\/title>/i);
        const pubM = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
        const srcM = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
        const source = srcM ? decodeXmlEntities(srcM[1]) : "";
        let title = titleM ? decodeXmlEntities(titleM[1]) : "";
        if (source && title.endsWith(` - ${source}`)) {
          title = title.slice(0, -(source.length + 3)).trim();
        } else {
          title = title.replace(/\s+-\s+[^-]+$/, "").trim();
        }
        if (title.length >= 14) {
          items.push({ title, source, pubDate: pubM ? decodeXmlEntities(pubM[1]) : "" });
        }
      }
      if (items.length > 0) return items;
    } catch {}
  }
  return [];
}

export default async (req) => {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") || "").trim();
  const gl = url.searchParams.get("gl") || "US";
  const hl = url.searchParams.get("hl") || "en";

  if (!q) {
    return Response.json({ error: "Missing query parameter 'q'" }, { status: 400 });
  }

  const [ytBase, ytHow, ytWhy, webSug, breakingNews] = await Promise.all([
    fetchSuggestions(q, gl, hl, "yt"),
    fetchSuggestions(`how to ${q}`, gl, hl, "yt"),
    fetchSuggestions(`why ${q}`, gl, hl, "yt"),
    fetchSuggestions(q, gl, hl, "web"),
    fetchBreakingNewsRss(q, gl, hl),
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

  return Response.json({
    query: q,
    market: gl,
    language: hl,
    youtube: ytBase,
    howTo: ytHow,
    curiosity: ytWhy,
    web: webSug,
    breakingNews,
    all,
  });
};

export const config = {
  path: "/api/trends",
  method: ["GET"],
};
