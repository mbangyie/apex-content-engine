function extractYouTubeId(input) {
  const str = String(input || "").trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];
  for (const p of patterns) {
    const m = str.match(p);
    if (m) return m[1];
  }
  return null;
}

export default async (req) => {
  const url = new URL(req.url);
  const target = (url.searchParams.get("url") || "").trim();
  if (!target) {
    return Response.json({ error: "Missing 'url' parameter" }, { status: 400 });
  }

  const videoId = extractYouTubeId(target);
  const watchUrl = videoId ? `https://www.youtube.com/watch?v=${videoId}` : target;

  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
    const res = await fetch(oembedUrl, {
      headers: { "User-Agent": "APEX-Content-Engine/2.0" },
    });
    if (!res.ok) {
      return Response.json({ error: `Could not read YouTube metadata (${res.status})` }, { status: res.status });
    }
    const meta = await res.json();
    const isShort = target.includes("/shorts/") || (meta.height > meta.width);

    return Response.json({
      ok: true,
      videoId,
      watchUrl,
      title: meta.title || "",
      authorName: meta.author_name || "",
      authorUrl: meta.author_url || "",
      thumbnailUrl: videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : (meta.thumbnail_url || ""),
      isShort,
      width: meta.width,
      height: meta.height,
    });
  } catch (err) {
    return Response.json({ error: err.message || "Competitor lookup failed" }, { status: 500 });
  }
};

export const config = {
  path: "/api/competitor",
  method: ["GET"],
};
