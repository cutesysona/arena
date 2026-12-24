const pages=require("./pages");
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
// The shared app document also serves sign-in, owner tools and invitation URLs.
// A manual unit is enabled only for a direct /app visit after excluding /app from Auto ads.
function appHTML(req,res) {
  const client=pub();
  const slot=process.env.ADSENSE_APP_SLOT || "";
  const active=req.url==="/app" && /^\d{6,14}$/.test(slot) && process.env.ADSENSE_APP_EXCLUDED==="1";
  const {nonce,script}=portal.adHead(res,active?client:"");
  let html=template.replace(/<meta name="google-adsense-account"[^>]*>/,meta());
  if(!script) return html.replace(/<!-- APP_AD_START -->[\s\S]*?<!-- APP_AD_END -->/,"");
  return html.replaceAll("ca-pub-4452420538906749",client)
    .replace("__HOME_SLOT__",slot)
    .replaceAll("<script ", '<script nonce="'+nonce+'" ');
}
function serve(path, res, state) {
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
    res.end('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+["/","/play-guide",...pages.paths].map(x=>"<url><loc>https://cutesysona.shop"+x+"</loc></url>").join("")+"</urlset>");return true;
  }
  if(pages.paths.includes(path)){
    const hasContent=path!=="/results" || state?.rooms?.some(r=>!r.fee&&!r.announcementOnly&&r.verified&&r.status==="Completed"&&r.winner);
    const {script,nonce}=portal.adHead(res,hasContent?pub():"");
    return pages.serve(path,res,state,{tags:meta()+script,nonce});
  }
  if (path !== "/play-guide") return false;
  const slot = process.env.ADSENSE_SLOT;
  const show = portal.allowAds(res) && pub() && /^\d{6,14}$/.test(slot) && process.env.ADSENSE_ENABLED === "1";
  const {tags,nonce}=portal.head(path,res,pub(),"A practical guide to squad bookings, room access and result evidence on ArenaPass.");
  res.end(
    `<!doctype html><html lang="en"><head><title>How to lead a squad | ArenaPass</title><meta name="viewport" content="width=device-width, initial-scale=1">${meta()}${tags}<link rel="stylesheet" href="/style.css"></head><body><article style="max-width:780px;margin:auto;padding:40px 20px;line-height:1.7"><a href="/app">← ArenaPass</a><h1>How to lead a squad</h1><p>A 48-player Battle Royale room has 12 squad slots. Before you book, collect each teammate’s exact in-game name and UID. Check the numbers directly in each player profile. A display name alone can belong to several players.</p><h2>One captain, one booking</h2><p>Choose an available slot and enter all four players together. Review the lineup before submitting. Your squad only has a place once you see the confirmation. Share the assigned slot privately with the team.</p><h2>When the host publishes access</h2><p>Open My tournaments. When the host has supplied room credentials, the registered captain can copy them separately. Use a private team channel to share them. Never post the password in a stream chat.</p>${show ? `<aside style="margin:40px 0"><small>Advertisement</small><ins class="adsbygoogle" style="display:block" data-ad-client="${pub()}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins><script nonce="${nonce}">(adsbygoogle=window.adsbygoogle||[]).push({})</script></aside>` : ""}<h2>Check your result</h2><p>Open Past tournaments to see the decision. The host confirms attendance and names the winning slot. No result upload is needed. After review, the winning captain receives 50 coins.</p><h2>Report unfair play privately</h2><p>Open Past tournaments and choose Report gameplay. Select the opposing slot and add a timestamp, UID and what you saw. Avoid unsupported accusations in public chat. Staff can ask the host for more information before a decision.</p><p>When enabled, this guide uses Google advertising. See <a href="https://policies.google.com/technologies/partner-sites">how Google uses information</a>.</p><p><a href="/">Home</a> · <a href="/privacy">Privacy</a> · <a href="/guides">More guides</a> · <a href="/privacy#choices">Cookie settings</a></p></article></body></html>`,
  );
  return true;
}
module.exports = { meta, serve, appHTML, home:(res,s,online=()=>false)=>portal.home(template,res,pub(),s,meta(),online) };
