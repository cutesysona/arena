// ArenaPass • Node 24+, no package install required
if (Number(process.versions.node.split(".")[0]) < 24) {
  console.error(
    "ArenaPass needs Node.js 24 or newer. Install it, then reopen this terminal.",
  );
  process.exit(1);
}
async function main() {
const http = require("node:http"),
  fs = require("node:fs"),
  crypto = require("node:crypto");
const { DatabaseSync } = require("node:sqlite"),
  games = require("./games.json");
process.chdir(__dirname);
if (fs.existsSync(".env")) process.loadEnvFile(".env");
if (process.env.RENDER === "true") require("./lib/verify-release").verify();
const Google = require("./lib/google"),
  Arena = require("./lib/arena"),
  Finance = require("./lib/finance"),
  YouTube = require("./lib/youtube"),
  { allows } = require("./lib/roles");
const Mail = require("./lib/mail"),
  Manual = require("./lib/manual-funding"),
  Ads = require("./lib/ads");
const Work = require("./lib/work"),
  live = process.env.ARENA_LIVE === "1",
  origin = live ? process.env.ARENA_URL : null;
if (
  live &&
  (!origin ||
    !origin.startsWith("https://") ||
    new URL(origin).origin !== origin ||
    (process.env.OWNER_PASSWORD || "").length < 16)
)
  throw Error(
    "Configure HTTPS ARENA_URL without trailing slash and OWNER_PASSWORD (16+ characters)",
  );
const explicitPort =
  typeof process.env.PORT === "string" && process.env.PORT.trim() !== "";
let port = explicitPort ? Number(process.env.PORT) : 3000;
let root = "http://127.0.0.1:" + port;
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  console.error(
    "PORT must be an integer from 0 to 65535. Use 0 for any available port.",
  );
  process.exit(1);
}
// Keep one writer per project folder. SQLite releases this OS lock on exit,
// even when the terminal is closed unexpectedly. This is separate from user data.
if (process.env.RENDER === "true" && !live)
  throw Error(
    "Render needs ARENA_LIVE=1 and persistent storage. Follow UPDATE.md",
  );
const hostedTest = live && process.env.ARENA_SANDBOX === "1";
const publicTest = hostedTest && process.env.ARENA_PUBLIC_TEST === "1";
if (process.env.ARENA_PUBLIC_TEST === "1" && !hostedTest)
  throw Error("Public beta needs ARENA_LIVE=1 and ARENA_SANDBOX=1");
// This release never opens an external gateway, even with old Paytm credentials.
const Free=require("./lib/free"), Feed=require("./lib/feed");
const manualPayments = !Free.enabled && (hostedTest || (!live && process.env.ARENA_MANUAL_TEST === "1"));
if (hostedTest && !publicTest && (process.env.PILOT_PASSWORD || "").length < 16)
  throw Error("Private sandbox needs a PILOT_PASSWORD (16+ characters)");
const mode = process.env.ARENA_STORAGE || (process.env.DATABASE_URL ? "postgres" : "sqlite");
if (!["postgres", "sqlite"].includes(mode)) throw Error("ARENA_STORAGE must be postgres or sqlite");
const postgres = mode === "postgres";
if (process.env.RENDER === "true" && !postgres && process.env.ARENA_STORAGE !== "sqlite")
  throw Error("Set ARENA_STORAGE=postgres with DATABASE_URL, or explicitly configure a paid persistent SQLite disk. Refusing temporary storage on Render.");
const protectedDB = process.env.ARENA_REQUIRE_EXISTING_DB === "1";
const baseDir = process.env.ARENA_DATA_DIR || "/data";
const dataDir = baseDir + (hostedTest ? "/sandbox" : "");
const storageScope = !live ? "development" : hostedTest ? "sandbox" : "production";
const dbPath = postgres ? "PostgreSQL · " + storageScope : live ? dataDir + "/arena.sqlite" : "arena.sqlite";
let db, pgStore, instanceLock;
function storageFault(error) {
  console.error(error.message);
  process.exit(1); // Never continue with stale state or quietly initialize a new database.
}
if (postgres) {
  pgStore = await require("./lib/postgres-store").open(process.env.DATABASE_URL, storageScope, storageFault);
} else {
  if (hostedTest) fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  if (protectedDB && !fs.existsSync(dbPath)) throw Error("Existing database missing. Check disk or restore backup. No accounts initialized.");
  instanceLock = new DatabaseSync(live ? dataDir + "/lock.sqlite" : ".arena-instance.sqlite");
  try { instanceLock.exec("PRAGMA busy_timeout=0; BEGIN IMMEDIATE"); }
  catch (error) {
    if (/locked|busy/i.test(error.message)) console.error("ArenaPass is already running from this folder. Open the URL printed in the first terminal, or stop it with Ctrl+C before restarting.");
    else console.error("Could not lock the project folder: " + error.message);
    instanceLock.close();
    process.exit(1);
  }
  process.once("exit", () => instanceLock.close());
}
// Serialize API mutations and maintenance, including external awaits, so a
// committed snapshot cannot race another request in this process.
let tail = Promise.resolve();
function exclusive(fn) {
  const result = tail.then(fn);
  tail = result.catch(() => {});
  return result;
}
const id = () => crypto.randomBytes(18).toString("hex"),
  now = () => Date.now(),
  day = 86400000;
const hash = (pass, salt = id()) =>
  salt + ":" + crypto.scryptSync(pass, salt, 64).toString("hex");
function check(ok, error = "Permission denied") {
  if (!ok) throw Error(error);
}
if (!postgres) {
  db = new DatabaseSync(dbPath);
  db.exec("CREATE TABLE IF NOT EXISTS arena(id INTEGER PRIMARY KEY,data TEXT)");
}
function seed() {
  const password =
    process.env.OWNER_PASSWORD || crypto.randomBytes(16).toString("base64url");
  check(
    password.length >= 12 &&
      password.length <= 128 &&
      password === password.trim(),
    "Set OWNER_PASSWORD to at least 12 characters",
  );
  if (!process.env.OWNER_PASSWORD)
    console.log(
      "SAVE THIS ONE-TIME DISPLAY • Owner ID: owner • Password: " + password,
    );
  const users = [
    {
      id: "host",
      name: "ArenaPass",
      code: "ARENAVIP",
      email: "owner",
      role: "owner",
      key: hash(password),
      pic: 11,
    },
  ];
  for (const [i, name, pic] of [
    ["sona", "Cutesy Sona", 47],
    ["rex", "Rex Gaming", 11],
    ["mira", "Mira Plays", 32],
    ["neo", "Neo Live", 53],
  ]) {
    users.push({
      id: i,
      name,
      pic,
      email: i + "@example.test",
      role: "creator",
      sample: true,
      subs: 12000,
      code: i.toUpperCase() + "VIP",
      key: i === "sona" ? hash("CreatorDemo24!") : "",
    });
  }
  const rooms = [
    ["Free Fire MAX", "Weekend Cup", "host", "1", 48, 2, 0],
    ["BGMI", "Erangel Squad Cup", "rex", "bg", 100, 2, 68],
    ["PUBG Mobile", "Squad Open", "mira", "bg", 100, 2, 64],
    ["Free Fire", "Clash Squad Finals", "neo", "7", 8, 3, 4],
  ].map(([game, title, host, art, cap, k, base], i) => ({
    id: id(),
    title,
    game,
    host,
    art,
    cap,
    mode: games[game][k][0],
    base,
    date: now() + (i + 1) * day,
    rules:
      "Check in 15 minutes early. No teaming or cheats. Join with your registered game ID.",
    status: "Open",
    players: [],
    fee: i === 0 ? 40 : 0,
    secret: "DEMO-1234 / 6543",
  }));
  const streams = [
    [
      "sona",
      "Free Fire MAX",
      "Squad Rush • Road to Grandmaster",
      "6",
      "ycy2-K_M4gk",
      1280,
    ],
    [
      "rex",
      "BGMI",
      "Erangel with the squad | Classic",
      "bg",
      "u1oqfdh4xBY",
      846,
    ],
    [
      "mira",
      "VALORANT",
      "Ranked grind • Climbing to Radiant",
      "v",
      "e_E9W2vsRbQ",
      612,
    ],
    ["neo", "Free Fire", "Bermuda Custom Rooms", "9", "OgZv5CiNae4", 312],
  ].map(([host, game, title, art, video, base]) => ({
    host,
    game,
    title,
    art,
    video,
    base,
    id: id(),
    sample: true,
  }));
  const ledger = [180, 300, 210, 420, 325, 550, 440]
    .map((amount, k) => ({
      type: "Website ads",
      sample: true,
      user: "host",
      creator: "sona",
      amount,
      share: amount / 2,
      time: now() - k * day,
    }))
    .reverse();
  return {
    users:
      live || process.env.ARENA_TEST_FIXTURES !== "1"
        ? users.slice(0, 1)
        : users,
    rooms: live || process.env.ARENA_TEST_FIXTURES !== "1" ? [] : rooms,
    streams: live || process.env.ARENA_TEST_FIXTURES !== "1" ? [] : streams,
    config: { channel: "", group: "", whatsapp: "", videos: [] },
    logs: [],
    chat: [],
    notices: [],
    ledger: live || process.env.ARENA_TEST_FIXTURES !== "1" ? [] : ledger,
    tickets: [],
    passes: [],
  };
}
// Keep seven daily recovery points on the same volume. Copy backups off-host separately.
function backupDay() {
  if (postgres) return; // PostgreSQL backups are exported through the owner console.
  const dir = dataDir + "/backups";
  const stamp = new Date().toISOString().slice(0, 10);
  const target = dir + "/arena-" + stamp + ".sqlite";
  try {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    if (fs.existsSync(target)) return;
    fs.rmSync(target + ".partial", { force: true });
    db.exec(
      "VACUUM INTO '" + (target + ".partial").replaceAll("'", "''") + "'",
    );
    fs.chmodSync(target + ".partial", 0o600);
    fs.renameSync(target + ".partial", target);
    for (const name of fs
      .readdirSync(dir)
      .filter((x) => /^arena-\d{4}-\d{2}-\d{2}\.sqlite$/.test(x))
      .sort()
      .slice(0, -7))
      fs.unlinkSync(dir + "/" + name);
  } catch (err) {
    console.error("Daily backup failed", err.message);
  }
}
const sqlWriter = !postgres && db.prepare("INSERT OR REPLACE INTO arena VALUES(1,?)");
const write = { async run(data) {
  if (!postgres) return sqlWriter.run(data);
  try { await pgStore.write(data); } catch (error) { storageFault(error); }
} };
const saved = postgres ? await pgStore.read() : db.prepare("SELECT data FROM arena WHERE id=1").get();
if (protectedDB && !saved)
  throw Error("No account record in database. Restore backup. No new accounts initialized.");
if (live && saved) backupDay();
if (live && !postgres) setInterval(backupDay, 3600000).unref();
let s = saved ? JSON.parse(saved.data) : seed();
if ((protectedDB || (postgres && saved)) && !s.users?.some((x) => x.role === "owner"))
  throw Error("Owner record missing. Check database.");
if (live && saved && !!s.sandbox !== hostedTest)
  throw Error("Incorrect sandbox / production database.");
if (live) s.sandbox = hostedTest;
if (live && s.users.some((x) => x.sample))
  throw Error("Use a fresh server database without demo accounts");
for (const d of s.drafts || []) d.id ??= id();
Finance.init(s);
Manual.init(s);
for (const room of s.rooms)
  room.size ??= room.players.length
    ? 1
    : games[room.game]?.find((m) => m[0] === room.mode)?.[2] || 1;
Work.sync(s, id);
async function purge() {
  if (Arena.prune(s)) await write.run(JSON.stringify(s));
}
await purge();
setInterval(() => exclusive(purge).catch(storageFault), 60000).unref();
for (const u of s.users)
  if (u.role === "creator" && u.sample && u.key) Finance.start(s, u, id);
await write.run(JSON.stringify(s));
if (live && !saved) backupDay();
if (process.argv.includes("--reset-owner")) {
  const newPass = crypto.randomBytes(16).toString("base64url");
  s.users.find((u) => u.role === "owner").key = hash(newPass);
  await write.run(JSON.stringify(s));
  console.log("Owner ID: owner • New password: " + newPass);
  process.exit(0);
}
// One-time recovery for an existing persistent database. No other records change.
const resetPassword = process.env.OWNER_RESET_PASSWORD;
const resetId = process.env.OWNER_RESET_ID;
if (resetPassword || resetId) {
  check(saved && resetPassword && resetId && resetId.length >= 12 &&
    resetPassword.length >= 16 && resetPassword.length <= 128 &&
    resetPassword === resetPassword.trim(), "Owner recovery requires an existing database, a new password (16–128 characters), and a unique reset ID (12+ characters).");
  const marker = crypto.createHash("sha256").update(resetId).digest("hex");
  if (s.ownerResetId !== marker) {
    const ownerRecord = s.users.find(u => u.role === "owner");
    check(ownerRecord, "Owner record missing");
    ownerRecord.key = hash(resetPassword);
    s.ownerResetId = marker;
    s.logs.unshift({name: "System", time: now(), what: "Owner password recovered"});
    await write.run(JSON.stringify(s));
    console.log("Owner password recovery completed. Remove OWNER_RESET_PASSWORD and OWNER_RESET_ID after signing in.");
  }
}
const sessions = new Map(),
  attempts = new Map();
const month = () => new Date(now() + 19800000).toISOString().slice(0, 7);
const online = (u) =>
  [...sessions.values()].some((t) => t.user === u.id && t.time > now() - 60000);
const LiveCheck=require("./lib/live-check");
const traffic=structuredClone(s.traffic||{});
const indiaDay=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
let dirty=false;
function countVisit(req,res){
 const today=indiaDay();
 const t=traffic[today]??={views:0,browsers:0};
 t.views++;
 if(!req.headers.cookie?.split(/; */).includes("ap_day="+today)){
   t.browsers++;
   res.setHeader("Set-Cookie","ap_day="+today+"; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400"+(live?"; Secure":""));
 }
 for(const d of Object.keys(traffic).sort().slice(0,-30))delete traffic[d];
 dirty=true;
}
function expireRooms(){
 for(const r of s.rooms)if(r.quickFree&&r.status==="Open"&&r.date<=now()){
   r.status=r.roomReleasedAt?"Live":"Cancelled";
   if(!r.roomReleasedAt){
     r.review="Room details missed the start time";
     for(const to of [r.host,...r.players.map(p=>p.user)])s.notices.unshift({time:now(),to,room:r.id,message:r.title+" · Cancelled because room details were missing."});
   }
   dirty=true;
 }
}
if(Free.enabled){
 const refresh=async()=>{
  try{
   const ended=await LiveCheck.refresh(s.streams);
   if(ended.length)await exclusive(()=>{
    s.streams=s.streams.filter(x=>!ended.includes(x.video)||LiveCheck.current(x.video));
    dirty=true;
   });
  }catch{/* Short expiry hides streams on provider failure. */}
 };
 refresh(); setInterval(refresh,45000).unref();
 setInterval(()=>exclusive(async()=>{
   expireRooms();
   if(!dirty)return;
   dirty=false;
   s.traffic=structuredClone(traffic);
   try{await write.run(JSON.stringify(s))}catch(e){dirty=true;throw e}
 }).catch(storageFault),15000).unref();
}
const Streak = require("./lib/streak");
const stagingRooms = manualPayments;
function snapshot(u, scope) {
  const worker = u?.role === "staff" && scope === "staff",
    own = u?.role === "owner" && scope === "admin",
    creator = u?.role === "creator" && scope === "creator";
  function safe(v) {
    const { key, mailChallenge, ...info } = v;
    const prefix = v.id.slice(0, 10).toUpperCase();
    const invite =
      s.users.filter((x) => x.id.slice(0, 10).toUpperCase() === prefix)
        .length === 1
        ? prefix
        : v.id;
    return { ...info, invite, ...Arena.stats(s, v), online: online(v) };
  }
  const people = s.users
    .filter((x) => own || worker || x.role !== "staff")
    .map((v) => ({
      id: v.id,
      name: v.name,
      pic: v.pic,
      photo: v.photo,
      bio: v.bio,
      role: v.role,
      demonetized: !!v.demonetized,
      loyal: Arena.stats(s, v).loyal,
      sample: v.sample,
      followers: s.users.filter((w) => w.follows?.includes(v.id)).length,
    }));
  const streams = s.streams.filter(v=>!Free.enabled || v.liveChecked && LiveCheck.current(v.video) && s.users.some(x=>x.id===v.host&&!x.disabled&&["creator","owner"].includes(x.role))).map(({ seen, ...v }) => ({
    ...v,
    mods: s.rules?.[v.host]?.mods || [],
    restricted:
      u && (u.id === v.host || own || s.rules?.[v.host]?.mods.includes(u.id))
        ? s.rules?.[v.host]?.bans
        : undefined,
    video: v.video,
    viewers:
      (v.base || 0) +
      [...sessions.values()].filter(
        (x) => x.stream === v.id && x.time > now() - 35000,
      ).length,
  }));
  const alerts = [],
    streak = Free.enabled && u?.role!=="creator"?null:Streak.get(u);
  if (streak?.risk)
    alerts.push({
      time: streak.start,
      message: "Your streak is at risk",
      streak: true,
    });
  const rooms = s.rooms.filter(r=>!Free.enabled||!r.fee).map((r) => {
    const manager = own || (creator && r.host === u.id),
      reg = r.players.find((x) => x.user === u?.id);
    const { players, secret, report, prizeReviewer, roomId, roomPassword, roomReleasedAt, ...info } = r;
    const active = ["Open", "Live"].includes(r.status) && !r.announcementOnly;
    const unlocked =
      reg &&
      !reg.dq &&
      active &&
      (r.roomAccessVersion === 2
        ? !!(roomReleasedAt && roomId && roomPassword)
        : now() >= r.date - 300000);
    const needsProof = !!(
      reg &&
      !reg.dq &&
      !reg.proof &&
      r.status === "Completed" &&
      !r.verified &&
      r.fee &&
      now() < r.finished + 1800000
    );
    if (needsProof)
      alerts.push({
        message:
          r.title +
          " · Upload your game screenshot, in-game position and kills in Past tournaments for prize review within 30 minutes of closing.",
        room: r.id,
        time: r.finished + (now() >= r.finished + 900000 ? 900000 : 0),
      });
    if (unlocked && secret && r.roomAccessVersion !== 2)
      alerts.push({
        message: r.title + " · Room access ready • Slot " + reg.slot,
        time: r.date - 300000,
        room: r.id,
      });

    return {
      ...info,
      needsProof,
      joined: !!reg,
      conversation:
        (manager || worker) && require("./lib/review").canTalk(s, u, r)
          ? (s.roomMessages || []).filter((m) => m.room === r.id)
          : null,
      report: manager || worker ? report : undefined,
      prizeReviewer: manager || worker ? prizeReviewer : undefined,
      slots: players.map((p) => p.slot),
      secret: (manager || unlocked) && r.roomAccessVersion !== 2 ? secret : null,
      roomId: r.roomAccessVersion === 2 && (manager || unlocked) ? roomId || "" : null,
      roomPassword: r.roomAccessVersion === 2 && (manager || unlocked) ? roomPassword || "" : null,
      roomReleased: !!(active && roomReleasedAt && roomId && roomPassword),
      roomReleaseVersion: (manager || unlocked) ? roomReleasedAt || 0 : 0,
      count: r.base + players.length * r.size,
      teams:
        manager || worker || (reg && !r.quickFree)
          ? players.map((p) => ({
              slot: p.slot,
              roster: p.roster || [{ gameId: p.gameId, uid: p.uid }],
            }))
          : [],
      ranks: players
        .filter((x) => x.place)
        .map((x) => ({ user: x.user, rank: x.place })),
      players: manager || worker ? players : [],
      registration: reg
        ? {
            ...reg,
            proof: reg.proof
              ? { rank: reg.proof.rank, kills: reg.proof.kills }
              : null,
          }
        : null,
    };
  });
  return {
    streak,
    mailEnabled: Mail.ready(),
    stage: false,
    paytm: null,
    serverNow:now(), traffic:own?{today:indiaDay(),days:traffic}:undefined, freeLaunch:Free.enabled, community:Free.stats(s,online), channelFeed:Feed.channel(),
    adReport:own?Feed.report():undefined,
    manualPayments,
    testFunds: manualPayments && u ? Manual.balance(s, u.id) : 0,
    testRequests: s.testFunding.requests.filter(x => own || x.user === u?.id),
    testFundingLedger: s.testFunding.ledger.filter(x => own || x.user === u?.id),
    orders: (s.orders || [])
      .filter((x) => own || x.user === u?.id)
      .map(({ request, ...x }) => ({ ...x, product: request.action })),
    live,
    staffPay: (s.staffPay || []).filter(
      (x) => own || (worker && x.worker === u.id),
    ),
    tasks: own
      ? s.tasks
      : worker
        ? s.tasks.filter((x) => x.worker === u.id)
        : [],
    posts: s.posts || [],
    ads: (Free.enabled?[]:s.ads || [])
      .filter(
        (x) =>
          own ||
          x.creator === u?.id ||
          (x.status === "Active" && x.until > now() && x.seen.length < 5000),
      )
      .map(({ seen, shown = [], ...x }) => ({
        ...x,
        count: seen.length,
        reach: shown.length,
        opened: seen.includes(u?.id),
        status:
          x.status === "Active" && (x.until <= now() || seen.length >= 5000)
            ? "Closed"
            : x.status || "Archived",
      })),
    google: !!(
      process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ),
    finance: Finance.state(s, u, own),
    native: fs
      .readdirSync("public/media")
      .filter((x) => /^([a-zA-Z0-9_-]+)\.mp4$/.test(x)),
    cloudHelp: require("./lib/assistant").enabled(),
    youtubeConfigured: !!process.env.YOUTUBE_API_KEY,
    referrals: u
      ? s.users
          .filter((x) => x.ref === u.id)
          .map((x) => ({ name: x.name, days: new Set(x.days).size, matches:Free.matches(s,x), credited:s.finance.points.some(p=>p.user===u.id&&p.key==="ref:"+x.id) }))
      : [],
    today: new Date(now() + 19800000).toISOString().slice(0, 10),
    me: u ? safe(u) : null,
    people,
    games,
    streams,
    rooms,
    config: s.config,
    notices: alerts.concat(
      s.notices.filter((n) => !n.to || n.to === u?.id || (own && !n.task)),
    ),
    memberships: (s.memberships || []).filter(
      (m) => own || m.user === u?.id || m.creator === u?.id,
    ),
    month: month(),
    users: own
      ? s.users.map(safe)
      : worker
        ? s.users
            .filter(
              (v) =>
                v.status === "Pending" &&
                s.tasks.some(
                  (t) =>
                    t.worker === u.id &&
                    t.kind === "channel" &&
                    t.link === v.id,
                ),
            )
            .map(
              ({ id, name, email, mobile, channel, promo, subs, status }) => ({
                id,
                name,
                email,
                mobile,
                channel,
                promo,
                subs,
                status,
                ...Arena.stats(
                  s,
                  s.users.find((v) => v.id === id),
                ),
              }),
            )
        : [],
    supportFunds: manualPayments && u ? Manual.balance(s, u.id) : 0,
    archivedSupportFunds: u?.funds || 0,
    release: "6.1.0",
    system: own
      ? {
          path: dbPath,
          storage: mode,
          protectedDB,
          gateway: manualPayments ? "Manual test requests · owner approval required" : "Real payments disabled",
          live,
        }
      : undefined,
    publicTest: publicTest,
    tournamentTest: stagingRooms,
    drafts:
      !Free.enabled && (own || creator)
        ? (s.drafts || []).filter((d) => own || d.host === u.id)
        : [],
    deposits: (s.deposits || []).filter((d) => own || d.user === u?.id),
    logs: own ? s.logs : [],
    tickets: s.tickets.filter(
      (t) =>
        own ||
        (worker &&
          s.tasks.some(
            (x) => x.kind === "ticket" && x.link === t.id && x.worker === u.id,
          )) ||
        (!!u && t.user === u.id),
    ),
    ledger: s.ledger
      .filter((t) => own || (u && (t.creator === u.id || t.user === u.id)))
      .map((t) =>
        !own && t.type === "Website ads" ? { ...t, amount: t.share } : t,
      ),
    passes: s.passes.filter(
      (t) => own || (u && (t.creator === u.id || t.user === u.id)),
    ),
    chat: s.chat
      .filter(
        (c, j) =>
          (j >= s.chat.length - 250 || streams.some((v) => v.pin === c.id)) &&
          s.rules?.[streams.find((v) => v.id === c.stream)?.host]?.bans[
            c.user
          ] !== -1,
      )
      .map((c) => ({
        ...c,
        member: (s.memberships || []).some(
          (m) =>
            m.user === c.user &&
            m.creator === streams.find((v) => v.id === c.stream)?.host &&
            m.until > now(),
        ),
      })),
  };
}
function vid(url) {
  if (/^[\w-]{11}$/.test(url)) return url;
  const x = new URL(url),
    v =
      x.hostname === "studio.youtube.com" && x.pathname.startsWith("/video/")
        ? x.pathname.split("/")[2]
        : x.hostname === "youtu.be"
          ? x.pathname.slice(1)
          : /^(www\.|m\.)?youtube\.com$/.test(x.hostname)
            ? x.searchParams.get("v") || x.pathname.split("/")[2]
            : "";
  check(/^[\w-]{11}$/.test(v || ""), "Check the YouTube link");
  return v;
}
const currentState = () => s;
function act(b, u, session, res, state = currentState()) {
  const s = state;
  const a = b.action,
    owner = u?.role === "owner",
    creator = u?.role === "creator",
    host = owner || creator;
  const str = (k, n = 100, optional = false) => {
    const x = String(b[k] ?? "").trim();
    check((x || optional) && x.length <= n, "Please check " + k);
    return x;
  };
  const num = (k, min, max) => {
    let v = Number(str(k));
    check(Number.isInteger(v) && v >= min && v <= max, "Invalid " + k);
    return v;
  };
  const find = (list, key = "id") => {
    const v = list.find((x) => x.id === b[key]);
    check(v, "Record unavailable");
    return v;
  };
  const log = (what, by = u) =>
    s.logs.unshift({
      name: by?.name || "Guest",
      user: by?.id,
      what,
      time: now(),
    });
  const entry = (type, amount, recipient, rate, extra = {}) =>
    s.ledger.unshift({
      type,
      amount,
      user: u.id,
      creator: recipient,
      share: Math.round(amount * rate * 100) / 100,
      time: now(),
      ...extra,
    });
  if (a === "login" || a === "register") {
    const email = str("email", 120).toLowerCase(),
      pw = str("password", 128);
    let account = s.users.find((x) => x.email === email);
    if (a === "register") {
      check(pw === b.confirm, "Passwords must match");
      check(
        /^[6-9]\d{9}$/.test(str("mobile", 10)),
        "Enter a 10-digit Indian mobile number",
      );
      check(
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && pw.length >= 8,
        "Enter a valid email and at least 8 password characters.",
      );
      if (account) throw Object.assign(new Error("You already have an account. Please log in."), {signupCode:"EMAIL_EXISTS"});
      const input = str("ref", 50, true);
      const matching = s.users.filter(
        (x) =>
          x.id === input ||
          x.id.slice(0, 10).toUpperCase() === input.toUpperCase(),
      );
      check(!input || matching.length === 1, "Unknown referral code");
      const ref = matching[0]?.id || "";
      check(
        !ref ||
          s.users.some(
            (v) => v.id === ref && !v.disabled && v.role !== "staff",
          ),
        "Unknown referral code",
      );
      account = {
        id: id(),
        email,
        key: hash(pw),
        role: "member",
        pic: 68,
        name: str("name", 30),
        ref,
        streakMail: b.reminders === "on",
        googleVerified: b.googleEmail === email,
        mobile: b.mobile,
        since: now(),
      };
      s.users.push(account);
    } else {
      const t = attempts.get(email) || { count: 0, time: now() };
      if (now() - t.time > 300000) {
        t.count = 0;
        t.time = now();
      }
      check(t.count < 10, "Wait five minutes before retrying");
      t.count++;
      attempts.set(email, t);
      check(
        !account?.disabled &&
          account?.key &&
          crypto.timingSafeEqual(
            Buffer.from(account.key),
            Buffer.from(hash(pw, account.key.split(":")[0])),
          ),
        "Incorrect email or password. New here? Please create a new account.",
      );
      attempts.delete(email);
    }
    sessions.delete(session);
    const token = id();
    sessions.set(token, { user: account.id, time: now() });
    res.setHeader(
      "Set-Cookie",
      "ap=" +
        token +
        "; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800" +
        (live ? "; Secure" : ""),
    );
    log(a, account);
    return account;
  }
  check(u, "Sign in first");
  if (a === "verifyStreak" || a === "streakMail") {
    check(Streak.get(u), "Only members and creators");
    if (a === "verifyStreak") {
      check(
        b.googleEmail === u.email,
        "Use the Google account matching your ArenaPass email.",
      );
      u.googleVerified = true;
    } else {
      check(
        !b.enabled ||
          ((u.googleVerified || u.emailVerified) && Streak.get(u).mailReady),
        "Verify your email and configure delivery first",
      );
      u.streakMail = b.enabled === true;
    }
    log(a);
    return u;
  }
  if (u.role === "staff")
    check(
      [
        "disqualify",
        "logout",
        "support",
        "resolve",
        "reply",
        "password",
        "receipt",
        "settle",
        "winner",
        "roomChat",
        "requestInfo",
        "review",
        "profile",
        "work",
      ].includes(a),
      "Use staff desk",
    );
  if (a === "logout") {
    sessions.delete(session);
    res.setHeader(
      "Set-Cookie",
      "ap=; HttpOnly; Path=/; Max-Age=0; SameSite=Strict",
    );
    log(a);
    return null;
  }
  if (a === "monetization") {
    check(owner);
    const c = find(s.users);
    check(
      ["member", "creator"].includes(c.role) && typeof b.paused === "boolean",
    );
    c.demonetized = b.paused;
    const message = b.paused
      ? "Channel monetization paused"
      : "Channel monetization restored for verified channels";
    s.notices.unshift({ to: c.id, time: now(), message });
    log(message + " · " + c.id);
    return u;
  }
  if (["tip", "membership"].includes(a)) {
    const target = a === "tip" ? find(s.streams).host : b.id;
    check(
      !s.users.find((x) => x.id === target)?.demonetized,
      "Channel monetization paused",
    );
  }
  if (a === "join" && find(s.rooms).fee)
    check(
      s.users.some(
        (x) =>
          x.id === find(s.rooms).host &&
          !x.demonetized &&
          ["creator", "owner"].includes(x.role),
      ),
      "Host monetization paused",
    );
  if (Manual.handle(s, u, b, { enabled: manualPayments, id, check, log })) return u;
  if (a === "depositReview") throw Error("Previous transfer records are archived for review only");
  if (["tip", "membership"].includes(a) && (live || process.env.ARENA_TEST_FIXTURES !== "1" || manualPayments)) {
    check(manualPayments, "Real payments are paused");
    check(!b.payWith || b.payWith === "Test balance", "Choose test balance only");
    const recipient = a === "tip" ? find(s.streams).host : b.id;
    check(s.users.some(x => x.id === recipient && !x.disabled && ["creator", "owner"].includes(x.role)), "Choose a verified channel");
    Manual.spend(s, u, num("amount", 1, 5000), a === "tip" ? "Test Superchat" : "Test membership", id, check);
  }
  if (a === "join" && find(s.rooms).fee) {
    if (manualPayments) {
      const r = find(s.rooms);
      check(!r.announcementOnly, "Booking is not enabled for this event");
      Manual.spend(s, u, r.fee * r.size, "Test slot · " + r.title, id, check);
      b.method = "Manual test credits"; // Set on server, never trust client flags.
    } else {
      check(!live && process.env.ARENA_TEST_FIXTURES === "1", "Paid bookings are paused");
      check(b.method !== "Manual test credits", "Manual test funding is disabled");
    }
  }
  if (live || process.env.ARENA_TEST_FIXTURES !== "1" || manualPayments) {
    check(!["withdraw","payout","decision","demoCredit","revenue","checkOrder","redeem"].includes(a),
      "Payments are paused. No money moved.");
  }
  Work.guard(s, u, b, check);
  if (Work.act(s, u, b, { id, str, check, find })) {
    log(a + " · " + (b.op || "assigned"));
    return u;
  }
  if (
    Arena.handle({
      u,
      s,
      b,
      num,
      str,
      id,
      check,
      find,
      hash,
      entry,
      vid,
      month,
      games,
    })
  ) {
    if (a !== "visit") log(a + " · " + (b.id || ""));
    return u;
  }
  if (Finance.handle(b, s, u, { id, check })) {
    if (a === "decision")
      s.notices.unshift({
        to: find(s.finance.requests).user,
        message: "Withdrawal · " + b.status,
        time: now(),
      });
    if (!["lessonTick", "mediaTick", "history"].includes(a))
      log(a + (b.status ? " · " + b.status : "") + (b.id ? " · " + b.id : ""));
    return u;
  }
  if (a === "checkin") {
    const today = new Date(now() + 19800000).toISOString().slice(0, 10);
    u.days ??= [];
    check(!u.days.includes(today), "Already checked in today");
    u.days.push(today);
    const stats = Arena.stats(s, u);
    if (creator && !Free.enabled)
      for (const [days, reward] of [
        [15, 10],
        [30, 50],
      ])
        if (
          stats.active >= days &&
          !u["bonus" + days] &&
          (days === 15 ||
            s.users.filter((x) => x.follows?.includes(u.id)).length >= 2000)
        ) {
          u["bonus" + days] = true;
          Finance.credit(s, u.id, reward * 100, "Creator milestone", id);
          s.notices.unshift({
            to: u.id,
            time: now(),
            message: "Milestone earned · ₹" + reward,
          });
        }
  } else if (a === "profile") {
    u.name = str("name", 30);
    u.mobile = str("mobile", 18, true);
    u.bio = str("bio", 160, true);
    if (b.photo) {
      check(
        typeof b.photo === "string" &&
          b.photo.length < 90000 &&
          /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(b.photo),
        "Invalid photo",
      );
      u.photo = b.photo;
    } else if (b.pic) {
      delete u.photo;
      check([11, 32, 47, 53, 68].includes(+b.pic));
      u.pic = +b.pic;
    }
  } else if (a === "password") {
    const pass = str("password", 128);
    check(
      pass.length >= 12 &&
        hash(str("current", 128), u.key.split(":")[0]) === u.key,
      "Check your current password and use 12+ new characters.",
    );
    u.key = hash(pass);
    for (const [k, v] of sessions)
      if (v.user === u.id && k !== session) sessions.delete(k);
  } else if (a === "apply") {
    check(u.role === "member");
    check(!host && u.status !== "Pending");
    check(
      /^https:\/\/(www\.)?youtube\.com\/(@|channel\/)/.test(str("channel")) &&
        b.proof,
      "Add your channel and confirm your link",
    );
    u.channel = str("channel");
    u.subs = num("subs", 0, 1e9);
    u.promo = vid(str("video", 1500));
    check(
      Arena.stats(s, u).eligible,
      "Reach 500 new followers in 30 days and 100 views, or 5,000 YouTube subscribers.",
    );
    u.mobile = str("mobile", 18);
    u.status = "Pending";
    u.applied = now();
    s.notices.unshift({
      to: "host",
      message: "Creator application · " + u.name,
      time: now(),
      verify: true,
    });
  } else if (a === "follow") {
    const c = find(s.users);
    check(c.role !== "staff" && c !== u);
    const set = new Set(u.follows || []);
    if (set.has(c.id)) set.delete(c.id);
    else {
      set.add(c.id);
      (u.followAt ??= {})[c.id] ??= now();
    }
    u.follows = [...set];
  } else if (a === "create") {
    check(host);
    check(
      !creator ||
        !s.rooms.some(
          (r) => (!Free.enabled||!r.fee) && r.host === u.id && ["Open", "Live"].includes(r.status),
        ),
      "Close your active room in My rooms before starting another.",
    );
    const game = str("game"),
      mode = str("mode"),
      m = games[game]?.find((x) => x[0] === mode);
    check(m, "Choose a format");
    const cap = num("cap", 2, m[1]);
    const startIn = b.startIn === undefined ? null : Number(b.startIn);
    if (startIn !== null) check([5,10,20,30,60,120,180,240,300].includes(startIn), "Choose a start time between 5 minutes and 5 hours");
    if(Free.enabled)check(startIn!==null,"Select a start time");
    const date = startIn === null ? Date.parse(str("date")) : now() + startIn * 60000;
    check(
      cap % m[2] === 0 && cap >= m[2] * 2 && date > now() - 60000,
      "Check team sizes and start time",
    );
    const fee = num("fee", 0, 10000);
    if (fee) check(!u.demonetized, "Channel monetization paused");
    if (b.entry === "Paid") check(fee > 0, "Set an entry fee");
    check(!fee || b.entry === "Paid" || (process.env.ARENA_TEST_FIXTURES === "1" && !live), "Choose Paid entry");
    const announcementOnly = !!fee && !stagingRooms &&
        (live || process.env.ARENA_TEST_FIXTURES !== "1");
    let podium;
    if(fee && b.prizeFormat==="Podium"){
      check(owner&&stagingRooms,"Podium test awards require an owner sandbox match");
      podium=[num("firstPct",1,100),num("secondPct",0,100),num("thirdPct",0,100)];
      check(podium.reduce((n,v)=>n+v,0)===100,"Podium shares must total 100%");
      check(!podium[2] || cap/m[2]>=3,"Set third place to zero for a two-slot game");
    }
    const previous = b.draftId
        ? (s.drafts || []).find(d => d.id === b.draftId && d.host === u.id)
        : null;
    check(!b.draftId || previous, "Draft unavailable");
    s.rooms.unshift({
      id: previous ? previous.id : id(),
      announcementOnly,
      podium,
      title: Free.enabled && !b.title ? (u.name+" · "+game).slice(0,70):str("title", 70),
      host: u.id,
      game,
      mode,
      quickFree:Free.enabled, size:Free.enabled?1:m[2],
      cap,
      date,
      fee: num("fee", 0, 10000),
      rules: Free.enabled?"Mobile only · Fair play · One entry per player":str("rules", 800),
      // Old API clients can still create a legacy event; new events use private split credentials.
      ...(startIn === null && b.secret ? {secret: str("secret",120,true)} :
        {roomAccessVersion:2, roomId:"", roomPassword:"", roomReleasedAt:0}),
      base: 0,
      players: [],
      status: "Open",
      art:
        game === "VALORANT"
          ? "v"
          : /BGMI|PUBG/.test(game)
            ? "bg"
            : game.includes("Free Fire")
              ? "1"
              : "board",
    });
    if (previous) s.drafts.splice(s.drafts.indexOf(previous), 1);
  } else if (a === "stream") {
    check(u.role !== "staff");
    const game = str("game"),
      video = vid(str("url", 300)),
      title = str("title");
    check(Object.hasOwn(games, game));
    if(Free.enabled){
      check(host && LiveCheck.current(video),"Only verified live streams are allowed.");
      check(!s.streams.some(x=>x.video===video&&x.host!==u.id&&x.liveChecked),"Already listed by another host");
    }
    s.streams = s.streams.filter((v) => v.host !== u.id);
    const live = {
      liveChecked:Free.enabled, id: id(),
      host: u.id,
      title,
      game,
      video,
      format: b.format === "Portrait" ? "Portrait" : "Landscape",
      art: "6",
    };
    s.streams.unshift(live);
    s.notices.unshift({
      time: now(),
      message: u.name + " is live! " + title,
      stream: live.id,
    });
  } else if (a === "end") {
    const v = find(s.streams);
    check(owner || v.host === u.id);
    s.streams = s.streams.filter((x) => x !== v);
  } else if (a === "chat" || a === "tip") {
    const v = find(s.streams);
    check(
      !v.limited || v.host === u.id || u.follows?.includes(v.host),
      "Follow this channel to comment",
    );
    const ban = s.rules?.[v.host]?.bans[u.id];
    check(
      ban !== -1 && !(ban > now()) && !(u.muted > now()),
      "Chat restricted in this channel",
    );
    if (a === "tip") {
      const amount = num("amount", 10, 1000);
      check([10, 20, 50, 100, 200, 1000].includes(amount) && u.id !== v.host);
      entry("Superchat", amount, v.host, 0.7);
      Finance.credit(s, v.host, amount * 70, "Superchat", id);
      s.notices.unshift({
        time: now(),
        to: v.host,
        message: u.name + " sent a Superchat of ₹" + amount,
      });
      s.notices.unshift({
        time: now(),
        to: u.id,
        message:
          "Superchat sent to " + s.users.find((x) => x.id === v.host).name,
      });
    }
    s.chat.push({
      id: id(),
      stream: v.id,
      user: u.id,
      message: str("message", 240),
      time: now(),
      tip: a === "tip" ? Number(b.amount) : 0,
    });
  } else if (a === "membership") {
    const c = find(s.users);
    check(c.role !== "staff" && c.id !== u.id, "Choose a host");
    s.memberships ??= [];
    check(
      !s.memberships.some(
        (m) => m.user === u.id && m.creator === c.id && m.until > now(),
      ),
      "Membership already active",
    );
    s.memberships.unshift({
      id: id(),
      user: u.id,
      creator: c.id,
      amount: num("amount", 59, 5000),
      until: now() + 30 * day,
    });
    check([59, 100, 500, 5000].includes(+b.amount));
    entry("Membership", +b.amount, c.id, 0.7);
    Finance.credit(s, c.id, +b.amount * 70, "Membership", id);
    s.notices.unshift({
      time: now(),
      to: c.id,
      message: u.name + " joined your membership",
    });
    s.notices.unshift({
      time: now(),
      to: u.id,
      message: "Membership activated for " + c.name + " (30 days)",
    });
  } else if (a === "payout") {
    check(creator);
    u.bank = str("bank", 45);
    check(/^\d{4}$/.test(b.last), "Only enter four digits");
    u.last = str("last", 4);
  } else if (a === "claim") {
    check(
      !u.claimed &&
        s.rooms.some((r) => !r.fee && r.players.some((p) => p.user === u.id)),
      "Join a tournament first or check existing rewards",
    );
    u.claimed = true;
    Finance.reward(
      s,
      u.id,
      25,
      "First free tournament registration",
      "first-registration",
      id,
    );
  } else {
    check(
      owner ||
        (a === "review" &&
          u.role === "staff" &&
          ["Approved", "Rejected"].includes(b.status) &&
          find(s.users).status === "Pending" &&
          s.tasks.some(
            (t) =>
              t.kind === "channel" &&
              t.link === b.id &&
              t.worker === u.id &&
              ["Assigned", "In progress"].includes(t.state),
          )),
    );
    if (a === "settings") {
      let channel = str("channel", 120, true)
        .replace(/^https:\/\/(www\.)?youtube.com\/channel\//, "")
        .replace(/\/$/, "");
      check(
        !channel || /^UC[\w-]{22}$/.test(channel),
        "Use a 24-character channel ID starting with UC",
      );
      const group = str("group", 250, true),
        whatsapp = str("whatsapp", 250, true);
      check(
        !group ||
          /^https:\/\/chat\.whatsapp\.com\/[\w-]+(\?[\w=&-]+)?$/.test(group),
        "Check group link",
      );
      check(
        !whatsapp ||
          /^https:\/\/(www\.)?whatsapp\.com\/channel\/[\w-]+\/?$/.test(
            whatsapp,
          ),
        "Check WhatsApp channel link",
      );
      if (channel !== s.config.channel) {
        s.config.videos = [];
        s.streams = s.streams.filter((v) => v.host !== "host");
      }
      Object.assign(s.config, { channel, group, whatsapp });
    } else if (a === "publish") {
      const video = vid(str("url", 300));
      check(
        !s.config.videos.some((v) => v.video === video),
        "Already published",
      );
      s.config.videos.unshift({
        id: id(),
        title: str("title"),
        video,
        kind:
          b.kind === "Live" ? "Live" : b.kind === "Shorts" ? "Shorts" : "Video",
      });
    } else if (a === "unpublish")
      s.config.videos = s.config.videos.filter((v) => v.id !== b.id);
    else if (a === "review") {
      const c = find(s.users);
      check(
        !["owner", "staff"].includes(c.role) &&
          ["Approved", "Rejected", "Revoked"].includes(b.status),
      );
      if (b.status === "Approved") {
        check(Arena.stats(s, c).eligible && c.status === "Pending");
        c.role = "creator";
        c.code = id().slice(0, 8).toUpperCase();
      } else {
        c.role = "member";
        delete c.code;
        s.streams = s.streams.filter((v) => v.host !== c.id);
      }
      c.status = b.status;
      s.notices.unshift({
        to: c.id,
        message: "Creator verification · " + b.status,
        time: now(),
        approved: b.status === "Approved",
      });
    } else if (a === "remove") s.chat = s.chat.filter((x) => x.id !== b.id);
    else if (a === "resolve") find(s.tickets).status = "Resolved";
    else if (a === "notice")
      s.notices.unshift({ time: now(), message: str("message", 300) });
    else if (a === "revenue") {
      const c = find(s.users);
      check(c.role === "creator" && !c.demonetized);
      const gross = num("amount", 1, 1000000);
      const rate = Arena.stats(s, c).rate;
      entry("Website ads", gross, c.id, rate);
      Finance.credit(
        s,
        c.id,
        Math.round(gross * 100 * rate),
        "Owner-recorded demo revenue share",
        id,
      );
    } else check(false);
  }
  log(a + (b.id ? " · " + b.id : "") + (b.status ? " · " + b.status : ""));
  return u;
}
const server = http.createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Content-Security-Policy",
    "font-src 'self' data:; default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https://i.ytimg.com data:; frame-src https://www.youtube.com https://www.youtube-nocookie.com; media-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  );
  try {
    const path = req.url.split("?")[0];
    if (path === "/healthz" && req.method === "GET") return res.end("ok");
    if (
      live &&
      !publicTest && process.env.PILOT_PASSWORD &&
      path === "/" &&
      req.method === "GET"
    )
      return Ads.serve("/play-guide", res);
    if (
      live &&
      !publicTest && process.env.PILOT_PASSWORD &&
      !["/play-guide", "/style.css", "/ads.txt", "/paytm-return"].includes(path)
    ) {
      const expected = Buffer.from(
        "Basic " +
          Buffer.from("preview:" + process.env.PILOT_PASSWORD).toString(
            "base64",
          ),
      );
      const sent = Buffer.from(req.headers.authorization || "");
      if (
        sent.length !== expected.length ||
        !crypto.timingSafeEqual(sent, expected)
      ) {
        res.writeHead(401, {
          "WWW-Authenticate": 'Basic realm="ArenaPass pilot"',
        });
        return res.end("Private preview");
      }
    }
    if (["GET","HEAD"].includes(req.method) && path === "/favicon.ico") {
      res.writeHead(301, {Location:"/arena.png"});
      return res.end();
    }
    if (req.method === "HEAD" && ["/arena.png","/arenapass-logo.png"].includes(path)) {
      res.writeHead(200, {"Content-Type":"image/png","Content-Length":fs.statSync("public"+path).size});
      return res.end();
    }
    if (req.method === "HEAD" && path === "/ads.txt") {
      if (!Ads.serve(path, res)) res.writeHead(404).end();
      return;
    }
    if (path === "/paytm-return") {
      req.resume();
      res.writeHead(303, { Location: "/app" });
      return res.end();
    }
    if (req.method === "GET") {
      if(Free.enabled&&["/","/app","/index.html"].includes(path))countVisit(req,res);
      if(path==="/" && !/[?&](ref|verified|tournament|invite|code|error|google)=/.test(req.url)) return Ads.home(res,s,online);
      if (Ads.serve(path, res, s)) return;
      if (["/admin","/owner","/staff","/creator","/app","/index.html"].includes(path))res.setHeader("X-Robots-Tag","noindex");

      if (["/google", "/google-email", "/google-callback"].includes(path))
        return await Google.handle(req, res, root, id, check);
      const file =
        ["/", "/owner", "/admin", "/app", "/staff", "/creator"].includes(
          path,
        ) || /^\/channel\/[\w-]+$/.test(path)
          ? "/index.html"
          : path;
      if (
        !/^\/(media\/)?[\w-]+\.(js|css|html|png|webp|jpg|ttf|woff2|mp4|mp3)$/.test(
          file,
        ) ||
        !fs.existsSync("public" + file)
      ) {
        res.writeHead(404);
        return res.end();
      }
      res.setHeader(
        "Content-Type",
        {
          mp4: "video/mp4", mp3: "audio/mpeg",
          js: "text/javascript",
          css: "text/css",
          html: "text/html",
          ttf: "font/ttf",
          woff2: "font/woff2",
          jpg: "image/jpeg",
          png: "image/png",
          webp: "image/webp",
        }[file.split(".").pop()],
      );
      if (file.endsWith(".mp4") || file.endsWith(".mp3")) {
        const fileName = "public" + file,
          size = fs.statSync(fileName).size;
        res.setHeader("Accept-Ranges", "bytes");
        const reqRange = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
        const start = reqRange ? +reqRange[1] : 0,
          end = reqRange?.[2] ? Math.min(+reqRange[2], size - 1) : size - 1;
        if (start > end || start >= size) {
          res.writeHead(416, { "Content-Range": "bytes */" + size });
          return res.end();
        }
        res.setHeader("Content-Length", end - start + 1);
        if (reqRange) {
          res.statusCode = 206;
          res.setHeader(
            "Content-Range",
            "bytes " + start + "-" + end + "/" + size,
          );
        }
        const input = fs.createReadStream(fileName, { start, end });
        res.on("close", () => input.destroy());
        input.on("error", () => res.destroy());
        return input.pipe(res);
      }
      if (file === "/index.html") return res.end(Ads.appHTML(req,res));
      const bytes = fs.readFileSync("public" + file);
      return res.end(bytes);
    }
    if (path === "/api/help") {
      res.setHeader("Content-Type","application/json");
      if (req.method!=="POST" || req.headers["content-type"]!=="application/json" ||
          !(live?[origin]:[root,"http://localhost:"+port]).includes(req.headers.origin)){
        res.writeHead(403);return res.end("{}");
      }
      const session=sessions.get(req.headers.cookie?.match(/(?:^|; )ap=([a-f0-9]+)/)?.[1]);
      const current=session && now()-session.time<28800000 && s.users.find(x=>x.id===session.user&&!x.disabled);
      if(!current){res.writeHead(401);return res.end("{}")}
      let raw="";req.setEncoding("utf8");
      for await(const part of req){raw+=part;if(raw.length>2500){res.writeHead(413);return res.end("{}")}}
      try{
        const answer=await require("./lib/assistant").answer(current,JSON.parse(raw));
        return res.end(JSON.stringify({answer}));
      }catch{return res.end("{}")}
    }
    check(
      /^\/api\/(app|creator|admin|staff)$/.test(path) &&
        req.method === "POST" &&
        (live ? [origin] : [root, "http://localhost:" + port]).includes(
          req.headers.origin,
        ) &&
        req.headers["content-type"] === "application/json",
    );
    let raw = "";
    req.setEncoding("utf8");
    for await (const chunk of req) {
      raw += chunk;
      check(raw.length < 2250000, "Attachment too large");
    }
    const body=JSON.parse(raw);
    if(Free.enabled && body.action==="stream"){
      const session=req.headers.cookie?.match(/(?:^|; )ap=([a-f0-9]+)/)?.[1], t=sessions.get(session);
      check(t && now()-t.time<=28800000,"Sign in first");
      await LiveCheck.publish(s.users.find(x=>x.id===t.user),vid(String(body.url).trim()));
    }
    return await exclusive(async () => {
    if(Free.enabled)expireRooms();
    let b = body,
      session = req.headers.cookie?.match(/(?:^|; )ap=([a-f0-9]+)/)?.[1],
      t = sessions.get(session);
    if (t && now() - t.time > 28800000) sessions.delete(session);
    b.googleEmail = Google.record(req)?.email;
    let u = s.users.find((v) => v.id === sessions.get(session)?.user);
    if (u?.disabled) {
      sessions.delete(session);
      u = null;
    }
    if (t) {
      t.time = now();
      t.stream = b.view || null;
    }
    const scope = path.split("/").pop();
    if (!allows(scope, b.action, u)) {
      res.writeHead(403, { "Content-Type": "application/json" });
      return res.end(
        JSON.stringify({ error: "Access denied for this workspace" }),
      );
    }
    if(Free.enabled)Free.guard(s,b,check);
    const save = () => write.run(JSON.stringify(s));
    const json = (x) => {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(x));
    };
    if (["requestReset","finishReset"].includes(b.action)) {
      const email=String(b.email||"").trim().toLowerCase();
      check(email.length<=120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),"Enter a valid email address.");
      const account=s.users.find(x=>x.email===email && !x.disabled && ["member","creator"].includes(x.role));
      if(b.action==="requestReset"){
        Mail.requestReset(email,account);
        return json({ok:true});
      }
      const password=typeof b.password==="string"?b.password.trim():"";
      check(password.length>=12 && password.length<=128 && password===b.confirm,"Passwords must match and contain 12 to 128 characters.");
      check(Mail.consumeReset(email,account,b.code),"Invalid or expired code. Check your email or request a new code.");
      const before=JSON.stringify(s);
      try{
        account.key=hash(password);
        account.emailVerified=true;
        delete account.mailChallenge;
        await save();
      }catch(e){s=JSON.parse(before);throw e}
      for(const [key,session] of sessions)if(session.user===account.id)sessions.delete(key);
      attempts.delete(email);
      return json({ok:true});
    }
    if (b.action === "backup") {
      check(
        scope === "admin" &&
          u?.role === "owner" &&
          hash(String(b.password || ""), u.key.split(":")[0]) === u.key,
        "Check owner password",
      );
      const dir = fs.mkdtempSync(
        require("node:path").join(require("node:os").tmpdir(), "ap-copy-"),
      );
      const file = dir + "/backup.sqlite";
      try {
        if (postgres) {
          const copy = new DatabaseSync(file);
          try {
            copy.exec("CREATE TABLE arena(id INTEGER PRIMARY KEY,data TEXT)");
            copy.prepare("INSERT INTO arena VALUES(1,?)").run(JSON.stringify(s));
          } finally { copy.close(); }
        } else db.exec("VACUUM INTO '" + file.replaceAll("'", "''") + "'");
        res.writeHead(200, {
          "Cache-Control": "no-store",
          "Content-Type": "application/octet-stream",
          "Content-Disposition": "attachment; filename=arena-backup.sqlite",
        });
        return res.end(fs.readFileSync(file));
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }
    if (b.action === "sendCode" || b.action === "verifyCode") {
      check(u && ["creator", "member"].includes(u.role));
      if (b.action === "sendCode") {
        const mail = Mail.prepare(u);
        await save();
        await Mail.send(mail);
      } else {
        const valid = Mail.confirm(u, b.code);
        await save();
        check(
          valid,
          "Invalid or expired code. Request another after one minute.",
        );
      }
      return json(
        snapshot(
          s.users.find((x) => x.id === u.id),
          scope,
        ),
      );
    }
    if (
      live &&
      Mail.ready() &&
      u &&
      ["member", "creator"].includes(u.role) &&
      !u.emailVerified &&
      !u.googleVerified &&
      ![
        "login",
        "logout",
        "state",
        "register",
        "discover",
        "password",
        "verifyStreak",
      ].includes(b.action)
    )
      throw Error("Verify your email before continuing");
    if (["topup", "checkOrder"].includes(b.action) || b.payWith === "Paytm")
      throw Error("External checkout is disabled. Use owner-approved test funding requests.");
    if (b.action === "discover") {
      const result = await YouTube.discover(b, s.config);
      res.setHeader("Content-Type", "application/json");
      return res.end(JSON.stringify(result));
    }
    if (b.action !== "state" || Free.enabled && Free.due(u)) {
      const before = JSON.stringify(s);
      try {
        if(b.action!=="state") u = act(b, u, session, res, s);
        if(Free.enabled){
          Free.visit(s,u,id);
          if(b.action==="winner")for(const p of s.rooms.find(x=>x.id===b.id).players)if(p.played)Free.qualify(s,s.users.find(v=>v.id===p.user),id);
          if(b.action==="checkin")Free.qualify(s,u,id);
        }
        Finance.after(b, s, u, id);
        Work.sync(s, id, u, b);
        if (b.action === "register" && Mail.ready() && !u.googleVerified) {
          const mail = Mail.prepare(u);
          Mail.send(mail).catch(() =>
            console.warn(
              "Verification email could not be delivered. Check Resend domain and sender.",
            ),
          );
        }
        await write.run(JSON.stringify(s));
      } catch (e) {
        s = JSON.parse(before);
        throw e;
      }
    }
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(snapshot(u, scope)));
    });
  } catch (e) {
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: e.message, signupCode:e.signupCode }));
  }
});
// Use the next free port automatically when running with the default settings.
// Always keep the origin check and displayed links in sync with the actual port.
server.on("error", (error) => {
  if (error.code === "EADDRINUSE" && !explicitPort && port !== 0) {
    const previousPort = port;
    port = port < 3010 ? port + 1 : 0;
    console.log(
      "Port " +
        previousPort +
        " is in use. Trying " +
        (port ? "port " + port : "an available port") +
        "...",
    );
    setImmediate(() => server.listen(port, live ? "0.0.0.0" : "127.0.0.1"));
    return;
  }
  if (error.code === "EADDRINUSE") {
    console.error(
      "Port " +
        port +
        " is already in use. Stop the older server with Ctrl+C, or remove PORT from .env / clear $env:PORT for automatic port selection.",
    );
  } else {
    console.error("Could not start ArenaPass: " + error.message);
  }
  process.exit(1);
});
server.once("listening", () => {
  port = server.address().port;
  root = origin || "http://127.0.0.1:" + port;
  const notifyStreaks = Streak.scheduler(
    () => Free.enabled?{...s,users:s.users.filter(x=>x.role==="creator")}:s,
    () => write.run(JSON.stringify(s)),
  );
  const run = () =>
    exclusive(notifyStreaks).catch(() =>
      console.warn("Unable to process streak reminders"),
    );
  run();
  setInterval(run, 60000).unref();
  console.log("\nArenaPass is running!");
  console.log("Account storage: " + dbPath + " · " + (saved ? "existing accounts loaded" : "new database initialized") + " · " + s.users.length + " accounts");
  console.log("User dashboard:    " + root + "/app");
  console.log("Creator dashboard: " + root + "/creator");
  console.log("Staff dashboard:   " + root + "/staff");
  console.log("Owner dashboard:   " + root + "/admin");
  console.log("Keep this terminal open. Press Ctrl+C to stop the server.\n");
  if (process.argv.includes("--open") && process.platform === "win32") {
    const { spawn } = require("node:child_process");
    // URL consists only of localhost and the selected numeric port.
    const browser = spawn("cmd.exe", ["/d", "/c", "start", "", root + "/app"], {
      windowsHide: true,
      stdio: "ignore",
      detached: true,
    });
    browser.on("error", () =>
      console.log("Open the user dashboard URL above in your browser."),
    );
    browser.unref();
  }
});
server.listen(port, live ? "0.0.0.0" : "127.0.0.1");

}
main().catch(error => { console.error(error.message); process.exit(1); });
