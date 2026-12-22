const portal=require("./portal");
const template=require("node:fs").readFileSync(require("node:path").join(__dirname,"../public/index.html"),"utf8");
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
  if(path==="/robots.txt"){
    res.setHeader("Content-Type","text/plain");
    res.end("User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\nDisallow: /staff\nDisallow: /creator\nDisallow: /owner\nSitemap: https://cutesysona.shop/sitemap.xml\n");return true;
  }
  if(path==="/sitemap.xml"){
    res.setHeader("Content-Type","application/xml");
    res.end('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+["/","/play-guide","/privacy"].map(x=>"<url><loc>https://cutesysona.shop"+x+"</loc></url>").join("")+"</urlset>");return true;
  }
  if(path==="/privacy"){
    res.setHeader("Content-Type","text/html; charset=utf-8");
    res.end(`<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Privacy and advertising | ArenaPass</title><link rel="stylesheet" href="/portal.css"></head><body><main><h1>Privacy & advertising</h1><p>ArenaPass uses account and contact details to sign you in, verify your email, manage tournaments and answer support requests. We store session cookies and device preferences. Hosts and reviewers can see registration and result evidence. Verified winners’ display names may appear publicly.</p><p>Google and its partners may use cookies, IP addresses and other identifiers for ad delivery, personalization, measurement and fraud prevention on public pages. Visit <a href="https://policies.google.com/technologies/partner-sites">Google’s data use guide</a> or <a href="https://myadcenter.google.com/">manage ad preferences</a>. Watching or clicking ads earns no player rewards.</p><p>Optional features may send email through Resend, load YouTube embeds or send a question to an AI provider if you opt in. Do not share passwords or codes in support messages.</p><a href="/app?browse=support">Contact support</a> · <a href="/">Home</a></main></body></html>`);return true;
  }
  if (path !== "/play-guide") return false;
  const slot = process.env.ADSENSE_SLOT;
  const show = pub() && /^\d{6,14}$/.test(slot) && process.env.ADSENSE_ENABLED === "1";
  const {tags,nonce}=portal.head(path,template,res,pub(),"A practical guide to squad bookings, room access and result evidence on ArenaPass.");
  res.end(
    `<!doctype html><html lang="en"><head><title>How to lead a squad | ArenaPass</title><meta name="viewport" content="width=device-width, initial-scale=1">${meta()}${tags}<link rel="stylesheet" href="/style.css"></head><body><article style="max-width:780px;margin:auto;padding:40px 20px;line-height:1.7"><a href="/app">← ArenaPass</a><h1>How to lead a squad</h1><p>A 48-player Battle Royale room has 12 squad slots. Before you book, collect each teammate’s exact in-game name and UID. Check the numbers directly in each player profile. A display name alone can belong to several players.</p><h2>One captain, one booking</h2><p>Choose an available slot and enter all four players together. Review the lineup before submitting. Your squad only has a place once you see the confirmation. Share the assigned slot privately with the team.</p><h2>When the host publishes access</h2><p>Open My tournaments. When the host has supplied room credentials, the registered captain can copy them separately. Use a private team channel to share them. Never post the password in a stream chat.</p>${show ? `<aside style="margin:40px 0"><small>Advertisement</small><ins class="adsbygoogle" style="display:block" data-ad-client="${pub()}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins><script nonce="${nonce}">(adsbygoogle=window.adsbygoogle||[]).push({})</script></aside>` : ""}<h2>Keep the full result screen</h2><p>Capture your final in-game position, team roster and kills before leaving the results page. For a reviewed paid simulation the captain submits that screenshot within 30 minutes of closure. For a free match the host submits the winner screenshot. Empty slots mean the free prize is unavailable.</p><h2>Report unfair play privately</h2><p>Open Past tournaments and choose Report gameplay. Select the opposing slot and add a timestamp, UID and what you saw. Avoid unsupported accusations in public chat. Staff can ask the host for more information before a decision.</p><p>When enabled, this guide uses Google advertising. See <a href="https://policies.google.com/technologies/partner-sites">how Google uses information</a>.</p><p><a href="/">Home</a> · <a href="/privacy">Privacy</a></p></article></body></html>`,
  );
  return true;
}
module.exports = { meta, serve, strip:portal.strip, home:(res,s)=>portal.home(template,res,pub(),s,meta()) };
