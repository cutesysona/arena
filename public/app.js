const initialBrowse=new URLSearchParams(location.search).get("browse");
let googleEmail = "";
const $ = (q) => document.querySelector(q),
  app = $("#app"),
  modal = $("#modal");
let data,
  me,
  tab = "Home",
  view = "public",
  filter = "All",
  slide = 0,
  watch = "",
  q = "",
  toastTimer;
const E = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (x) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        x
      ],
  );
const i = (n, c = "") =>
  n === "youtube"
    ? '<svg viewBox="24 24 24 24" fill="none" stroke="currentColor"><rect x="26" y="29" width="20" height="14" rx="4"/><path d="M34 33l5 3-5 3Z"/></svg>'
    : n
      ? `<i data-lucide="${n}" class="${c}"></i>`
      : "";
const icons = () => {
  lucide.createIcons();
  for (const el of document.querySelectorAll("button[data-a]"))
    if (!el.textContent.trim())
      el.setAttribute(
        "aria-label",
        {
          speak: "Voice search",
          prev: "Previous tournament",
          next: "Next tournament",
          menu: "Open navigation",
          bell: "Notifications",
          close: "Close dialog",
        }[el.dataset.a] || el.dataset.a,
      );
};
const btn = (name, a, key = "", cls = "btn", icon = "") =>
  `<button type="button" class="${cls}" data-a="${a}" data-key="${E(key)}">${i(icon)}${name}</button>`;
const go = (label, key, cl = "btn", ic) => btn(label, "nav", key, cl, ic);
const empty = (t) => `<div class="empty">${t}</div>`;
const hint = (t) => `<div class="hint">${t}</div>`;
const panel = (title, html) =>
  `<section class="panel"><h3>${title}</h3>${html}</section>`;
const grid = (content, n = "") => `<div class="grid ${n}">${content}</div>`;
const line = (title, sub, action = "") =>
  `<div class="line between"><div><b>${title}</b><small>${sub}</small></div>${action}</div>`;
const head = (title, sub, action = "") =>
  `<div class="between topline"><div><h1>${title}</h1><p>${sub}</p></div>${action}</div>`;
const section = (name, icon, to, link = "View all") =>
  `<div class="section between"><h2 class="row">${i(icon, name === "Live now" ? "red" : "")}${name}</h2>${to ? go(link + i("arrow-right"), to, "plain") : ""}</div>`;
const stat = (k, v, ic) =>
  `<div class="stat"><div class="between">${k}${i(ic)}</div><b>${v}</b></div>`;
const tag = (t) => `<span class="tag">${t}</span>`;
let passwordFieldId = 0;
const field = (title, key, value = "", type = "text", extra = "required") => {
  const input = `type="${type}" name="${key}" value="${E(value)}" ${extra}`;
  if (type !== "password") return `<label>${title}<input ${input}></label>`;
  const id = "password-field-" + ++passwordFieldId;
  const name = E(title.toLowerCase());
  return `<div class="password-field"><label for="${id}">${title}</label>
    <div class="password-input"><input id="${id}" ${input} spellcheck="false" autocapitalize="none" autocorrect="off">
    <button type="button" class="password-eye" data-a="showPass" data-label="${name}" aria-label="Show ${name}" title="Show ${name}" aria-controls="${id}">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9">
        <path d="M2 12Q6 4.8 12 4.8T22 12Q18 19.2 12 19.2T2 12Z"/><circle cx="12" cy="12" r="3.2"/>
        <path class="eye-slash" d="M3 3L21 21"/>
      </svg>
    </button></div></div>`;
};
const area = (title, key, value = "") =>
  `<label>${title}<textarea name="${key}" required>${E(value)}</textarea></label>`;
const sel = (label, key, items, value) =>
  `<label>${label}<select name="${key}">${items.map((t) => `<option ${value === t ? "selected" : ""}>${E(t)}</option>`).join("")}</select></label>`;
const form = (a, body, title, id = "") =>
  `<form class="stack" data-act="${a}" data-key="${id}">${body}<button class="btn primary">${title}</button></form>`;
const money = (n) =>
  "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const date = (n) =>
  new Date(n).toLocaleString("en-IN", {
    timeZone:"Asia/Kolkata", timeZoneName:"short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
const person = (id) =>
  data.people.find((x) => x.id === id) || { name: "Guest", pic: 68 };
const avatar = (u, c = "") =>
  `<img class="avatar ${c}" src="${u.photo || "/media/a" + (u.pic || 68) + ".jpg"}" alt="">`;
const room = (id) => data.rooms.find((r) => r.id === id),
  stream = (id) => data.streams.find((v) => v.id === id);
const match = (...vals) =>
  vals.join(" ").toLowerCase().includes(q.toLowerCase());
const logo = `<button class="brand" data-a="public" aria-label="ArenaPass home"><svg viewBox="0 0 44 40" fill="#7044ee"><path d="M0 36 19 3h10L10 36zM13 36l6-10h10l-5-9 6-10 14 29z"/></svg><span>Arena<span>Pass</span></span></button>`;
const paths = {
  staff: [
    ["Operations"],
    ["My tasks", "clipboard-list"],
    ["Overview", "layout-dashboard"],
    ["Match review", "trophy"],
    ["Tickets", "mail"],
  ],
  public: [
    ["Discover"],
    ["Home", "house"],
    ["YouTube", "youtube"],
    ["Arena videos", "video"],
    ["Live streams", "radio"],
    ["Tournaments", "trophy"],
    ["Past tournaments", "history"],
    ["Promotions", "megaphone"],
    ["Creators", "users"],
    ["My space"],
    ["Following", "heart"],
    ["My tournaments", "gamepad-2"],
    ["Rewards", "gift"],
    ["Withdrawals", "wallet"],
    ["Creator studio", "panels-top-left"],
    ["Contact", "headphones"],
    ["Profile", "settings"],
    ["History", "history"],
  ],
  owner: [
    ["Management"],
    ["Overview", "layout-dashboard"],
    ["All tournaments", "trophy"],
    ["Past tournaments", "history"],
    ["Match review", "ticket"],
    ["Staff", "users"],
    ["Work board", "clipboard-list"],
    ["Members", "users"],
    ["Verification", "badge-check"],
    ["Arena videos", "video"],
    ["Promotions", "megaphone"],
    ["Broadcasts", "megaphone"],
    ["Administration"],
    ["Channel & links", "youtube"],
    ["Finance", "wallet"],
    ["Payout queue", "credit-card"],
    ["Loyalty ledger", "award"],
    ["Moderation", "messages-square"],
    ["Tickets", "mail"],
    ["Activity log", "history"],
    ["Profile", "settings"],
  ],
  creator: [
    ["Creator studio"],
    ["Overview", "layout-dashboard"],
    ["My rooms", "trophy"],
    ["Past tournaments", "history"],
    ["Tickets", "mail"],
    ["Streaming", "radio"],
    ["VIP passes", "ticket"],
    ["Promotions", "megaphone"],
    ["Revenue", "wallet"],
    ["Rewards", "gift"],
    ["Withdrawals", "credit-card"],
    ["Profile", "settings"],
  ],
};
function toast(s) {
  const e = $("#toast");
  e.textContent = s;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (e.textContent = ""), 3300);
}
function pop(title, body, wide = false) {
  stopExplanation();
  stopNative();
  stopVoice();
  stopLesson();
  if (!body.includes('class="comments"')) watch = "";
  delete modal.dataset.openRoom;
  modal.className = wide ? "wide" : "";
  modal.innerHTML = `<div class="between dialogHead"><h2>${E(title)}</h2>${btn("", "close", "", "circle", "x")}</div><div class="box"><div class="error"></div>${body}</div>`;
  document.getElementById("homeAdvertisement")?.remove();
  modal.showModal();
  modal.scrollTop = 0;
  icons();
}
function close() {
  stopExplanation();
  stopNative();
  stopVoice();
  stopLesson();
  modal.close();
  watch = "";
  modal.innerHTML = "";
}
modal.addEventListener("cancel", (e) => {
  e.preventDefault();
  close();
});
const scopeFor = (v) =>
  v === "staff"
    ? "staff"
    : v === "owner"
      ? "admin"
      : v === "creator"
        ? "creator"
        : "app";
async function api(action = "state", fields = {}, scope = scopeFor(view)) {
  if (["login", "register"].includes(action)) scope = "app";
  const r = await fetch("/api/" + scope, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...fields, action, view: watch }),
  });
  if (action === "backup" && r.ok) {
    const url = URL.createObjectURL(await r.blob()),
      link = document.createElement("a");
    link.href = url;
    link.download = "arena-" + Date.now() + ".sqlite";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    modal.close();
    return;
  }
  const result = await r.json();
  if (result.error) throw Object.assign(Error(result.error), {signupCode:result.signupCode});
  if (["requestReset","finishReset"].includes(action)) return result;
  data = result; data.offset=(result.serverNow||Date.now())-Date.now();
  me = data.me;
  syncLiveAlerts(data);
}
function error(e) {
  const box = modal.open && modal.querySelector("#signupError");
  if (box) {
    box.textContent = e.message;
    if (e.signupCode === "EMAIL_EXISTS") {
      const login = document.createElement("button");
      login.type = "button";
      login.className = "btn primary";
      login.textContent = "Log in";
      login.dataset.a = "login";
      box.append(login);
    }
    box.focus({preventScroll:true});
    box.scrollIntoView({block:"center"});
    return;
  }
  const target = modal.open ? $("#modal .error") : $(".login .error");
  if (target) target.textContent = e.message;
  else toast(e.message);
}
document.addEventListener("input", event => {
  if (event.target.form?.querySelector("#signupError"))
    event.target.form.querySelector("#signupError")?.replaceChildren();
});
function resetDialog(email="",sent=false){
  const pwd='required minlength="12" maxlength="128" autocomplete="new-password"';
  const emailField=field("Account email","email",email,"email",'required maxlength="120" autocomplete="email"'+(sent?' readonly':''));
  pop(sent?"Check your email":"Forgot password?",
    form(sent?"finishReset":"requestReset",
      hint(sent?"If this email belongs to a player or creator, look for an 8-digit code in your inbox or spam folder. It expires in 10 minutes.":"Enter your ArenaPass email to get a password reset code.")+
      emailField+(sent?
        field("Email code","code","","text",'required pattern="[0-9]{8}" inputmode="numeric" maxlength="8" autocomplete="one-time-code"')+
        field("New password · 12+ characters","password","","password",pwd)+
        field("Confirm new password","confirm","","password",pwd):"")+
      '<div id="signupError" role="alert" tabindex="-1"></div>',
      sent?"Reset password":"Send reset code")+
    '<div class="controls recoveryLinks">'+(sent?btn("Change email or resend","forgot","","plain"):"")+btn("Back to login","login","","plain")+'</div>');
}
function auth(register = false, owner = false) {
  const html =
    form(
      register ? "register" : "login",
      (register
        ? (data.google
            ? '<a href="/google" class="btn soft">Verify with Google</a>'
            : "") +
          field("Display name", "name") +
          field(
            "Contact number",
            "mobile",
            "",
            "tel",
            'required pattern="[6-9][0-9]{9}" placeholder="10-digit Indian number"',
          )
        : "") +
        field(
          owner ? "Owner ID" : "Email",
          "email",
          owner ? "owner" : register ? googleEmail : "",
          owner ? "text" : "email",
        ) +
        field(
          "Password",
          "password",
          "",
          "password",
          'required minlength="8"',
        ) +
        (register ? field("Confirm password", "confirm", "", "password") : "") +
        (register
          ? field(
              "Referral code (optional)",
              "ref",
              new URLSearchParams(location.search).get("ref") ||
                sessionStorage.getItem("invite") ||
                "",
              "text",
              "",
            )
          : "") +
        (register
          ? (data.freeLaunch?"":tick(
              "reminders",
              "Email me if my streak is at risk after 7 days",
              false,
            )) + '<div id="signupError" role="alert" tabindex="-1"></div>'
          : owner ? "" : btn("Forgot password?","forgot","","plain")+'<div id="signupError" role="alert" tabindex="-1"></div>'),
      register ? "Create account" : owner ? "Access dashboard" : "Sign in",
    ) +
    (owner
      ? ""
      : `<br>${btn(register ? "Already registered? Sign in" : "New here? Create a new account", register ? "login" : "register", "", "plain")}`);
  if (owner)
    app.innerHTML = `<div class="login">${logo}<button class="circle authTheme" type="button" aria-label="Switch light or dark theme" data-a="lights">◐</button>${panel("Owner sign in", "<p>Private access for ArenaPass administrators.</p>" + html)}<p class="release-note">ArenaPass · v6.1.0</p></div>`;
  else pop(register ? "Join ArenaPass" : "Welcome back", html);
}
async function workspace(v) {
  view = v;
  if (v === "public" || me?.role === v) await api("state", {}, scopeFor(v));
  else await api("state", {}, "app");
  history.replaceState(
    null,
    "",
    v === "staff"
      ? "/staff"
      : v === "owner"
        ? "/admin"
        : v === "creator"
          ? "/creator"
          : "/app",
  );
  navigate(v === "public" ? "Home" : "Overview");
  const pending = sessionStorage.getItem("apTournamentInvite");
  if (v==="public" && me && pending && room(pending)) {
    sessionStorage.removeItem("apTournamentInvite");
    navigate("Tournaments");
    roomDialog(room(pending));
  }
}
function navigate(t) {
  stopSearchMic();
  if (t === "Creator studio") {
    if (!me) return auth();
    if (me.role === "creator") return workspace("creator");
    if (["owner", "staff"].includes(me.role)) return workspace(me.role);
    t = "Apply";
  }
  if (
    [
      "Following",
      "History",
      "My tournaments",
      "Rewards",
      "Withdrawals",
      "Profile",
    ].includes(t) &&
    !me
  )
    return auth();
  q = "";
  filter = ["Contact", "Tickets"].includes(t) ? "Active" : "All";
  tab = t;
  if (t === "History") ytMode = "History";
  if (t === "YouTube") {
    ytLoaded = false;
    ytMode = "Trending"; originalSearch = "";
    ytQuery = "";
    ytItems = [];
    ytNext = "";
  }
  close();
  render();
  scrollTo(0, 0);
}
function whatsapp() {
  const { group, whatsapp } = data.config;
  const link = (url, name) =>
    url
      ? `<a target="_blank" rel="noopener noreferrer" href="${E(url)}">${name}${i("arrow-up-right")}</a>`
      : btn(name + i("arrow-up-right"), "wa", name, "");
  return `<div class="links"><strong class="row">${i("message-circle")} WhatsApp</strong><small>Get tournament updates</small>${link(group, "Join group")}${link(whatsapp, "Follow channel")}</div>`;
}
function unread() {
  const last = Number(
    localStorage.getItem("ap-seen-" + (me?.id || "guest")) || 0,
  );
  return data.notices.some((n) => n.time > last);
}
function render() {
  if (view === "staff" && me?.role !== "staff") {
    app.innerHTML =
      '<div class="login">' +
      logo +
      panel(
        "Staff sign in",
        form(
          "login",
          field("Work email", "email", "", "email") +
            field("Password", "password", "", "password"),
          "Access review desk",
        ),
      ) +
      "</div>";
    return;
  }
  if (view === "owner" && me?.role !== "owner") return auth(false, true);
  if (view === "creator" && me?.role !== "creator") {
    app.innerHTML =
      '<div class="login">' +
      logo +
      panel(
        "Creator access",
        me
          ? hint("You need owner approval to access Creator Studio.") +
              "<br>" +
              btn("Return to member dashboard", "public", "", "btn primary")
          : form(
              "login",
              field("Email", "email", "", "email") +
                field("Password", "password", "", "password"),
              "Sign in as creator",
            ),
      ) +
      "</div>";
    icons();
    return;
  }
  const menu = paths[view].filter(([name])=>!data.freeLaunch || !(["Promotions","Withdrawals","VIP passes","Payout queue"].includes(name)||name==="Rewards"&&me?.role!=="creator"))
    .map(([name, icon]) =>
      icon
        ? go(
            (name === "Revenue"
              ? "Earn"
              : name === "Withdrawals"
                ? "Payments"
                : name) +
              (name === "Live streams"
                ? "<em>" + data.streams.length + "</em>"
                : ""),
            name,
            "nav " + (tab === name ? "on" : ""),
            icon,
          )
        : `<div class="category">${name}</div>`,
    )
    .join("");
  app.innerHTML = `<aside>${logo}${menu}<div class="spacer"></div>${view === "public" ? whatsapp() : btn("Back to site", "public", "", "nav", "arrow-left") + btn("Sign out", "logout", "", "nav", "log-out")}</aside>
 <header><img class="apmark" src="/arena.png" alt="ArenaPass">${btn("", "menu", "", "mob", "menu")}<div class="search">${i("search")}<input id="search" aria-label="Search" placeholder="${view === "public" ? "Search streams, tournaments, creators..." : "Search this workspace"}" value="${E(q)}"><kbd>/</kbd></div>
 <div class="right"></div><button class="circle" type="button" aria-label="Switch light or dark theme" data-a="lights">◐</button>${view === "public" ? btn("Creator Studio", "nav", "Creator studio", "btn soft desktop", "video") : tag(view === "staff" ? "Staff desk" : view === "owner" ? "Owner console" : "Creator Studio")}
 ${data.streak ? go(data.finance.points+" coins", "Rewards", "creditChip") + btn("🔥 " + data.streak.count, "streakInfo", "", "dailyChip") : ""}
 ${btn("", "bell", "", "circle " + (unread() ? "unread" : ""), "bell")}
 ${me ? btn(avatar(me) + "<span>" + E(me.name) + "</span>" + i("chevron-down"), "account", "", "profile row") : btn("Sign in", "login", "", "btn primary", "user")}</header>
 <main><div class="content">${data.manualPayments ? hint("Sandbox · Owner-approved test credits only. No real payments or withdrawals.") : ""}<div id="streakSlot" aria-live="polite"></div><div id="body"></div><footer class="between wrap">ArenaPass · v6.1.0 ${view === "public" ? go("Contact support", "Contact", "plain") : btn("Back to website", "public", "", "plain")}</footer></div></main>${view==="public"||view==="creator"?helpLauncher():""}`;
  body();
  mountHomeAdvertisement();
  if (tab === "Home" && view === "public") setTimeout(homeCampaign, 250);
  if (tab === "YouTube" && !ytLoaded && !ytBusy) loadYT();
}
// Keep the unit outside #body so timed data updates never refresh it.
let homeAdRequested=false;
function mountHomeAdvertisement(){
  const slot=document.head.querySelector('meta[name="arena-home-slot"]')?.content;
  const client=document.head.querySelector('meta[name="google-adsense-account"]')?.content;
  if(homeAdRequested || !slot || !client || view!=="public" || tab!=="Home" || q ||
    location.pathname!=="/app" || location.search || modal.open || !document.querySelector("#body .launch61")) return;
  const block=document.createElement("section");
  block.id="homeAdvertisement";
  block.setAttribute("aria-label","Advertisement");
  block.innerHTML='<small>Advertisement</small><ins class="adsbygoogle" style="display:block" data-ad-format="auto" data-full-width-responsive="true"></ins>';
  const unit=block.querySelector("ins");
  unit.dataset.adClient=client;
  unit.dataset.adSlot=slot;
  document.getElementById("body").after(block);
  requestAnimationFrame(()=>{
    if(!block.isConnected || !unit.offsetWidth || modal.open || homeAdRequested){block.remove();return}
    homeAdRequested=true;
    try{(window.adsbygoogle=window.adsbygoogle||[]).push({})}
    catch{block.remove()}
  });
}
function body() {
  if(q || tab!=="Home" || view!=="public")document.getElementById("homeAdvertisement")?.remove();
  syncWarning();
  $("#body").innerHTML =
    (me &&
    data.mailEnabled &&
    data.streak &&
    !me.googleVerified &&
    !me.emailVerified
      ? line(
          "Verify your account",
          E(me.email) +
            " · Check your inbox and Spam folder for the verification code.",
          btn("Enter code", "emailBox", "", "btn soft"),
        )
      : "") +
    (!q && data.freeLaunch && tab==="Home"?launchBanner(data.channelFeed,data.community):"")+
    (!q && data.freeLaunch && tab==="Overview" && view==="owner"?audiencePanel()+revenue61():"")+
    (q ? searchPage() : page());
  icons();
}
function emailBox() {
  pop(
    "Verify your account",
    hint(
      "Check " +
        E(me.email) +
        " for your six-digit code. It expires in 10 minutes. If you don’t see it in your inbox, please check your Spam or Junk folder.",
    ) +
      form(
        "verifyCode",
        field(
          "Verification code",
          "code",
          "",
          "text",
          'required inputmode="numeric" pattern="[0-9]{6}" maxlength="6"',
        ),
        "Verify email",
      ) +
      btn("Resend code", "sendCode", "", "plain"),
  );
}
function hero() {
  const list = data.rooms.filter((r) => r.status === "Open");
  if (!list.length)
    return `<section class="hero" style="--hero:url(/media/1.webp)"><div><div class="eyebrow">ArenaPass community</div><h1>Find your<br><span>next squad</span></h1><div class="controls">${go("Explore live", "Live streams", "btn primary")}${go("Tournaments", "Tournaments", "btn ghost")}</div></div></section>`;
  slide = (slide + list.length) % list.length;
  const r = list[slide];
  return `<section class="hero" style="--hero:url(/media/${r.art === "board" ? "3" : r.art}.webp)"><div>
 <div class="eyebrow">${i("trophy")} Featured tournament</div>
 <h1>${E(r.game)}<br><span>${E(r.title)}</span></h1>
 <div class="meta wrap"><span>${i("calendar-days")}${date(r.date)}</span><span>${i("users")}${r.cap} players</span><span>${i("ticket")}${r.fee ? "Paid · " + money(r.fee) + (r.announcementOnly ? " · Booking not open" : "") : closed(r) && r.verified && !r.winner ? "Free · No prize" : "Free entry"}</span></div>
 <div class="row wrap">${btn((r.joined ? "Registered" : bookingState(r).open ? (r.fee ? "Book test slot" : "Book free slot") : "View event") + i("arrow-right"), "room", r.id, "btn primary") || ""}${go("All tournaments", "Tournaments", "btn ghost")}</div></div>
 <div class="dots">${list
   .slice(0, 6)
   .map((x, j) =>
     btn(
       "<span hidden>Slide " + (j + 1) + "</span>",
       "slide",
       j,
       j === slide ? "active" : "",
     ),
   )
   .join(
     "",
   )}</div><div class="arrows">${btn("", "prev", "", "circle", "chevron-left")}${btn("", "next", "", "circle", "chevron-right")}</div></section>`;
}
function photo(v) {
  return v.art === "board"
    ? `<span class="board">${E(v.game)}</span>`
    : `<img class="gameplay" alt="" src="/media/${v.art}.webp">`;
}
function streamCard(v) {
  const u = person(v.host);
  return `<button class="card" data-a="watch" data-key="${v.id}"><span class="shot">${v.sample ? photo(v) : `<img src="https://i.ytimg.com/vi/${v.video}/hqdefault.jpg" alt="">`}<span class="live">${v.sample ? "DEMO LIVE" : "LIVE"}</span><span class="views">${i("eye")}${v.viewers.toLocaleString("en-IN")}</span><span class="play">${i("play")}</span></span>
 <div class="detail pad">${avatar(u)}<div><h3>${E(v.title)}</h3><span class="by">${E(u.name)}${["creator", "owner"].includes(u.role) ? i("badge-check", "verified") : ""}<i></i>${E(v.game)}</span></div></div></button>`;
}
function roomCard(r, manage = false) {
  return `<button data-a="${manage ? "manage" : "room"}" data-key="${r.id}" class="card ${closed(r) ? "past" : ""}"><span class="shot">${photo(r)}<span class="status">${r.host === "host" ? "Official" : "Creator room"}</span><span class="views">${r.fee ? "Paid · " + money(r.fee) : closed(r) && r.verified && !r.winner ? "Free · No prize" : "Free entry"}</span></span>
 <div class="pad"><div class="between"><h3>${E(r.title)}</h3>${tag(closed(r) ? "Closed" : r.joined ? "Joined" : r.announcementOnly ? "Announced" : r.status)}</div><p>${E(r.game)} · ${E(r.mode)}</p><div class="between"><small>${date(r.date)}</small><small>${r.size > 1 ? r.count / r.size + "/" + r.cap / r.size + " teams" : r.count + "/" + r.cap + " players"}</small></div><div class="progress"><div style="width:${(100 * r.count) / r.cap}%"></div></div></div></button>`;
}
const follows = (c) => me?.follows?.includes(c.id);
function membershipButton(id) {
  if(data.freeLaunch)return tag("Membership · Coming soon");
  if (person(id).demonetized) return tag("Support paused");
  const active = data.memberships?.some(
    (m) => m.user === me?.id && m.creator === id && m.until > Date.now(),
  );
  return ["owner", "creator"].includes(person(id).role)
    ? (active ? tag("Member") : "") +
        btn("Membership · Superchat", "supportHost", id, "btn soft")
    : "";
}
function creatorCard(c) {
  return `<div class="panel"><div class="row">${avatar(c)}<div><b>${E(c.name)} ${c.role === "creator" ? i("badge-check", "verified") : ""} ${c.loyal ? tag("Loyalty") : ""}</b><br><small>${E(c.bio || "")}<br>${c.followers} followers · ArenaPass</small></div></div><br><div class="controls">${btn("View channel", "creator", c.id)}${c.id === me?.id ? "" : btn(follows(c) ? "Following" : "Follow", "follow", c.id, "btn soft")}${me && c.id !== me.id && ["owner", "creator"].includes(c.role) ? supportForms(c) : ""}</div></div>`;
}
function videos() {
  const { channel, videos } = data.config;
  if (!channel)
    return videos.length
      ? grid(
          videos
            .map((x) =>
              ytCard({
                id: x.video,
                title: x.title,
                channel: "ArenaPass",
                kind: x.kind,
              }),
            )
            .join(""),
        )
      : empty(
          "The official channel has not been linked yet. Public uploads will appear here.",
        );
  return (
    panel(
      "Official uploads",
      `<iframe class="video" style="max-width:860px" src="https://www.youtube-nocookie.com/embed/videoseries?list=UU${channel.slice(2)}" title="YouTube channel uploads" allow="encrypted-media; fullscreen; picture-in-picture"></iframe><p>Public channel · ${channel}</p>`,
    ) +
    (videos.length
      ? section("Selected videos", "youtube") +
        grid(
          videos
            .filter((v) => match(v.title))
            .map(
              (v) =>
                `<button data-a="video" data-key="${v.video}" class="card"><span class="shot"><img alt="" src="https://i.ytimg.com/vi/${v.video}/hqdefault.jpg"><span class="play">${i("play")}</span></span><div class="pad"><h3>${E(v.title)}</h3></div></button>`,
            )
            .join(""),
        )
      : "")
  );
}
function searchPage() {
  const results = [
    ...data.streams
      .filter((v) => match(v.title, v.game, person(v.host).name))
      .map(streamCard),
    ...data.rooms
      .filter((r) => match(r.title, r.game, person(r.host).name))
      .map((r) =>
        roomCard(
          r,
          view === "owner" || (view === "creator" && r.host === me.id),
        ),
      ),
    ...data.people
      .filter((c) => c.role === "creator" && match(c.name))
      .map(creatorCard),
  ];
  return (
    head("Search results", E(q)) +
    grid(
      results.join("") ||
        empty("No matching streams, tournaments or creators."),
    ) +
    (data.config.videos.some((v) => match(v.title)) ? videos() : "") +
    (view === "owner" ? members() : "")
  );
}
const choices = (items) =>
  `<div class="tabs">${items.map((x) => btn(E(x), "filter", x, "btn " + (filter === x ? "primary" : ""))).join("")}</div>`;
const create = () => btn("New tournament", "create", "", "btn primary", "plus");
const mine = () =>
  data.rooms.filter((r) => view === "owner" || r.host === me?.id);
function personalFilters(r){
  const p=r.registration, labels=["All","Registered",r.status,r.game,r.fee?"Paid":"Free"];
  if(r.status==="Open"&&r.date>Date.now())labels.push("Upcoming");
  if(r.status==="Completed"){
    if(!r.verified&&!p.dq)labels.push("Results pending");
    if(r.verified&&p.place)labels.push(p.place===1?"Won":"Lost");
    if(!r.verified&&!p.dq&&(p.proof?.rank===1||p.proof?.kills>0))labels.push("Prize pending");
    if(p.prize?.coins||p.prize?.paise)labels.push("Reward credited");
  }
  return labels;
}
function personalMatches(){
 const list=data.rooms.filter(r=>r.joined&&r.registration);
 const rows=list.filter(r=>personalFilters(r).includes(filter)&&match(r.game,r.title,r.mode));
 return head("My tournaments",list.length+" registrations · Your matches and results",go("Find a match","Tournaments"))+
 choices(["All","Upcoming","Registered","Live","Completed","Results pending","Won","Lost","Cancelled","Prize pending","Reward credited","Free",...new Set(list.map(r=>r.game))])+
 grid(rows.map(r=>{
   const p=r.registration;
   const reward=p.prize?.coins?p.prize.coins+" coins":p.prize?.paise?money(p.prize.paise/100)+" simulated":"";
   return '<div>'+roomCard(r)+line("Slot #"+p.slot,p.dq?"Disqualified":p.place?"In-game position #"+p.place:r.status==="Completed"&&!r.verified?(p.proof?"Review pending":r.needsProof?"Upload your screenshot":"Awaiting review"):E(r.status),reward?tag(reward):"")+"</div>";
 }).join("")||empty(list.length?"No matches for this filter. Select All or clear search.":"Book a slot to see it here."));
}
function page() {
  if(data.freeLaunch && tab==="Revenue" && view==="creator")return creatorSummary();
  if(data.freeLaunch&&["Withdrawals","Finance","Payout queue","Revenue","Promotions","VIP passes"].includes(tab))return upcoming61();
  const special = newPage();
  if (special !== undefined) return special;
  const creators = data.people.filter((c) => c.role === "creator"),
    rooms = data.rooms.filter((r) => !closed(r)),
    streams = data.streams;
  switch (tab) {
    case "Home":
      return (
        hero() +
        communityFeed() +
        adStrip() +
        (data.rooms.some((r) => r.status === "Live")
          ? section("Live tournaments", "trophy", "Tournaments") +
            grid(
              data.rooms
                .filter((r) => r.status === "Live")
                .map((r) => roomCard(r))
                .join(""),
            )
          : "") +
        section("Live now", "radio", "Live streams") +
        grid(
          streams.slice(0, 3).map(streamCard).join("") ||
            empty("No live streams right now."),
        ) +
        section("Upcoming tournaments", "trophy", "Tournaments") +
        grid(
          rooms
            .filter((r) => r.status === "Open")
            .slice(0, 3)
            .map((r) => roomCard(r))
            .join("") || empty("No open rooms."),
        ) +
        section("Featured creators", "users", "Creators") +
        grid(creators.slice(0, 3).map(creatorCard).join("")) +
        section("From YouTube", "youtube", "YouTube") +
        videos()
      );
    case "History":
      return (
        head("Watch history", "Videos you opened on ArenaPass") + ytContent()
      );
    case "YouTube":
      return youtubePage();
    case "Withdrawals":
      return walletPage();
    case "Payout queue":
      return queuePage();
    case "Loyalty ledger":
      return (
        head(
          "Loyalty ledger",
          "Review member and creator point balances and activity.",
        ) +
        grid(
          panel(
            "Balances",
            data.finance.accounts
              .map((a) => line(E(a.name), a.role, tag(a.points + " pts")))
              .join(""),
          ) +
            panel(
              "Recent transactions",
              data.finance.pointLedger
                .map((x) =>
                  line(
                    E(person(x.user).name) + " · " + E(x.reason),
                    date(x.time),
                    tag((x.delta > 0 ? "+" : "") + x.delta + " pts"),
                  ),
                )
                .join("") || empty("No point transactions"),
            ),
          "two",
        )
      );
    case "Live streams":
      return (
        head(
          "Live streams",
          "Watch and chat with the community. Share a public broadcast or join a channel.",
          streamButton(),
        ) +
        choices(["All", ...new Set(streams.map((v) => v.game))]) +
        grid(
          streams
            .filter((v) => filter === "All" || v.game === filter)
            .map(streamCard)
            .join("") || empty("No active streams."),
        )
      );
    case "My tournaments": return personalMatches();
    case "Tournaments":
    case "All tournaments":
    case "My rooms":
      return (
        head(
          tab,
          "Browse match details, player slots and rules.",
          view !== "public" ? create() : "",
        ) +
        (view !== "public" && data.drafts.length
          ? panel(
              "Previous drafts · ready to publish",
              data.drafts
                .map((d) =>
                  line(
                    E(d.title) + " · " + money(d.fee) + " per player",
                    E(d.game) +
                      " · " +
                      E(d.mode) +
                      " · " +
                      date(d.date) +
                      " · " +
                      E(person(d.host).name),
                    d.host === me.id
                      ? btn("Review & publish", "editDraft", d.id)
                      : tag("Private"),
                  ),
                )
                .join(""),
            )
          : "") +
        choices([
          "All",
          "Open",
          "Live",
          "Free",
          "Official",
          "Creator",
          ...new Set(rooms.map((r) => r.game)),
        ]) +
        grid(
          (view === "public" ? rooms : mine().filter((r) => !closed(r)))
            .filter(
              (r) =>
                (tab !== "My tournaments" || r.joined) &&
                [
                  "All",
                  r.game,
                  r.status,
                  r.fee ? "Paid" : "Free",
                  r.host === "host" ? "Official" : "Creator",
                ].includes(filter),
            )
            .map((r) => roomCard(r, view !== "public"))
            .join("") || empty("No matches here yet."),
        )
      );
    case "Creators":
    case "Following":
      return (
        head(
          tab,
          tab === "Following"
            ? (me.follows || []).length + " channels followed"
            : "Follow hosts here to build your personal feed.",
          go(
            me?.role === "creator" ? "My studio" : "Become a creator",
            "Creator studio",
            "btn primary",
          ),
        ) +
        grid(
          (tab === "Following" ? data.people : creators)
            .filter((c) => tab === "Creators" || follows(c))
            .map(creatorCard)
            .join("") || empty("Follow a creator to see their channel here."),
        ) +
        (tab === "Following" ? communityFeed(true) : "") +
        section("Streams", "radio") +
        grid(
          streams
            .filter((v) => tab === "Creators" || follows(person(v.host)))
            .map(streamCard)
            .join("") || empty("No streams from your creators yet."),
        )
      );
    case "Rewards":
      return pointsPage();
    case "Profile":
      return (
        head("Profile", "Your ArenaPass account") +
        grid(
          panel(
            "Account details",
            line(
              E(me.name),
              E(me.email) +
                " · " +
                me.role +
                (me.googleVerified
                  ? " · Google verified"
                  : me.emailVerified
                    ? " · Email verified"
                    : ""),
            ) +
              line(
                "Share channel",
                E(location.origin + "/channel/" + me.id),
                btn("Copy", "channelLink"),
              ) +
              meter(me.loyal ? "Loyalty ✓" : "Loyalty", me.active, 30) +
              (data.memberships || [])
                .filter((m) => m.user === me.id)
                .map((m) =>
                  line(
                    "Membership · " + E(person(m.creator).name),
                    "Ends " + date(m.until),
                    tag(m.until > Date.now() ? "Active" : "Expired"),
                  ),
                )
                .join("") +
              form(
                "profile",
                field("Display name", "name", me.name) +
                  field(
                    "Public bio",
                    "bio",
                    me.bio,
                    "text",
                    'maxlength="160"',
                  ) +
                  avatarPicker() +
                  field("Mobile (optional)", "mobile", me.mobile, "tel", ""),
                "Save profile",
              ),
          ) +
            panel(
              "Change password",
              form(
                "password",
                field("Current password", "current", "", "password") +
                  field(
                    "New password · minimum 12 characters",
                    "password",
                    "",
                    "password",
                    'required minlength="12"',
                  ),
                "Update password",
              ),
            ),
          "two",
        )
      );
    default:
      return management();
  }
}
function ledger(rows) {
  return (
    rows
      .map((t) =>
        line(
          (t.sample ? "Sample · " : "") +
            t.type +
            " · " +
            E(person(t.user).name),
          date(t.time) +
            (t.creator
              ? " · " + E(person(t.creator).name) + " share " + money(t.share)
              : ""),
          tag(money(t.amount)),
        ),
      )
      .join("") || empty("No records yet.")
  );
}
function members() {
  return panel(
    "Accounts",
    data.users
      .filter((u) => match(u.name, u.email, u.id, u.mobile))
      .map((u) =>
        line(
          E(u.name) + " " + (u.online ? tag("Online") : ""),
          E(u.email) + " · " + u.role,
          `<div class="controls">${btn("View", "member", u.id)}${["member", "creator"].includes(u.role) ? btn(u.demonetized ? "Restore monetization" : "Demonetize", u.demonetized ? "restoreMoney" : "stopMoney", u.id) : ""}${u.role === "creator" ? btn("Unverify", "revoke", u.id) : ""}</div>`,
        ),
      )
      .join("") || empty("No matching accounts."),
  );
}
function logList() {
  return (
    data.logs
      .map((t) => line(E(t.name) + " · " + E(t.what), date(t.time)))
      .join("") || empty("No activity yet.")
  );
}
function review(only) {
  return (
    data.users
      .filter((u) => (only ? u.id === only : u.status || u.role === "creator"))
      .sort(
        (a, b) =>
          Number(b.status === "Pending") - Number(a.status === "Pending") ||
          Number(!!a.sample) - Number(!!b.sample),
      )
      .map((u) =>
        line(
          E(u.name) + " · " + E(u.status || "Approved"),
          E(u.subs) +
            " subscribers · " +
            E(u.mobile) +
            " · " +
            E(u.email) +
            "<br>" +
            (u.channel
              ? '<a class="plain" target="_blank" rel="noopener" href="' +
                E(u.channel) +
                '">Check channel ↗</a>'
              : "Channel unavailable") +
            (u.promo
              ? '<br><a class="plain" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=' +
                u.promo +
                '">Check promotion ↗</a>'
              : "") +
            " · " +
            u.recent +
            " new followers · " +
            u.views +
            " views",
          `<div class="controls">${u.status === "Pending" ? btn("Approve", "approve", u.id, "btn primary") + btn("Reject", "reject", u.id) : u.role === "creator" ? btn("Revoke", "revoke", u.id) : ""}</div>`,
        ),
      )
      .join("") || empty("No applications.")
  );
}
function management() {
  const owner = view === "owner",
    rooms = mine(),
    streams = data.streams.filter((v) => owner || v.host === me.id);
  const creatorLedger = data.ledger.filter(
    (t) => t.creator === me.id && !t.sample,
  );
  const earnings = creatorLedger.reduce((n, t) => n + t.share, 0);
  const total = rooms.reduce((n, r) => n + r.count, 0);
  const { channel, group, whatsapp, videos } = data.config;
  const passes = data.passes.filter((x) => x.month === data.month);
  const h = () => head(tab, owner ? "Owner console" : "Creator Studio");
  switch (tab) {
    case "Overview": {
      const values = Array.from({ length: 7 }, (_, k) =>
        data.ledger
          .filter(
            (t) =>
              t.time > Date.now() - (7 - k) * 864e5 &&
              t.time <= Date.now() - (6 - k) * 864e5,
          )
          .reduce((n, t) => n + (owner ? t.amount : t.share), 0),
      );
      return (
        head(
          owner ? "Owner dashboard" : "Welcome back, " + E(me.name),
          owner
            ? "Manage the community and your official channel."
            : "Verified creator · " + E(me.code),
          create(),
        ) +
        (owner && data.system
          ? `<section class="server49"><div><b>Free launch</b><small>${E(data.system.gateway)}</small>${go("AdSense report", "Finance", "btn soft")}</div><div><b>Account storage</b><small>${E(data.system.path)} · ${data.system.protectedDB ? "Startup guard on" : "Startup guard off"}</small><small>${data.system.storage === "postgres" ? "Saved to PostgreSQL. Download backups regularly." : "Check the persistent disk mount in Render."}</small></div>${btn("Back up accounts", "backupDB")}</section>`
          : "") +
        (owner && !channel
          ? `<div class="hint between wrap">Connect your YouTube channel to make public uploads available.${go("Link channel", "Channel & links", "btn primary", "youtube")}</div><br>`
          : "") +
        grid(
          (owner
            ? stat("Accounts", data.users.length, "users") +
              stat(
                "Online now",
                data.users.filter((u) => u.online).length,
                "activity",
              )
            : stat("Followers", person(me.id).followers, "heart") +
              stat("Coins",data.finance.points,"award")) +
            stat("Tournaments", rooms.length, "trophy") +
            stat(
              "Live viewers",
              streams.reduce((n, v) => n + v.viewers, 0).toLocaleString(),
              "radio",
            ),
          "four",
        ) +
        (owner
          ? line(
              "Operations",
              data.tickets.filter((t) => t.status !== "Resolved").length +
                " active tickets · " +
                rooms.filter((x) => x.finished && !x.verified).length +
                " match reviews",
              go("Review", "Match review"),
            )
          : line(
              me.loyal ? "Loyalty ✓" : "Loyalty progress",
              me.active + " / 30 active days",
              go("Earn", "Revenue"),
            )) +
        section("Performance", "chart-no-axes-combined") +
        grid(
          panel(
            "Community activity",line("Active in 30 days",data.community.active+" players")+line("Room slots taken",String(total)),
          ) +
            panel(
              "Quick actions",
              owner
                ? line(
                    "Creator requests",
                    data.users.filter((u) => u.status === "Pending").length +
                      " pending",
                    go("Review", "Verification"),
                  ) +
                    line(
                      "YouTube & WhatsApp",
                      "Public links",
                      go("Manage", "Channel & links"),
                    ) +
                    line(
                      "Community updates",
                      "Send an announcement",
                      go("Publish", "Broadcasts"),
                    )
                : line(
                    "Live stream",
                    "Share a public broadcast",
                    go("Manage", "Streaming"),
                  ) +
                    line("Free tournaments","Room ID, password and results",go("Manage","My rooms"))+
                    line(
                      "Creator activity",
                      "Live audience and creator coins",
                      go("View", "Revenue"),
                    ),
            ),
          "two",
        ) +
        section(
          "Manage tournaments",
          "trophy",
          owner ? "All tournaments" : "My rooms",
        ) +
        grid(
          rooms
            .filter((r) => !closed(r))
            .slice(0, 3)
            .map((r) => roomCard(r, true))
            .join("") || empty("Create your first event."),
        )
      );
    }
    case "Members":
      return h() + members();
    case "Verification":
      return (
        h() +
        panel(
          "Creator requests",
          hint(
            "Check the channel, website link, audience and contact details manually before approving. Owners do not need this review.",
          ) +
            line(
              "Pending applications",
              "Open both links and verify the public evidence.",
              tag(data.users.filter((u) => u.status === "Pending").length),
            ) +
            review(),
        )
      );
    case "Activity log":
      return h() + panel("Account and management actions", logList());
    case "Channel & links":
      return (
        h() +
        grid(
          panel(
            "Public links",
            form(
              "settings",
              field(
                "YouTube channel ID · UC + 22 characters",
                "channel",
                channel,
                "text",
                'placeholder="UC…"',
              ) +
                field(
                  "WhatsApp group invite",
                  "group",
                  group,
                  "url",
                  'placeholder="https://chat.whatsapp.com/…"',
                ) +
                field(
                  "WhatsApp channel URL",
                  "whatsapp",
                  whatsapp,
                  "url",
                  'placeholder="https://whatsapp.com/channel/…"',
                ) +
                hint(
                  "Changing or clearing the channel removes your selected videos and official broadcast. Never enter a Google password.",
                ),
              "Save links",
            ),
          ) +
            panel(
              "Feature a public video",
              channel
                ? form(
                    "publish",
                    field("Title", "title") +
                      field("Video from your channel", "url", "", "url"),
                    "Publish video",
                  ) +
                    videos
                      .map((v) =>
                        line(
                          E(v.title),
                          v.video,
                          btn("Remove", "unpublish", v.id),
                        ),
                      )
                      .join("")
                : empty("Link the channel first."),
            ),
          "two",
        )
      );
    case "Broadcasts":
    case "Streaming":
      return (
        h() + liveGuide() +
        grid(
          panel(
            "Stream on ArenaPass",
            form(
              "stream",
              field("Stream title", "title") +
                sel("Game", "game", Object.keys(data.games)) +
                field("Public YouTube Live URL", "url", "", "url") +
                sel("Video format", "format", ["Landscape", "Portrait"]) +
                hint(
                  "Go live on your approved YouTube channel first. Publishing replaces your current listing and displays the same video here with separate chat.",
                ),
              "Go live & notify everyone",
            ),
          ) +
            panel(
              owner ? "Community announcements" : "Channel performance",
              owner
                ? form(
                    "notice",
                    area("Message for everyone", "message"),
                    "Send notification",
                  ) +
                    data.notices
                      .slice(0, 3)
                      .map((t) => line(E(t.message), date(t.time)))
                      .join("")
                : line("Followers", person(me.id).followers) +
                    line("Stream viewers", streams[0]?.viewers || 0) +
                    line("Promo code", E(me.code)),
            ),
          "two",
        ) +
        section("Current streams", "radio") +
        panel(
          "Live listings",
          streams
            .map((v) =>
              line(
                E(v.title),
                E(person(v.host).name),
                btn("Watch & chat", "watch", v.id) +
                  btn("End stream", "end", v.id),
              ),
            )
            .join("") || empty("No streams."),
        )
      );
    case "Moderation":
      return (
        h() +
        panel(
          "ArenaPass chat",
          data.chat
            .map((c) =>
              line(
                E(person(c.user).name),
                E(c.message),
                btn("Remove", "remove", c.id),
              ),
            )
            .join("") || empty("No messages."),
        )
      );
  }
}
function createRoom() {
  const active = view === "creator" && mine().find((r) => !closed(r));
  if (active)
    return pop(
      "One active tournament",
      line(
        E(active.title),
        "Set the status to Completed or Cancelled, then select Update match. You can create the next room immediately.",
        btn("Manage", "manage", active.id, "btn primary"),
      ),
    );
  const starts = [5,10,20,30,60,120,180,240,300];
  if(data.freeLaunch){
    pop("New free tournament",form("create",
      '<label>Start in<select name="startIn">'+starts.map(n=>'<option value="'+n+'">'+(n<60?n+' minutes':n/60+' hr')+'</option>').join("")+'</select></label>'+
      sel("Game","game",Object.keys(data.games))+'<div id="mode"></div>'+
      field("Players","cap",48,"number")+
      '<input type="hidden" name="fee" value="0"><input type="hidden" name="entry" value="Free">'+
      hint("₹0 entry · Each player joins individually. Share the room ID and password before the timer ends or the match will be cancelled."),
      "Create free match"));
    return updateModes();
  }
  pop(
    "Create tournament",
    form(
      "create",
      field("Tournament name", "title") +
        sel("Game", "game", Object.keys(data.games)) +
        '<div id="mode"></div>' +
        grid(
          field("Players", "cap", 48, "number") +
            '<label>Match starts in<select name="startIn">' +
            starts.map(n=>'<option value="'+n+'"'+(n===60?' selected':'')+'>'+(n<60?n+' minutes':n/60+' hour'+(n===60?'':'s'))+'</option>').join("")+
            '</select><small>Maximum 5 hours from publishing.</small></label>',
          "two",
        ) +
        sel("Entry", "entry", data.freeLaunch || me.demonetized ? ["Free"] : ["Free", "Paid"]) +
        '<div hidden id="fee">' +
        field(
          "Entry per player · ₹",
          "fee",
          0,
          "number",
          'max="10000" step="1"',
        ) +
        (view==="owner" && data.tournamentTest ?
          sel("Prize format","prizeFormat",["Performance","Podium"])+
          '<div id="podiumFields" hidden>'+hint("Divide 70% of booked entry credits by placement. Shares must total 100%. Unfilled places remain unallocated.")+
          ["first","second","third"].map((k,i)=>field("Position #"+(i+1)+" share (%)",k+"Pct",[60,30,10][i],"number",'min="0" max="100"')).join("")+'</div>':"")+
        hint(
          data.tournamentTest
            ? "Test event only. Players book with approved test credits. No real money."
            : "Your event will be published publicly. Paid registration is not open until an approved e-sports payment flow is available. No money will be collected.",
        ) +
        "</div>" +
        hint("Add room ID and password later in Manage tournament. Players cannot see them until you publish room access.") +
        area("Rules", "rules", "Fair play. Join with your registered game ID."),
      "Publish tournament",
    ),
  );
  updateModes();
}
function updateModes() {
  const g = $("#modal [name=game]").value;
  $("#mode").innerHTML = sel(
    "Format",
    "mode",
    data.games[g].map((m) => m[0]),
  );
  capacity();
}
function capacity() {
  let [, n, t] =
    data.games[$("#modal [name=game]").value][
      $("#modal [name=mode]").selectedIndex
    ];
  Object.assign($("[name=cap]"), {
    value: n - (n % t),
    min: 2 * t,
    step: t,
    max: n,
  });
  $("#mode small")?.remove();
  $("#mode").insertAdjacentHTML(
    "beforeend",
    "<small>" +
      n +
      " players · " +
      n / t +
      " teams of " +
      t +
      " · Mobile only</small>",
  );
}
const player = (id) =>
  !/^[\w-]{11}$/.test(id || "")
    ? hint("This video is unavailable.")
    : `<iframe class="video" referrerpolicy="strict-origin-when-cross-origin" title="YouTube video" allowfullscreen allow="encrypted-media; picture-in-picture; fullscreen" src="https://www.youtube-nocookie.com/embed/${id}?playsinline=1"></iframe><a class="plain" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Open on YouTube ↗</a>`;
function watchNow(v) {
  if (!v) return toast("Stream has ended");

  watch = v.id;
  if (me && view !== "staff")
    api("visit", { id: v.id })
      .then(() => api("history", { video: v.video }))
      .catch(error);
  const c = person(v.host),
    r = data.rooms.find((t) => t.host === v.host && t.status === "Open");
  pop(
    v.title,
    `<div class="watch"><div><div class="controls watchbar">${btn("Portrait", "orientation")}${btn("Theater", "cinema")}${btn("Reload", "reload")}</div>${player(v.video)}${line(E(c.name), '<span id="count">' + v.viewers + "</span> watching on ArenaPass", c.id === me?.id ? btn("Stop live", "end", v.id, "btn primary") : btn(follows(c) ? "Following" : "Follow", "follow", c.id, "btn soft"))}${me && c.id !== me.id && ["owner", "creator"].includes(c.role) ? supportForms(c) : ""}${r ? line(E(r.title), E(r.game), btn("Register", "room", r.id)) : ""}${v.sample ? hint("Recorded clip") : ""}</div><div class="stack"><div class="between"><h3>Live chat</h3><span id="modeChat"></span></div><div id="pinned"></div><div class="comments"></div>${me ? form("chat", field("ArenaPass only", "message", "", "text", 'required maxlength="240" placeholder="Send a message"'), "Send", v.id) : btn("Sign in to chat", "login", "", "btn primary")}</div></div>`,
    true,
  );
  if (v.format === "Portrait") {
    $("#modal").classList.add("portrait");
    $("[data-a=orientation]").textContent = "Landscape";
  }
  refreshChat();
}
function refreshChat() {
  if (!watch || !$(".comments")) return;
  const v = stream(watch);
  if (!v) {
    close();
    render();
    return;
  }
  $("#count").textContent = v.viewers;
  const can = v.host === me?.id || me?.role === "owner";
  $("#modeChat").innerHTML = can
    ? btn(v.limited ? "Followers only" : "Everyone", "chatMode", "", "btn soft")
    : tag(v.limited ? "Followers only" : "Everyone");
  if (can || v.mods?.includes(me?.id))
    $("#modeChat").innerHTML += btn("Manage", "modList", "", "plain");
  const pin = data.chat.find((x) => x.id === v.pin);
  $("#pinned").innerHTML = pin
    ? hint("Pinned · " + E(person(pin.user).name) + " — " + E(pin.message))
    : "";

  const el = $(".comments"),
    html =
      data.chat
        .filter((c) => c.stream === watch)
        .map((c) => chatLine(v, c, can))
        .join("") || "<small>Start the conversation.</small>";
  if (el.dataset.cache !== html) {
    el.dataset.cache = html;
    el.innerHTML = html;
    el.scrollTop = el.scrollHeight;
  }
}
function done(msg = "Saved") {
  close();
  render();
  toast(msg);
}
document.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (e.target.id === "yt-search") {
    ytQuery = correctedSearch(new FormData(e.target).get("q").trim());
    if (!["Live", "Videos", "Shorts", "Channel"].includes(ytMode))
      ytMode = "Search";
    ytLoaded = false;
    body();
    return loadYT();
  }
  const f = e.target,
    a = f.dataset.act,
    b = Object.fromEntries(new FormData(f));
  if(a==="report")b.attended=new FormData(f).getAll("attended");
  if (f.dataset.key) b.id = f.dataset.key;
  if (a === "decision") b.status = f.dataset.status;
  if (a === "withdraw" && !confirm("Submit this demo withdrawal request?"))
    return;
  if (a === "register" && b.password !== b.confirm)
    return error(new Error("Passwords do not match"));
  if (["join", "chat"].includes(a) && !me) return auth();
  if (
    a === "manage" &&
    b.status === "Completed" &&
    !confirm("Close registration and start the result window?")
  )
    return;
  if (a === "create" && b.date) b.date = new Date(b.date).toISOString();
  if (
    a === "settings" &&
    data.config.channel &&
    b.channel !== data.config.channel &&
    !confirm("Clear official videos and replace channel?")
  )
    return;
  const act = a === "chat" && b.amount && b.amount !== "Off" ? "tip" : a;
  if (a === "playerInfo") return checkout(b);
  if (a === "join" && !room(b.id)?.quickFree) Object.assign(b, draft);
  const submit = f.querySelector("button:not([type=button])");
  submit.disabled = true;
  try {
    if (a === "profile" && f.querySelector("#photo")?.files[0])
      b.photo = await squarePhoto(f.querySelector("#photo").files[0]);
    if (b.file instanceof File) {
      if (mic?.state === "recording")
        throw Error("Stop recording before sending");
      b.file = b.file.size ? await resize(b.file) : voice;
    }
    if (
      ["membership", "tip"].includes(act) &&
      !confirm("Spend ₹" + b.amount + " in test credits? No real payment.")
    )
      return;
    if (a === "requestReset" || a === "finishReset") {
      await api(a,b,"app");
      if(!f.isConnected)return;
      if(a==="requestReset")return resetDialog(b.email,true);
      auth();
      modal.querySelector('[name=email]').value=b.email;
      modal.querySelector("form").insertAdjacentHTML("afterbegin",hint("Password changed. Sign in with your new password."));
      return;
    }
    await api(act, b);
    if (a === "fundRequest")
      return done("Request submitted. Waiting for owner approval.");
    if (a === "membership" || a === "tip") {
      if (watch && $(".comments")) {
        refreshChat();
        f.reset();
        toast("Support sent");
        return;
      }
      return done("Support sent");
    }
    if (a === "campaign") return done("Request sent for review. No charge.");
    if (a === "roomChat") return openTalk(b.id);
    if (a === "reply") {
      filter = "Active";
      render();
      return thread(b.id);
    }
    if (a === "join") {
      draft = {};
      render();
      return roomDialog(room(b.id));
    }
    if (a === "saveRoomAccess" || a === "releaseRoomAccess") {
      render();
      roomDialog(room(b.id), true);
      return toast(room(b.id)?.quickFree?"Room shared with registered players":a === "saveRoomAccess" ? "Room details saved" : "Room access published. Registered players notified.");
    }
    if (a === "manage" || a === "report" || a === "proof") {
      render();
      return roomDialog(room(b.id), a !== "proof");
    }
    if (a === "register") sessionStorage.removeItem("invite");
    if (a === "register" && data.mailEnabled && !me.googleVerified) {
      await workspace("public");
      return emailBox();
    }
    if (a === "login" || a === "register")
      return workspace(
        me.role === "staff"
          ? "staff"
          : me.role === "owner"
            ? "owner"
            : me.role === "creator"
              ? "creator"
              : "public",
      );
    if (a === "chat") {
      f.reset();
      refreshChat();
      return;
    }
    if (a === "create") {
      navigate(view === "owner" ? "All tournaments" : "My rooms");
      if(data.freeLaunch)return roomDialog(data.rooms.find(r=>r.host===me.id && r.quickFree && r.status==="Open"),true);
      return toast(
        b.entry === "Paid" && !data.tournamentTest
          ? "Tournament published · paid booking not open"
          : "Tournament published",
      );
    }
    if (a === "complain")
      return done("Report received. Track replies in Contact.");
    if (a === "apply") {
      navigate("Apply");
      return toast("Application sent for review");
    }
    if (a === "support") {
      filter = "Active";
      f.reset();
      return done("Request sent");
    }
    if (a === "join") return done("Registration confirmed");
    if (a === "withdraw") return done("Withdrawal submitted");
    if (a === "decision") return done("Payout status updated");
    done();
  } catch (e) {
    error(e);
  } finally {
    submit.disabled = false;
  }
});
document.addEventListener("change", (e) => {
  if (!modal.querySelector("[data-act=create]")) return;
  const key = e.target.name;
  if(key==="prizeFormat")$("#podiumFields").hidden=e.target.value!=="Podium";
  if (key === "game") updateModes();
  if (key === "mode") capacity();
  if (key === "entry") {
    $("#fee").hidden = !e.target.selectedIndex;
    $("[name=fee]").min = e.target.selectedIndex ? 1 : 0;
    $("[data-act=create] button.primary").textContent = e.target.selectedIndex
      ? data.tournamentTest
        ? "Publish test tournament"
        : "Publish tournament"
      : "Publish tournament";
    $("[name=fee]").value = e.target.selectedIndex ? 20 : 0;
  }
});
document.addEventListener("input", (e) => {
  if (e.target.name === "cap" && $("#mode small")) {
    const t =
      data.games[$("#modal [name=game]").value][
        $("#modal [name=mode]").selectedIndex
      ][2];
    $("#mode small").textContent =
      e.target.value + " players · " + e.target.value / t + " teams of " + t;
  }
  if (e.target.name === "amount") updateNet();
  if (e.target.id === "search") {
    q = e.target.value.trim();
    body();
  }
});
document.addEventListener("keydown", (e) => {
  if (
    e.key === "/" &&
    !modal.open &&
    $("#search") &&
    !e.target.matches("input,textarea,select")
  ) {
    e.preventDefault();
    $("#search").focus();
  }
});
document.addEventListener("click", async (e) => {
  const target = e.target.closest("[data-a]");
  if (!e.target.closest("aside") && !target?.matches("[data-a=menu]"))
    $("aside")?.classList.remove("open");
  if (!target) return;
  const { a, key: k } = target.dataset;
  try {
    switch (a) {
      case "lights":
        localStorage.apMode55 = document.documentElement.dataset.mode =
          document.documentElement.dataset.mode === "dark" ? "light" : "dark";
        return;
      case "fundDecision":
        if (
          confirm(
            "Confirm this test funding decision? Approval adds simulated credits only, not real money.",
          )
        ) {
          const [id, status] = k.split(":");
          await api("fundReview", { id, status });
          toast(status === "Approved" ? "Test credits approved" : "Request rejected");
          render();
        }
        return;
      case "supportHost":
        if (!me) return auth();
        return pop("Support " + person(k).name, supportForms(person(k)));
      case "editDraft": {
        const d = data.drafts.find((x) => x.host === me.id && x.id === k);
        createRoom();
        const f = $("[data-act=create]");
        if (!f || !d) return;
        const ref = document.createElement("input");
        ref.type = "hidden";
        ref.name = "draftId";
        ref.value = d.id;
        f.append(ref);
        const field = (k) => f.elements.namedItem(k);
        field("game").value = d.game;
        updateModes();
        field("mode").value = d.mode;
        capacity();
        field("entry").value = "Paid";
        field("entry").dispatchEvent(new Event("change", { bubbles: true }));
        for (const k of ["title", "fee", "cap", "rules"])
          field(k).value = d[k];
        const remaining = (d.date - Date.now()) / 60000;
        field("startIn").value = String([5,10,20,30,60,120,180,240,300].find(n=>n>=remaining) || 300);
        return;
      }
      case "reloadPage":
        return location.reload();
      case "menu":
        return $("aside").classList.toggle("open");
      case "public":
        return workspace("public");
      case "nav":
        return navigate(k);
      case "close": {
        const video = !!$("#modal iframe");
        close();
        if (video && tab === "YouTube") paintYT();
        else if (
          video &&
          ["Home", "Arena videos", "History", "Following"].includes(tab)
        )
          body();
        return;
      }
      case "forgot":
        return resetDialog(modal.querySelector('input[name="email"]')?.value.trim() || "");
      case "login": {
        const email = modal.querySelector('input[name="email"]')?.value.trim();
        auth();
        if (email) {
          modal.querySelector('input[name="email"]').value = email;
          modal.querySelector('input[name="password"]').focus();
        }
        return;
      }
      case "register": {
        const email=modal.querySelector('form[data-act="login"] input[name=email]')?.value.trim();
        auth(true);
        if(email)modal.querySelector('input[name=email]').value=email;
        return;
      }
      case "logout":
        await api("logout");
        return workspace("public");
      case "account":
        if (view === "staff") return navigate("Overview");
        return pop(
          me.name,
          `<div class="stack">${go("My profile", "Profile") || ""}${me.role === "creator" ? go("Creator Studio", "Creator studio") : ""}${btn("Sign out", "logout")}</div>`,
        );
      case "filter":
        filter = k;
        return body();
      case "slide":
      case "prev":
      case "next":
        slide = a === "slide" ? +k : slide + (a === "next" ? 1 : -1);
        return body();
      case "wa":
        return pop(
          k,
          hint("The owner has not added this WhatsApp link yet.") +
            "<br>" +
            go("Contact support", "Contact"),
        );
      case "bell":
        localStorage.setItem(
          "ap-seen-" + (me?.id || "guest"),
          String(Date.now()),
        );
        $(".circle[data-a=bell]")?.classList.remove("unread");
        return pop(
          "Notifications",
          liveSoundPanel() + (data.notices
            .map((t) =>
              line(
                E(t.message),
                t.streak
                  ? "Check in by midnight IST · " +
                      countdown(data.streak) +
                      " left"
                  : date(t.time),
                t.streak
                  ? btn("Check in", "checkin", "", "btn primary")
                  : t.roomChat && room(t.roomChat)?.conversation
                    ? btn("Chat", "roomChat", t.roomChat)
                    : t.task && data.tasks.some((x) => x.id === t.task)
                      ? btn("View task", "task", t.task)
                      : t.verify && view === "owner"
                        ? go("Review", "Verification")
                        : t.approved && me?.role === "creator"
                          ? go("Open studio", "Creator studio")
                          : t.ticket &&
                              data.tickets.some((x) => x.id === t.ticket)
                            ? btn("Open", "thread", t.ticket)
                            : t.stream && stream(t.stream)
                              ? btn(
                                  "Watch live",
                                  "watch",
                                  t.stream,
                                  "btn primary",
                                )
                              : t.room
                                ? room(t.room)?.needsProof
                                  ? btn(
                                      "Upload screenshot",
                                      "uploadResult",
                                      t.room,
                                    )
                                  : btn("View room", "room", t.room)
                                : "",
              ),
            )
            .join("") || empty("No new announcements.")),
        );
      case "watch":
        return watchNow(stream(k));
      case "video":
        return openYT(k);
      case "ytmode":
        if (k === "Following") return navigate("Following");
        stopSearchMic(); originalSearch = ""; ytMode = k;
        ytQuery = "";
        ytVersion++;
        ytLoaded = false;
        ytItems = [];
        ytNext = "";
        ytMessage = "";
        body();
        return loadYT();
      case "ytmore":
        return loadYT(true);
      case "clearHistory":
        if (!me) return auth();
        if (!confirm("Clear your ArenaPass history?")) return;
        await api("clearHistory");
        return done("History cleared");
      case "withdrawDialog":
        if (!me) return auth();
        return withdrawalDialog();
      case "payoutDetail":
        return payoutDetail(data.finance.requests.find((r) => r.id === k));
      case "decision": {
        const [id, status] = k.split(":");
        pop(
          status + " withdrawal",
          form(
            "decision",
            field(
              "Audit note",
              "note",
              status === "Paid" ? "Demo payout recorded" : "Reviewed",
            ) +
              (status === "Paid"
                ? field("Unique demo payout reference", "reference")
                : "") +
              "<p>Status changes are saved to the audit trail.</p>",
            "Confirm " + status,
            id,
          ),
        );
        $("#modal form").dataset.status = status;
        return;
      }
      case "credit":
        return pop(
          "Add demo credit",
          form(
            "demoCredit",
            field(
              "Amount ₹",
              "amount",
              250,
              "number",
              'required min="1" step=".01"',
            ) + field("Reason", "note", "Test balance"),
            "Credit account",
            k,
          ),
        );
      case "redeemDialog":
        return pop(
          "Redeem points",
          form(
            "redeem",
            field(
              "Coins (multiples of 100)",
              "points",
              100,
              "number",
              'required min="100" step="100"',
            ) + hint("100 coins convert to ₹10 demo wallet credit."),
            "Redeem",
          ),
        );
      case "lesson":
        return openLesson();
      case "follow":
        if (!me) return auth();
        await api("follow", { id: k });
        if (watch) {
          target.textContent = follows(person(k)) ? "Following" : "Follow";
          return;
        }
        return done(follows(person(k)) ? "Following" : "Unfollowed");
      case "creator": {
        const c = person(k);
        return pop(
          c.name,
          `<div class="stack">${creatorCard(c)}${data.streams
            .filter((v) => v.host === k)
            .map(streamCard)
            .join("")}${data.rooms
            .filter((r) => r.host === k)
            .map((r) => roomCard(r))
            .join("")}</div>`,
        );
      }
      case "room":
      case "manage":
        watch = "";
        return roomDialog(room(k), a === "manage");
      case "create":
        return createRoom();
      case "copyRoomId":
      case "copyRoomPassword": {
        const r=room(k);
        const value=a==="copyRoomId"?r?.roomId:r?.roomPassword;
        if(!value) return toast("Room access is not available.");
        await navigator.clipboard.writeText(value);
        return toast(a==="copyRoomId"?"Room ID copied":"Room password copied");
      }
      case "inviteRoom": {
        await navigator.clipboard.writeText(location.origin+"/app?tournament="+encodeURIComponent(k));
        return toast("Public tournament link copied. Room password stays private.");
      }
      case "copy":
        await navigator.clipboard.writeText(
          location.origin + "/app?ref=" + me.invite,
        );
        return toast("Invite copied");
      case "member": {
        const u = data.users.find((x) => x.id === k);
        return pop(
          u.name,
          line("Account ID", E(u.id)) +
            line("Contact", E(u.email) + " · " + E(u.mobile)) +
            line("Role", u.role) +
            line("Payout profile", E(u.bank) + " " + E(u.last)) +
            line("Referral", E(u.ref)) +
            line("Channel", E(u.channel)) +
            line(
              "Registrations",
              data.rooms
                .filter((r) => r.players.some((p) => p.user === u.id))
                .map((r) => E(r.title))
                .join(", "),
            ) +
            ledger(
              data.ledger.filter((t) => t.user === u.id || t.creator === u.id),
            ),
        );
      }
      case "stopMoney":
      case "restoreMoney":
        if (
          !confirm(
            (a === "stopMoney"
              ? "Pause monetization for "
              : "Restore monetization for ") +
              person(k).name +
              "? Existing balances stay unchanged.",
          )
        )
          return;
        await api("monetization", { id: k, paused: a === "stopMoney" });
        break;
      case "backupDB":
        return pop(
          "Private account backup",
          form(
            "backup",
            hint("Store this database securely. Never upload it to GitHub.") +
              field("Confirm owner password", "password", "", "password"),
            "Download SQLite",
          ),
        );
      case "approve":
      case "reject":
      case "revoke":
        if (
          a === "revoke" &&
          !confirm(
            "Unverify this creator and end their streams? Their account and history will stay saved.",
          )
        )
          return;
        await api("review", {
          id: k,
          status: {
            approve: "Approved",
            reject: "Rejected",
            revoke: "Revoked",
          }[a],
        });
        break;
      case "previewStreak":
        return pop(
          "Reminder preview",
          warning({ count: data.streak?.count || 7 }, true) +
            hint("Example only. Your daily reward will stay unchanged."),
          true,
        );
      case "emailBox":
        return emailBox();
      case "sendCode":
        await api("sendCode");
        return toast("Check your inbox and Spam folder");
      case "refreshFunding":
        await api();
        render();
        return toast("Funding status refreshed");
      case "streakMail":
        await api("streakMail", { enabled: !me.streakMail });
        return done(
          me.streakMail ? "Email reminders enabled" : "Email reminders off",
        );
      case "checkin": {
        await api(a);
        const n = data.notices.find(
          (x) => x.to === me.id && x.time > Date.now() - 3000,
        );
        render();
        return pop(
          "Check-in saved",
          meter("Active days", me.active, 30) +
            hint(
              n
                ? E(n.message)
                : me.role === "creator"
                  ? "15 active days · ₹10. Reach 30 with 2,000 followers for ₹50."
                  : "10 coins added today. Keep checking in for your loyalty badge.",
            ),
        );
      }

      case "unpublish":
      case "end":
      case "remove":
      case "resolve":
      case "claim":
        await api(a, { id: k });
        break;
      default:
        if (await updates(a, k, target)) return;
        return await extraClick(a, k, target);
    }
    done();
  } catch (e) {
    error(e);
  }
});
async function start() {
  await api("state", {}, "app");
  if (location.pathname === "/staff") {
    view = "staff";
    tab = "Overview";
    if (me?.role === "staff") await api("state", {}, "staff");
  } else if (["/owner", "/admin"].includes(location.pathname)) {
    view = "owner";
    tab = "Overview";
    if (me?.role === "owner") await api("state", {}, "admin");
  } else if (location.pathname === "/creator") {
    view = "creator";
    tab = "Overview";
    if (me?.role === "creator") await api("state", {}, "creator");
    else {
      view = "creator";
      tab = "Overview";
    }
  } else if (location.pathname === "/")
    history.replaceState(null, "", "/app" + location.search);
  render();
  if (location.pathname.startsWith("/channel/")) {
    const id = location.pathname.split("/")[2];
    if (person(id).id)
      pop(
        person(id).name,
        creatorCard(person(id)) +
          data.streams
            .filter((x) => x.host === id)
            .map(streamCard)
            .join(""),
      );
  }
  if (location.search.includes("verified") && me && data.streak) {
    history.replaceState(null, "", "/app");
    try {
      await api("verifyStreak");
      navigate("Rewards");
      toast("Email verified. You can turn on reminders now.");
    } catch (e) {
      error(e);
    }
  }
  if (location.search.includes("rewards=1")) {
    if (me && data.streak) navigate("Rewards");
    else if (!me) auth();
  }
  if (location.search.includes("verified") && !me) {
    googleEmail = (await (await fetch("/google-email")).json()).email || "";
    auth(true);
  }
  if (location.search.includes("ref=") && !me) {
    sessionStorage.setItem(
      "invite",
      new URLSearchParams(location.search).get("ref") || "",
    );
    auth(true);
  }
  const browse=initialBrowse;
  if(view==="public"&&browse==="games")navigate("Tournaments");
  if(view==="public"&&browse==="support")navigate("Contact");
  const linkedRoom = new URLSearchParams(location.search).get("tournament");
  if (linkedRoom && view === "public" && room(linkedRoom)) {
    if (!me) sessionStorage.setItem("apTournamentInvite",linkedRoom);
    navigate("Tournaments");
    roomDialog(room(linkedRoom));
  } else roomAlert();
  setInterval(async () => {
    try {
      const stateKey = () =>
        JSON.stringify([
          data.traffic,data.streak,data.channelFeed,data.adReport,data.referrals,
          data.ads,
          data.posts,
          data.tasks,
          data.me?.role,
          data.rooms,
          data.streams,
          data.config,
          data.logs,
          data.tickets,
          data.users,
          data.people,
          data.finance,
          data.testRequests,
          data.testFundingLedger,
          data.testFunds,
        ]);
      const old = stateKey();
      const last = data.notices.length,
        role = me?.role,
        links = data.config.group + data.config.whatsapp;
      const expected = view;
      if (
        (view === "staff" && me?.role !== "staff") ||
        (view === "owner" && me?.role !== "owner") ||
        (view === "creator" && me?.role !== "creator")
      )
        return;
      await api();
      if (expected !== view) return;
      if (role !== me?.role) {
        close();
        workspace("public");
        return;
      }
      syncTalk();
      if (watch) refreshChat();
      else roomAlert();
      if (modal.open && modal.dataset.openRoom && !modal.querySelector(".prizeCard") && view==="public") {
        const match=room(modal.dataset.openRoom);
        if(match?.registration?.prize)roomDialog(match);
      }
      if (modal.open && modal.dataset.openRoom && $("#playerRoomAccess")) {
        const r=room(modal.dataset.openRoom), access=$("#playerRoomAccess");
        const next=r ? roomAccessContent(r) : hint("Room unavailable.");
        if (!r?.quickFree || !access.querySelector("[data-match-clock]") || r.roomId || closed(r)) {
          access.innerHTML=next;
          icons();
        }
      }
      if ($(".links") && links !== data.config.group + data.config.whatsapp) {
        $(".links").outerHTML = whatsapp();
        icons();
      }
      syncWarning();
      $(".circle[data-a=bell]")?.classList.toggle("unread", unread());
      if (last < data.notices.length && unread()) {
        const latest = [...data.notices].sort((a, b) => b.time - a.time)[0];
        if(!latest?.tournamentLive) toast(latest?.message || "New notification");
        $(".circle[data-a=bell]")?.classList.add("unread");
      }
      if (
        old !== stateKey() &&
        !modal.open &&
        $("#body") &&
        !q &&
        !$("main iframe") &&
        !$("main form") &&
        [
          "Home",
          "Contact",
          "Tickets",
          "Match review",
          "Work board",
          "My tasks",
          "Live streams",
          "Past tournaments",
          "Promotions",
          "Tournaments",
          "Overview",
          "Activity log",
          "Withdrawals",
          "Payout queue",
          "Finance",
          "Loyalty ledger",
          "Rewards",
          "YouTube",
          "All tournaments",
          "My rooms",
          "Revenue",
          "My tournaments",
          "Verification",
          "Members",
          "Following",
        ].includes(tab)
      )
        body();
    } catch (e) {
      if (e.message.includes("Access denied") && me) {
        try {
          await api("state", {}, "app");
          await workspace("public");
        } catch {}
      }
    }
  }, 5500);
}
start().catch((e) => {
  if (!app.innerHTML) app.innerHTML = `<div class="login">${logo}${panel("Could not load ArenaPass", "<p>" + E(e.message) + "</p><button class=\"btn primary full\" data-a=\"reloadPage\">Retry</button>")}</div>`;
  else error(e);
});
