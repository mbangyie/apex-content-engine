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

export default async (req) => {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") || "").trim();
  const gl = url.searchParams.get("gl") || "US";
  const hl = url.searchParams.get("hl") || "en";

  if (!q) {
    return Response.json({ error: "Missing query parameter 'q'" }, { status: 400 });
  }

  const [ytBase, ytHow, ytWhy, webSug] = await Promise.all([
    fetchSuggestions(q, gl, hl, "yt"),
    fetchSuggestions(`how to ${q}`, gl, hl, "yt"),
    fetchSuggestions(`why ${q}`, gl, hl, "yt"),
    fetchSuggestions(q, gl, hl, "web"),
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
    all,
  });
};

export const config = {
  path: "/api/trends",
  method: ["GET"],
};
