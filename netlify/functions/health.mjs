export default async (req, context) => {
  return Response.json({
    ok: true,
    mode: "cloud",
    engine: "APEX Content Engine Cloud (Netlify Functions v2)",
    region: context?.server?.region || "global-edge",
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
};

export const config = {
  path: "/api/health",
  method: ["GET"],
};
