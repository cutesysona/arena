const pub = () =>
  /^ca-pub-\d{16}$/.test(process.env.ADSENSE_CLIENT)
    ? process.env.ADSENSE_CLIENT
    : "";
function meta() {
  return pub()
    ? '<meta name="google-adsense-account" content="' + pub() + '">'
    : "";
}
function serve(path, res) {
  if (path === "/ads.txt" && pub()) {
    res.setHeader("Content-Type", "text/plain");
    res.end("google.com, " + pub().slice(3) + ", DIRECT, f08c47fec0942fa0\n");
    return true;
  }
  if (path !== "/play-guide") return false;
  const slot = process.env.ADSENSE_SLOT;
  const show =
    pub() && /^\d{6,14}$/.test(slot) && process.env.ADSENSE_ENABLED === "1";
  // Third-party ad code runs only on this standalone public article.
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self' https: data: blob:; script-src 'self' https: 'unsafe-inline'; style-src 'self' https: 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  );
  res.end(
    `<!doctype html><html lang="en"><head><title>How to lead a squad | ArenaPass</title><meta name="viewport" content="width=device-width, initial-scale=1">${meta()}<link rel="stylesheet" href="/style.css"></head><body><article style="max-width:780px;margin:auto;padding:40px 20px;line-height:1.7"><a href="/app">← ArenaPass</a><h1>How to lead a squad</h1><p>A 48-player Battle Royale room has 12 squad slots. Before you book, collect each teammate’s exact in-game name and UID. Check the numbers directly in each player profile. A display name alone can belong to several players.</p><h2>One captain, one booking</h2><p>Choose an available slot and enter all four players together. Review the lineup before submitting. Your squad only has a place once you see the confirmation. Share the assigned slot privately with the team.</p><h2>Five minutes before the match</h2><p>Open My tournaments. When the host has supplied room credentials, they unlock for the registered captain five minutes before the start. Use a private team channel to share them. Never post the password in a stream chat.</p>${show ? `<aside style="margin:40px 0"><small>Advertisement</small><script async crossorigin="anonymous" src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${pub()}"></script><ins class="adsbygoogle" style="display:block" data-ad-client="${pub()}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({})</script></aside>` : ""}<h2>Keep the full result screen</h2><p>Capture your final rank, team roster and kills before leaving the results page. For a reviewed paid simulation the captain submits that screenshot within 30 minutes of closure. For a free match the host submits the winner screenshot. Empty slots mean the free prize is unavailable.</p><h2>Report unfair play privately</h2><p>Open Past tournaments and choose Report gameplay. Select the opposing slot and add a timestamp, UID and what you saw. Avoid unsupported accusations in public chat. Staff can ask the host for more information before a decision.</p><p>When enabled, this guide uses Google advertising. See <a href="https://policies.google.com/technologies/partner-sites">how Google uses information</a>.</p></article></body></html>`,
  );
  return true;
}
module.exports = { meta, serve };
