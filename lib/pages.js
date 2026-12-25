"use strict";
const escape = value => String(value ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const pages = {};
function page(path, label, category, title, intro, body) {
  pages[path]={label,category,title,intro,body};
}
const link=(path,label)=>`<a href="${path}">${label || pages[path].label}</a>`;
const section=(title,body)=>`<section><h2>${title}</h2>${body}</section>`;
const support=link("/app?browse=support","Open Contact in ArenaPass →");
const board=link("/app?browse=games","Browse tournaments →");

page("/about","About us","Community","About ArenaPass",
"ArenaPass is the tournament hub for the Cutesy Sona FF community. Players find free mobile matches, book a place with friends and follow verified results.",
section("What a slot means",`<p>Each new free match gives one slot per player. Even in a squad, everyone registers separately. Earlier tournaments may still show team bookings.</p><p>${board}</p>`)+
section("How results reach the site",`<p>The host records attendance and reports a winning slot. After review, the public results show the winner’s display name. Only eligible creators earn coins. A reviewed free match earns its creator host 50 coins. They have no cash value.</p><p>${link("/results","See verified results")} · ${link("/fair-play","How to raise a concern")}</p>`)+
section("Where to find us",`<p>Follow <a href="https://www.youtube.com/@CutesySonaFF143">Cutesy Sona FF on YouTube</a> for videos and streams. Watching, subscribing and clicking ads are never required for a booking.</p><p>${link("/contact","Contact the team →")}</p>`));

page("/contact","Contact us","Community","Contact the team",
"Choose the route that fits your question. Keep account details and gameplay reports in the private support conversation.",
section("Bookings, rewards or account questions",`<p>Sign in and choose Contact. Include the tournament title, date, slot and what you expected to happen. For a missing reward, check the verified result and your Rewards history first.</p><p>${support}</p>`)+
section("Can’t sign in?",`<p>Use Forgot password on the <a href="/app">sign-in screen</a> for a player or creator account. Check your spam folder and use the newest code. If you still need help, send a private message to <a href="https://www.instagram.com/cutesysonaff/">@cutesysonaff on Instagram</a> asking how to reach support. Never share a password, OTP or room key.</p>`)+
section("Gameplay reports",`<p>In Past tournaments, open the completed match and select Report gameplay. Choose the other slot. Add further evidence to the same ticket in Contact.</p><p>${link("/fair-play","Read the reporting guide →")}</p>`)+
section("Privacy and corrections",`<p>For a correction or removal request, identify the affected page and the information you want reviewed. Use Contact from the relevant account when possible. Avoid posting personal details in public comments.</p>`));

page("/terms","Terms & conditions","Policies","Terms and conditions",
"These terms cover use of ArenaPass accounts, community features and free tournaments.",
section("Your account",`<p>Use accurate details and an email you control. Keep sign-in codes private. Get each teammate’s permission before entering their game name and UID. Only use accounts you are authorized to access.</p>`)+
section("Playing a match",`<p>Follow the ${link("/tournament-rules","tournament rules")}, ${link("/fair-play","fair play policy")} and the game publisher’s rules. Registration depends on slot availability. Check your tournament for changes or cancellation before joining.</p><p>Hosts may review attendance and gameplay. Disqualified entries are ineligible to win. Raise disputed results through Contact.</p>`)+
section("Coins and promotions",`<p>Current tournaments are free. Coins are in-app points with no cash value or withdrawal option. Future features described on the site are plans. A coin balance does not create a right to a payout. The ${link("/giveaway","community giveaway")} is separate from match rewards.</p>`)+
section("Community content",`<p>Share only material you have permission to use. Do not post other players’ personal information, impersonate staff, send spam or manipulate bookings and results. Moderators can restrict accounts or messages for abuse.</p><p>External services have their own terms. See ${link("/privacy","how we handle information")} or ${link("/contact","contact the team")} about a decision.</p>`));

page("/tournament-rules","Tournament rules","Competition","Tournament rules",
"Check the game, mode, team size and start time before registering. The schedule on the public homepage uses India Standard Time.",
section("1. Reserve one open slot",`<p>Play on mobile. Enter your name and UID before the start. One player per entry. No fee, screenshot or roster upload. A countdown runs until the host shares access. Missing credentials at the deadline cancel the match.</p>`)+
section("2. Check in with your team",`<p>Look in My tournaments for room details. Keep the room password private. Join the assigned slot on time. If the room details are missing, check the match status and contact the host. Do not post passwords in chat.</p>`)+
section("3. Confirm the outcome",`<p>The host reports attendance and the winning slot after the match. Players do not need to upload a screenshot to claim a free match win. After independent review the eligible creator host receives 50 coins. The winning player is listed in results.</p><p>${link("/results","Check results")} · ${link("/fair-play","Report a problem")} · ${board}</p>`));

page("/fair-play","Fair play","Competition","Fair play policy",
"Everyone should compete under the same conditions. Protect other players’ privacy when raising a concern.",
section("During a match",`<p>Use the registered mobile account and roster. Avoid unauthorized tools, scripts, exploits, teaming across opposing slots, account substitution and arranged results. Never share room credentials outside the roster or harass players in chat.</p>`)+
section("What makes a useful report?",`<p>Separate what you saw from what you suspect. Identify the game, match, opposing slot and round or timestamp. Mention the relevant in-game UID privately if needed. Keep the original clip and leave unrelated conversations out of the report.</p><blockquote>Example · Round 3, 01:14 remaining. Slot 6 entered with a different player name from the roster. Please check the UID against the booking.</blockquote>`)+
section("Where the report goes",`<p>After the match, registered participants can choose Report gameplay in Past tournaments. Select the opposing slot and describe the incident. Use the existing Contact ticket for follow-up evidence. Reviewers can ask the host for more information. A report alone does not establish wrongdoing.</p><p>If a decision looks incorrect, reply with the relevant match details and new information. ${support}</p>`));

page("/giveaway","Giveaway rules","Cutesy Sona FF","100K community giveaway",
"Entries are closed. The community plans a total prize pool of ₹10,000 when the Cutesy Sona FF channel reaches 1,00,000 subscribers.",
section("What is confirmed",`<p>The amount is the planned total across prizes. No purchase or subscription is required. You do not need to click an advertisement, earn coins or share your login details. A tournament booking does not enter you in a draw.</p>`)+
section("Eligibility and official rules",`<p>Age and location eligibility, opening and closing dates, entry method, prize split, winner selection, verification, claim deadlines and handling of entry data have yet to be announced. Reaching the subscriber goal does not automatically open entries.</p><p>Check this page for the full rules before participating. No entry data is being collected here.</p>`)+
section("Watch for fake messages",`<p>Do not pay a processing fee or share an OTP, PIN or password to claim a prize. Check announcements against the <a href="https://www.youtube.com/@CutesySonaFF143">community channel</a> and ${link("/contact","report suspicious messages")}.</p>`));

page("/privacy","Privacy & advertising","Policies","Privacy and advertising",
"Learn what ArenaPass uses to run tournaments and manage optional advertising on this browser.",
section("Audience counts",`<p>Home and app page loads count as views. A first-party ap_day cookie stores the current Indian calendar date for up to 24 hours to estimate daily browsers. We keep aggregate daily totals for up to 30 recorded days. Clearing cookies or changing browsers may increase the count.</p>`)+
section("Accounts and match records",`<p>We use registration and contact details for sign-in, recovery, email verification and support. Resend processes email delivery. If you choose Google sign-in, we use your Google account information to identify you.</p><p>Hosts and authorized reviewers use roster names, game UIDs, attendance and reports to manage matches and resolve disputes. Winning display names and match results may appear publicly. Do not include passwords or codes in tickets.</p>`)+
section("Cookies and connected services",`<p>The ap session cookie keeps you signed in. Browser storage remembers preferences, invitations and alerts. Blocking essential storage can interrupt sign-in. YouTube images and embedded videos may send device and network information to Google. Optional AI assistance may send your question to a service provider if enabled.</p>`)+
section("Google advertising",`<p>Google and other advertising partners may place or read cookies, use web beacons and process IP addresses and device identifiers to serve and measure ads, limit repetition and detect fraud. Where allowed, they may personalize advertising based on visits to this site and other sites.</p><p>Read <a href="https://policies.google.com/technologies/partner-sites">how Google uses data</a>, adjust <a href="https://myadcenter.google.com/">Google ad preferences</a> or explore <a href="https://optout.aboutads.info/">industry opt-out options</a>.</p>`)+
`<section id="choices"><h2>Advertising choices</h2><p>Turn off the ArenaPass AdSense script on this browser. Your choice is saved in the ap_ads cookie for 180 days. Restoring the default allows the site’s advertising settings and any applicable consent message to apply. It does not grant consent to personalized ads.</p>
<p role="status" id="ad-status">Checking this browser’s preference…</p><div class="actions"><button data-choice="off">Turn off ads</button><button data-choice="default">Restore default</button></div>
<noscript>Enable JavaScript to save your preference. AdSense scripts cannot run while JavaScript is off.</noscript>
<p>This control applies to newly loaded ArenaPass pages. Reload any other open tabs. It does not delete existing third-party cookies or control embedded videos. You can clear stored cookies in your browser.</p></section>`+
section("Questions about your data",`<p>${link("/contact","Contact us")} to ask about access, correction or deletion of your information. Include the relevant account or page, without any sign-in code.</p>`));

page("/guides","Player guides","Player handbook","Game guides",
"Pick a guide for the moment your team needs help, from filling the roster to reviewing the final round.",
`<div class="games">`+[
["/play-guide","Join a free match","Enter your name and UID, get the password and check the result."],
["/guides/rotation","Plan a rotation","Move four players across open ground in Battle Royale."],
["/guides/rounds","Reset after a loss","Use a simple voice routine in a 4v4 Clash Squad match."],
["/guides/review","Review a match","Turn a recording into one useful practice drill."]].map(([url,name,desc])=>`<a class="game" href="${url}"><h3>${name} →</h3>${desc}</a>`).join("")+`</div>`);

page("/guides/rotation","Plan a rotation","Battle Royale","Cross open ground as a squad",
"The next zone is across a road. Two teammates are still looting, one is watching the ridge and the fourth has already started moving. How do you get everyone across together?",
section("Name two landmarks",`<p>Call the nearest safe stopping point and the destination beyond it. For example, “Regroup at the blue wall, then cross to the lower shed.” Ask the last player to confirm the first landmark. A short confirmation exposes misunderstandings before a player commits.</p>`)+
section("Move in pairs",`<p>One pair watches the likely threat while the other moves to cover. The moving pair calls “set” when both arrive and can watch the crossing. Only then does the second pair move. Keep a little space between players so one burst cannot pin the entire team.</p><p>If the ridge is occupied, name a fallback before moving. When the first pair loses cover, say where to regroup. A clear retreat call is more useful than four players shouting directions.</p>`)+
section("Practise the timing",`<p>In a practice match, record the time from the first regroup call to the last player reaching the shed. Repeat with the same route and swap the pairs. Compare how often someone crossed without cover. Aim for fewer exposed crossings before trying to move faster.</p><p>${link("/guides/review","Review the recording →")}</p>`));

page("/guides/rounds","Round resets","Clash Squad","Reset after a lost round",
"A lost 4v4 round can spill into the next one when everyone talks at once. Use the buy phase to make one decision together.",
section("Start with the first separation",`<p>Ask where the first teammate went down and whether anyone could see that angle. “We lost two at the left doorway” gives the team a location. “They’re too good” leaves the next plan unchanged.</p>`)+
section("Make one adjustment",`<p>Suppose both front players rushed through the same doorway while the back pair watched the opposite lane. Next round, send one player to check the door and a second to cover from a different angle. Keep the remaining pair responsible for the flank.</p><p>Before buying, ask who can afford the equipment the plan needs. When resources are limited, choose a shorter route with more cover. Agree on a word for falling back before the round starts.</p>`)+
section("Use a three-part call",`<blockquote>Left doorway · two opponents · holding behind the wall.</blockquote><p>Location first lets teammates turn. The count helps them decide whether to rotate. Your intended action tells them whether you need cover. After the round, check if a teammate could respond to the first contact, even if the team lost again.</p>`));

page("/guides/review","Match review","Team practice","Review a match in ten minutes",
"Choose a single turning point and finish with a drill your team can repeat. You only need a short recording or a few notes.",
section("Minutes 1–3 · Find the decision",`<p>Start at the first lost player and rewind about fifteen seconds. Pause before the fight. Ask each teammate to name the last enemy position they knew and where they expected the next teammate to be. Write down differences before watching the outcome.</p>`)+
section("Minutes 4–7 · Compare viewpoints",`<p>Replay at normal speed with voice chat if everyone agreed to record it. Mark when the threat first became visible, when someone called it and when the team reacted. If a player saw the threat early but the call came late, practise shorter calls. If the call was clear but nobody could help, practise spacing.</p>`)+
section("Minutes 8–10 · Set a test",`<p>Write a single goal for the next three rounds. For example, “Before crossing a doorway, wait for a teammate to say they have the angle.” Count how many times the team followed the plan. Keep the drill if it improves coordination.</p><p>Keep recordings private and remove room keys before sharing. For a possible rule violation use the ${link("/fair-play","private reporting process")}.</p>`));

function results(state,req){
 const matches=(state?.rooms||[]).filter(r=>!r.fee&&!r.announcementOnly&&r.verified&&r.status==="Completed"&&r.winner).sort((a,b)=>b.finished-a.finished);
 if(!matches.length)return section("No verified results yet",`<p>Once a host’s report has been reviewed, the winning slot and player will appear here. Pending matches stay in My tournaments.</p><p>${board}</p>`);
 const total=Math.ceil(matches.length/12);
 const n=Number(new URLSearchParams(req?.url?.split("?")[1]).get("page"));
 const current=Number.isSafeInteger(n)&&n>0?Math.min(n,total):1;
 const users=new Map(state.users.filter(u=>!u.disabled).map(u=>[u.id,u.name]));
 const cards=matches.slice((current-1)*12,current*12).map(r=>{
   const entries=r.players||[],win=entries.find(x=>x.user===r.winner);
   const when=r.finished?new Date(r.finished).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"})+" IST":"Date unavailable";
   return `<article><small>VERIFIED · ${escape(when)}</small><h3>${escape(r.title)}</h3><p>${escape(r.game)} · ${escape(r.mode)}</p><strong>Winner · ${escape(users.get(r.winner)||"Player")}</strong><p>${win?.slot?"Slot "+escape(win.slot)+" · ":""}${entries.length} registered ${entries.length===1?"entry":"entries"}${win?.prize?.coins===50?" · 50 coins":""}</p></article>`;
 }).join("");
 return `<div class="games">${cards}</div><p>${current>1?link("/results?page="+(current-1),"← Newer")+" · ":""}Page ${current} of ${total}${current<total?" · "+link("/results?page="+(current+1),"Older →"):""}</p>`;
}
page("/results","Results","Competition","Tournament results",
"Verified free matches appear here in order of completion. Times are in IST. New free matches show individual registrations.",
(state,req)=>results(state,req)+section("Waiting for a result?",`<p>Check My tournaments for the match status. The host confirms attendance and the winning slot before review. If something looks wrong, include your match title and slot when you ${link("/contact","contact support")}.</p>`));

function footer(){
 return `<footer class="community-links"><nav aria-label="Community pages">${["/about","/contact","/guides","/results","/tournament-rules","/fair-play","/giveaway","/terms","/privacy"].map(p=>link(p)).join(" ")} ${link("/privacy#choices","Cookie settings")}</nav><p>ArenaPass · ${link("/app?browse=support","Contact support")}</p></footer>`;
}
function serve(path,res,state,{tags="",nonce=""}={}){
 if(!Object.hasOwn(pages,path))return false;
 const p=pages[path];
 const body=typeof p.body==="function"?p.body(state,res.req):p.body;
 res.setHeader("Content-Type","text/html; charset=utf-8");
 res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 ${tags}<title>${escape(p.title)} | ArenaPass</title><meta name="description" content="${escape(p.intro)}">
 <link rel="canonical" href="https://cutesysona.shop${path}"><link rel="icon" href="/arena.png"><link rel="stylesheet" href="/portal.css">
 ${path==="/privacy"?`<script nonce="${nonce}" defer src="/preferences.js"></script>`:""}</head>
 <body><header><a href="/"><img width="34" height="34" src="/arena.png" alt="">Arena<span>Pass</span></a><a href="/play-guide">Captain’s guide</a><a href="/app">Sign in ↗</a></header>
 <main class="handbook"><nav aria-label="Breadcrumb"><a href="/">Home</a> / ${path.startsWith("/guides/")?'<a href="/guides">Guides</a> / ':""}${escape(p.label)}</nav>
 <div class="intro"><small>${escape(p.category.toUpperCase())}</small><h1>${escape(p.title)}</h1><p>${escape(p.intro)}</p></div>
 ${body}<p>${link("/guides","All guides")} · ${link("/","Back to ArenaPass")}</p></main>${footer()}</body></html>`);
 return true;
}
module.exports={serve,footer,paths:Object.keys(pages)};
