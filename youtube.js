// YouTube Data API v3 public data only. Never sends an owner OAuth token.
const cache = new Map(),
  inflight = new Map();
const TTL = 15 * 60 * 1000,
  idPattern = /^[\w-]{11}$/;
let spent = 0,
  budgetDay = "",
  requests = 0,
  windowStart = 0;
const samples = [
  ["ycy2-K_M4gk", "Kelly • The Swift", "Garena Free Fire Global"],
  ["u1oqfdh4xBY", "Battlegrounds • Cinematic trailer", "PUBG: BATTLEGROUNDS"],
  ["e_E9W2vsRbQ", "Duelists • Launch cinematic", "VALORANT"],
  ["TfQc3pDBHaY", "How do we get over there?", "Clash of Clans"],
  ["-M_r8MKQ3mo", "Duality • Lore cinematic", "VALORANT"],
].map(([id, title, channel]) => ({
  id,
  title,
  channel,
  kind: "Video",
  sample: true,
}));
async function call(resource, params, cost) {
  const day = new Date(Date.now() - 8 * 3600000).toISOString().slice(0, 10);
  if (day !== budgetDay) {
    spent = 0;
    budgetDay = day;
  }
  if (spent + cost > 9000)
    throw Error("Local API quota budget reached. Try again tomorrow.");
  spent += cost;
  const url = new URL("https://www.googleapis.com/youtube/v3/" + resource);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set("key", process.env.YOUTUBE_API_KEY);
  const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!r.ok)
    throw Error(
      "YouTube API unavailable. Check your API key, API enablement and quota.",
    );
  return r.json();
}
function result(v) {
  const sn = v.snippet || {};
  return {
    id: typeof v.id === "string" ? v.id : v.id?.videoId,
    title: sn.title || "Video",
    channel: sn.channelTitle || "YouTube",
    kind: sn.liveBroadcastContent === "live" ? "Live" : "Video",
    duration: v.contentDetails?.duration || "",
  };
}
async function discover(b, config) {
  const q = String(b.q || "")
      .trim()
      .slice(0, 100),
    mode = [
      "Music",
      "Songs",
      "Trending",
      "Search",
      "Live",
      "Videos",
      "Shorts",
      "Channel",
    ].includes(b.mode)
      ? b.mode
      : "Trending";
  const token = String(b.token || "").slice(0, 200);
  if (token && !/^[\w-]+$/.test(token)) throw Error("Invalid page token");
  if (!process.env.YOUTUBE_API_KEY) {
    let items =
      mode === "Channel"
        ? config.videos.map((v) => ({
            id: v.video,
            title: v.title,
            channel: "Official channel",
            kind: "Video",
          }))
        : samples;
    if (["Live", "Shorts", "Music", "Songs"].includes(mode)) items = [];
    return {
      configured: false,
      items: items.filter((x) =>
        [x.title, x.channel].join(" ").toLowerCase().includes(q.toLowerCase()),
      ),
      next: "",
      message: "Limited catalog · Live search needs a YouTube API key.",
    };
  }
  if (mode === "Channel" && !config.channel)
    return {
      configured: true,
      items: [],
      message: "Owner has not linked an official channel.",
    };
  const k = JSON.stringify([mode, q, token, config.channel]);
  if (cache.has(k) && Date.now() - cache.get(k).time < TTL)
    return { ...cache.get(k).data, cached: true };
  if (inflight.has(k)) return inflight.get(k);
  if (Date.now() - windowStart > 60000) {
    requests = 0;
    windowStart = Date.now();
  }
  if (++requests > 12) throw Error("Too many fresh searches. Wait a minute.");
  const p = (async () => {
    let r, items;
    const base = {
      maxResults: 24,
      regionCode: "IN",
      ...(token ? { pageToken: token } : {}),
    };
    if (mode === "Trending" && !q) {
      r = await call(
        "videos",
        {
          ...base,
          part: "snippet,status,contentDetails",
          chart: "mostPopular",
        },
        1,
      );
      items = r.items.filter((v) => v.status?.embeddable).map(result);
    } else {
      r = await call(
        "search",
        {
          ...base,
          part: "snippet",
          type: "video",
          safeSearch: "moderate",
          ...(["Music", "Songs"].includes(mode)
            ? { videoCategoryId: "10", q: q || mode }
            : {}),
          videoEmbeddable: "true",
          videoSyndicated: "true",
          ...(q ? { q } : {}),
          ...(mode === "Live" ? { eventType: "live" } : {}),
          ...(mode === "Shorts"
            ? { videoDuration: "short", q: q || "#shorts" }
            : {}),
          ...(mode === "Channel"
            ? { channelId: config.channel, order: "date" }
            : {}),
        },
        100,
      );
      const ids = r.items
        .map((v) => v.id?.videoId)
        .filter((v) => idPattern.test(v || ""));
      if (ids.length) {
        const details = await call(
          "videos",
          { part: "snippet,status,contentDetails", id: ids.join(",") },
          1,
        );
        items = details.items.filter((v) => v.status?.embeddable).map(result);
      } else items = [];
    }
    const data = {
      configured: true,
      items: items.filter(
        (v) =>
          idPattern.test(v.id || "") &&
          (mode !== "Videos" || v.kind !== "Live"),
      ),
      next: r.nextPageToken || "",
      message:
        mode === "Shorts"
          ? "Short-duration candidates; YouTube API has no exact Shorts flag."
          : "",
    };
    if (cache.size >= 150) cache.delete(cache.keys().next().value);
    cache.set(k, { time: Date.now(), data });
    return data;
  })();
  inflight.set(k, p);
  try {
    return await p;
  } finally {
    inflight.delete(k);
  }
}
module.exports = { discover };
