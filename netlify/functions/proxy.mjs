const ALLOWED_HOSTS = new Set([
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

export default async (req) => {
  try {
    const payload = await req.json();
    const targetUrl = String(payload?.url || "").trim();
    const method = String(payload?.method || "GET").toUpperCase();

    if (!targetUrl) {
      return Response.json({ error: "Target URL required" }, { status: 400 });
    }

    const parsed = new URL(targetUrl);
    if (parsed.protocol !== "https:" || !ALLOWED_HOSTS.has(parsed.hostname.toLowerCase())) {
      return Response.json({ error: `Host not allowed: ${parsed.hostname}` }, { status: 403 });
    }

    const headers = new Headers();
    headers.set("User-Agent", "APEX-Content-Engine/2.0");
    if (payload.headers && typeof payload.headers === "object") {
      for (const [k, v] of Object.entries(payload.headers)) {
        if (k.toLowerCase() !== "host" && k.toLowerCase() !== "content-length") {
          headers.set(k, String(v));
        }
      }
    }

    let bodyInit = undefined;
    if (payload.body != null && (method === "POST" || method === "PUT")) {
      bodyInit = typeof payload.body === "string" ? payload.body : JSON.stringify(payload.body);
      if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json; charset=utf-8");
      }
    }

    const upstream = await fetch(targetUrl, {
      method,
      headers,
      body: bodyInit,
    });

    const contentType = upstream.headers.get("content-type") || "application/octet-stream";
    const data = await upstream.arrayBuffer();
    return new Response(data, {
      status: upstream.status,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return Response.json({ error: err.message || "Proxy request failed" }, { status: 502 });
  }
};

export const config = {
  path: "/api/proxy",
  method: ["POST"],
};
