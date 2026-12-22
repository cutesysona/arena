// Public discovery, no Google account sharing.
let ytMode = "Trending",
  ytQuery = "",
  ytItems = [],
  ytNext = "",
  ytMessage = "",
  ytLoaded = false,
  ytBusy = false,
  ytVersion = 0;
function youtubePage() {
  const modes = [
    "Trending",
    "Search",
    "Music",
    "Songs",
    "Following",
    "Live",
    "Videos",
    "Shorts",
    "Channel",
    "History",
  ];
  return (
    head(
      "YouTube",
      "Explore public videos and live streams from any channel.",
    ) +
    '<div class="ytbar"><div class="row wrap">' +
    modes
      .map((m) => btn(m, "ytmode", m, "btn " + (ytMode === m ? "primary" : "")))
      .join("") +
    "</div>" +
    '<form id="yt-search" class="row" autocomplete="off"><input name="q" aria-label="Search videos" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="ytMatches" placeholder="Search any video or channel" value="' +
    E(ytQuery) +
    '" maxlength="100"><button class="btn primary" aria-label="Search">' +
    i("search") +
    'Search</button><select id="micLanguage" aria-label="Voice search language"><option value="hi-IN">हिंदी</option><option value="en-IN" '+(localStorage.apMic==="en-IN"?"selected":"")+'>EN</option></select><button type="button" aria-label="Voice search" title="Voice search" data-a="speak" class="circle"> <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/></svg></button><div id="ytMatches" role="listbox" hidden></div></form><div id="voiceState" hidden role="status"></div></div>' +
    '<div id="ytResults">' +
    ytContent() +
    "</div>"
  );
}
function ytCard(v) {
  return (
    '<button class="card ytcard" data-a="video" data-key="' +
    E(v.id) +
    '"><span class="shot"><img alt="" loading="lazy" src="' +
    (v.sample
      ? "/media/yt-" + E(v.id) + ".webp"
      : "https://i.ytimg.com/vi/" + E(v.id) + "/hqdefault.jpg") +
    '"><span class="play">' +
    i("play") +
    "</span>" +
    (v.kind === "Shorts"
      ? tag("Shorts")
      : v.kind === "Live"
        ? '<span class="live">LIVE</span>'
        : "") +
    '</span><div class="pad"><h3>' +
    E(v.title) +
    "</h3><p>" +
    E(v.channel) +
    (seenVideo(v.id) ? " · Seen" : "") +
    "</p></div></button>"
  );
}
function ytContent() {
  if (ytMode === "History")
    return me
      ? panel(
          "Opened on ArenaPass",
          hint(
            "Private to your account. Records videos opened here in the last 30 days; no YouTube account history is accessed.",
          ) +
            "<br>" +
            btn("Clear history", "clearHistory") +
            "<br><br>" +
            grid(
              data.finance.history
                .map((x) =>
                  ytCard({
                    id: x.video,
                    title:
                      data.posts
                        .concat(data.config.videos, data.streams)
                        .find((v) => v.video === x.video)?.title ||
                      ytItems.find((v) => v.id === x.video)?.title ||
                      "Video " + x.video,
                    channel: date(x.time),
                    kind: "Video",
                  }),
                )
                .join("") || empty("No viewing history yet."),
            ),
        )
      : empty("Sign in to keep your private history.");
  const official =
    ytMode === "Channel" && data.config.channel
      ? '<div class="panel"><h3>Official channel uploads</h3><iframe class="video" loading="lazy" style="max-width:760px" allowfullscreen title="Public uploads" src="https://www.youtube-nocookie.com/embed/videoseries?list=UU' +
        data.config.channel.slice(2) +
        '"></iframe><p>Selected and searchable videos below.</p></div><br>'
      : "";
  return (
    (originalSearch ? hint("Showing results for <b>" + E(ytQuery) + "</b> · <button class=plain data-original>Search instead for “" + E(originalSearch) + "”</button>") : "") +
    (ytMessage ? hint(E(ytMessage)) + "<br>" : "") +
    official +
    (ytBusy && !ytItems.length
      ? empty("Loading YouTube results…")
      : grid(ytItems.map(ytCard).join("") || empty("No videos found."))) +
    (ytNext
      ? "<br>" +
        btn(ytBusy ? "Loading…" : "Load more", "ytmore", "", "btn primary")
      : "")
  );
}
function paintYT() {
  if (tab === "YouTube" && $("#ytResults")) {
    $("#ytResults").innerHTML = ytContent();
    icons();
  }
}
async function loadYT(more = false) {
  if (ytMode === "History") {
    paintYT();
    return;
  }
  const version = ++ytVersion,
    mode = ytMode;
  ytBusy = true;
  if (!more) {
    ytItems = [];
    ytNext = "";
    ytMessage = "";
  }
  paintYT();
  try {
    const r = await fetch("/api/app", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "discover",
        mode,
        q: ytQuery,
        token: more ? ytNext : "",
      }),
    });
    const d = await r.json();
    if (d.error) throw Error(d.error);
    if (version !== ytVersion) return;
    ytItems = more
      ? [
          ...ytItems,
          ...d.items.filter((v) => !ytItems.some((x) => x.id === v.id)),
        ]
      : d.items;
    rememberVideos(d.items);
    ytNext = d.next;
    ytMessage = d.message || "";
    ytLoaded = true;
  } catch (e) {
    if (version === ytVersion) ytMessage = e.message;
  } finally {
    if (version === ytVersion) {
      ytBusy = false;
      paintYT();
    }
  }
}
async function openYT(id) {
  if (!/^[\w-]{11}$/.test(id || "")) return toast("Video unavailable");
  if (me)
    try {
      await api("history", { video: id });
    } catch (e) {
      toast(e.message);
    }
  if (
    (ytMode === "Shorts" && tab === "YouTube") ||
    data.posts
      .concat(data.config.videos)
      .some((x) => x.video === id && x.kind === "Shorts")
  )
    return shortView(id);
  showVideo(id);
}
