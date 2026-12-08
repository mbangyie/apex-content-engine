// Cloud YouTube Data API v3 Resumable Upload & Scheduled Golden-Time Publisher (Netlify Function)
// Accepts client-supplied OAuth accessToken + metadata + base64/binary payload or initiates resumable session

export default async (req) => {
  try {
    const payload = await req.json();
    const accessToken = String(payload?.accessToken || "").trim();
    if (!accessToken) {
      return Response.json({ error: "Missing YouTube OAuth accessToken" }, { status: 401 });
    }

    const action = payload.action || "init_upload";

    if (action === "channel_info") {
      const chRes = await fetch("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await chRes.json();
      return Response.json(data, { status: chRes.status });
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
      if (payload.publishAtIso) {
        status.publishAt = payload.publishAtIso;
      }

      const reqOrigin = req.headers.get("origin") || "https://apex-studio-mbang.netlify.app";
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

      if (!initRes.ok) {
        const errText = await initRes.text();
        return Response.json({ error: errText }, { status: initRes.status });
      }

      const uploadUrl = initRes.headers.get("location");
      return Response.json({ ok: true, uploadUrl, publishAtIso: payload.publishAtIso || null });
    }

    return Response.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    return Response.json({ error: err.message || "YouTube Cloud API error" }, { status: 500 });
  }
};

export const config = {
  path: "/api/youtube/cloud-upload",
  method: ["POST"],
};
