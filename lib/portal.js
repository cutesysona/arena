const crypto=require("node:crypto");
const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const base="https://cutesysona.shop";
function allowAds(res){
 return !(res.req?.headers?.cookie||"").split(/;\s*/).includes("ap_ads=off");
}
function adHead(res,client){
 const nonce=crypto.randomBytes(18).toString("base64");
 const enabled=allowAds(res) && client && process.env.ADSENSE_ENABLED==="1";
 const script=enabled?`<script nonce="${nonce}" async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}" crossorigin="anonymous"></script>`:"";
 if(enabled) adPolicy(res,nonce);
 return {nonce,script};
}
function adPolicy(res,nonce){
 res.setHeader("Content-Security-Policy","default-src 'self' https: data: blob:; script-src 'nonce-"+nonce+"' 'strict-dynamic' 'self' https://pagead2.googlesyndication.com; style-src 'self' 'unsafe-inline' https:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
}
function head(page,res,client,description){
 const {nonce,script}=adHead(res,client);
 res.setHeader("Content-Type","text/html; charset=utf-8");
 if(!script)res.setHeader("Content-Security-Policy", "default-src 'self'; img-src 'self' https://i.ytimg.com data:; script-src 'self' 'nonce-"+nonce+"'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
 const link=base+page;
 return {nonce,tags:script+'<meta name="description" content="'+description+'"><link rel="canonical" href="'+link+'"><meta property="og:url" content="'+link+'"><meta property="og:image" content="'+base+'/arenapass-logo.png"><link rel="icon" type="image/png" sizes="96x96" href="/arena.png">'};
}
function home(template,res,client,state,meta,online){
 const title="Cutesy Sona FF | ArenaPass Free Fire Tournaments";
 const description="Join free mobile tournaments with Cutesy Sona FF on ArenaPass. Find a squad, explore Free Fire guides and check verified match results.";
 const {tags,nonce}=head("/",res,client,description);
 const schema={"@context":"https://schema.org","@graph":[
   {"@type":"WebSite","name":"ArenaPass","alternateName":"Cutesy Sona FF","url":base+"/"},
   {"@type":"Organization","name":"ArenaPass","url":base+"/","logo":base+"/arenapass-logo.png"}
 ]};
 const all=state.rooms.filter(r=>!r.announcementOnly&&!r.fee);
 const active=all.filter(r=>r.status==="Live"||(r.status==="Open"&&r.date>Date.now())).sort((a,b)=>Number(b.status==="Live")-Number(a.status==="Live")||a.date-b.date);
 const wins=new Map();
 const results=all.filter(r=>r.verified&&r.status==="Completed"&&r.winner).sort((a,b)=>b.finished-a.finished);
 for(const r of results)wins.set(r.winner,(wins.get(r.winner)||0)+1);
 const name=id=>esc(state.users.find(u=>u.id===id&&!u.disabled)?.name||"Player");
 const match=r=>'<a class="game" href="/app?tournament='+encodeURIComponent(r.id)+'"><small>'+esc(r.game)+' · '+esc(r.status)+'</small><h3>'+esc(r.title)+'</h3>'+esc(r.mode)+'<p>'+new Date(r.date).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})+' IST · '+(r.fee?'Test credits':'Free entry')+'</p></a>';
 const start=template.split("</head>")[0].split('<link rel="icon"')[0];
 res.end(start+meta+tags+`<title>${title}</title><meta property="og:type" content="website"><meta property="og:image:alt" content="ArenaPass logo"><meta property="og:site_name" content="ArenaPass"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><script type="application/ld+json" nonce="${nonce}">${JSON.stringify(schema)}</script><link rel="stylesheet" href="/portal.css"><link rel="stylesheet" href="/launch.css"><script defer nonce="${nonce}" src="/launch.js"></script></head>
 <body><header><a href="/"><img width="34" height="34" alt="" src="/arena.png">Arena<span>Pass</span></a><a href="/play-guide">Captain’s guide</a><a href="/app">Sign in ↗</a></header>
 <main>${require("../public/launch")(require("./feed").channel(),require("./free").stats(state,online))}<section class="hero"><small>CUTESY SONA FF &nbsp; / &nbsp; ARENAPASS</small><h1>Find your squad.<br><span>Play your match.</span></h1>
 <p>Explore community tournaments, book your slot and follow results from your phone. Free entry. Play for coins only. No cash payouts.</p>
 <a class="cta" href="/app?browse=games">Join a tournament →</a><a href="#games">Explore games ↓</a></section>
 <section id="games"><small>THE SCHEDULE</small><h2>Live & upcoming</h2><div class="games">${active.slice(0,6).map(match).join("")||'<p>No matches are scheduled right now. Check the <a href="/app?browse=games">tournament board</a> for updates.</p>'}</div></section>
 <section class="rows"><article><h2>Recent winners</h2>${results.slice(0,4).map(r=>'<p><b>'+name(r.winner)+'</b> · '+esc(r.title)+'</p>').join("")||"Verified winners will appear here."}<p><a href="/results">All results →</a></p></article>
 <article><h2>Top players</h2>${[...wins].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([id,n])=>'<p>'+name(id)+' · '+n+' wins</p>').join("")||"Standings start after the first verified win."}</article></section>
 <section><small>PLAYER HANDBOOK</small><h2>From booking to results</h2><div class="games">
 <article><h3>01 / Choose a slot</h3>Check the format and start time. For a squad, ask each teammate to copy their UID directly from the game profile. The captain submits one roster.</article>
 <article><h3>02 / Enter the room</h3>Open My tournaments after the host releases access. Copy the room ID and password separately. Join the slot on your confirmation and keep the password private.</article>
 <article><h3>03 / Check the result</h3>The host records attendance and the winning slot. After verification, the winning account gets 50 coins. No screenshot required.</article></div></section>
 <section><h2>Player questions</h2><details><summary>What if my result is missing?</summary><p>Open My tournaments and choose Results pending. Ask the host to confirm attendance and the winning slot. Include your match title and slot when contacting support.</p></details><details><summary>How do I report a problem?</summary><p>Use Report gameplay in a completed match for fair play concerns. Use Contact in the app for account help. Never send your password or email code.</p></details><a href="/play-guide">Read the full captain’s guide →</a></section></main>
 ${require("./pages").footer()}</body></html>`);
}
module.exports={head,home,allowAds,adHead};
