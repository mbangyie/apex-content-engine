function splitTextIntoChunks(text, maxLen = 175) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const sentences = clean.split(/(?<=[.!?,;:])\s+/);
  const chunks = [];
  let current = "";
  for (const s of sentences) {
    if ((current + " " + s).trim().length <= maxLen) {
      current = (current + " " + s).trim();
    } else {
      if (current) chunks.push(current);
      if (s.length <= maxLen) {
        current = s;
      } else {
        const words = s.split(" ");
        let part = "";
        for (const w of words) {
          if ((part + " " + w).trim().length <= maxLen) {
            part = (part + " " + w).trim();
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

export default async (req) => {
  try {
    const body = await req.json();
    const text = String(body?.text || "").trim();
    const lang = String(body?.lang || "en").trim();
    if (!text) {
      return Response.json({ error: "Text is required" }, { status: 400 });
    }

    const chunks = splitTextIntoChunks(text, 175);
    const buffers = [];
    for (const chunk of chunks) {
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(chunk)}`;
      const res = await fetch(ttsUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
          Referer: "https://translate.google.com/",
        },
      });
      if (!res.ok) {
        return Response.json({ error: `Cloud TTS upstream returned ${res.status}` }, { status: 502 });
      }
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
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return Response.json({ error: err.message || "Multi-language TTS failed" }, { status: 500 });
  }
};

export const config = {
  path: "/api/tts/multilang",
  method: ["POST"],
};
