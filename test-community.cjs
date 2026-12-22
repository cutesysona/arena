const assert = require("node:assert/strict"),
  { spawn } = require("node:child_process"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "arena-test-"));
for (const name of ["server.js", "games.json", "lib", "public"])
  fs.cpSync(path.join(__dirname, name), path.join(dir, name), {
    recursive: true,
  });
let root;
fs.writeFileSync(path.join(dir, "offset"), "0");
fs.writeFileSync(
  path.join(dir, "clock.cjs"),
  "const real=Date.now;Date.now=()=>real()+Number(require('fs').readFileSync(__dirname+'/offset','utf8'))",
);
const proc = spawn(
  process.execPath,
  ["--require", path.join(dir, "clock.cjs"), path.join(dir, "server.js")],
  {
    env: {
      ...process.env,
      ARENA_LIVE: "0",
      ARENA_TEST_FIXTURES: "0",
      PAYTM_MODE: "off",
      RESEND_API_KEY: "",
      PORT: "0",
      ARENA_UPI: "test@bank",
      OWNER_PASSWORD: "ExampleTestOwner!",
      YOUTUBE_API_KEY: "",
    },
    stdio: "pipe",
  },
);
let cookies = {};
async function call(actor, scope, action, fields = {}, status = 200) {
  const r = await fetch(root + "/api/" + scope, {
    method: "POST",
    headers: {
      Origin: root,
      "Content-Type": "application/json",
      Cookie: cookies[actor] || "",
    },
    body: JSON.stringify({ action, ...fields }),
  });
  if (r.headers.get("set-cookie"))
    cookies[actor] = r.headers.get("set-cookie").split(";")[0];
  const d = await r.json();
  assert.equal(r.status, status, JSON.stringify(d).slice(0, 200));
  return d;
}
async function main() {
  await new Promise((resolve, reject) => {
    let output = "";
    proc.stdout.on("data", (chunk) => {
      output += chunk;
      const match =
        /Owner dashboard:\s+(http:\/\/127\.0\.0\.1:\d+)\/admin/.exec(output);
      if (match) {
        root = match[1];
        resolve();
      }
    });
    proc.once("exit", (code) =>
      reject(new Error("Server stopped: " + code + "\n" + output)),
    );
  });
  for (const p of ["/app", "/admin", "/creator"])
    assert.equal((await fetch(root + p)).status, 200);
  await call("anon", "admin", "state", {}, 403);
  await call("o", "app", "login", {
    email: "owner",
    password: "ExampleTestOwner!",
  });
  let a = await call("o", "admin", "state");
  assert(a.users.length > 0);
  let m = await call("m", "app", "register", {
    name: "Test user",
    email: "member@example.test",
    password: "demo-password",
    confirm: "demo-password",
    mobile: "9000000000",
  });
  const uid = m.me.id;

  assert.equal(m.finance.wallet.available, 0);
  assert.equal(m.stage, false);
  for (const act of ["withdraw", "membership", "tip", "redeem", "checkOrder"])
    await call("m", "app", act, {}, 400);
  const app = (who, act, b, status) => call(who, "app", act, b, status);
  const register = async (who) =>
    (
      await app(who, "register", {
        ref: m.me.invite,
        name: who,
        email: who + "@example.test",
        mobile: "9000000001",
        password: "TestPass101",
        confirm: "TestPass101",
      })
    ).me.id;
  const mod = await register("mod"),
    guest = await register("guest");
  assert.equal((await app("m", "state")).finance.points, 50);
  const post = {
    title: "Short",
    url: "https://youtube.com/shorts/abcdefghijk",
    kind: "Shorts",
  };
  await app("m", "publish", post, 403);
  await call("o", "admin", "publish", post);
  await app("m", "post", post);
  const id = (await app("m", "stream", { ...post, game: "Free Fire" }))
    .streams[0].id;
  const rule = (who, target, op, status) =>
    app(who, "moderate", { id, target, op }, status);
  await rule("guest", mod, "grant", 400);
  await rule("m", mod, "grant");
  await rule("mod", guest, "grant", 400);
  await rule("mod", uid, "hide", 400);
  const chat = (status) =>
    app("guest", "chat", { id, message: "hello" }, status);
  await chat();
  for (const minutes of ["1", "5", "60", "1440"]) {
    await rule("mod", guest, minutes);
    await chat(400);
  }
  await rule("mod", guest, "hide");
  assert(!(await app("m", "state")).chat.some((x) => x.user === guest));
  const other = (await app("mod", "stream", { ...post, game: "Free Fire" }))
    .streams[0].id;
  await app("guest", "chat", { id: other, message: "allowed" });
  await rule("mod", guest, "restore");
  await chat();
  await rule("m", mod, "revoke");
  await rule("mod", guest, "hide", 400);
  await app("guest", "end", { id }, 400);
  await app("m", "end", { id });
  const ad = (await app("m", "campaign", post)).ads[0];
  assert.equal(ad.status, "Pending");
  await app("guest", "impression", { id: ad.id }, 400);
  await call("o", "admin", "campaignDecision", { id: ad.id, status: "Active" });
  for (const act of ["exposure", "impression", "impression"])
    await app("guest", act, { id: ad.id });
  const active = (await app("m", "state")).ads[0];
  assert.equal(active.count, 1);
  assert.equal(active.reach, 1);
  assert.equal(active.until - active.start, 4 * 86400000);
  const F = require("./lib/finance");
  const old = {
    users: [],
    finance: {
      cash: [
        { user: uid, delta: 20000, reason: "Starting test balance (demo)" },
        { user: uid, delta: 1000, reason: "Coins" },
      ],
      requests: [],
    },
  };
  assert.equal(F.wallet(old, uid).available, 1000);
  await app("m", "deposit", { amount: 100 }, 403);
  await app("m", "topup", { amount: 200 }, 400);
  const draft = {
    entry: "Paid",
    fee: 20,
    title: "Published cup",
    game: "Free Fire",
    mode: "Battle Royale · Solo",
    cap: 48,
    date: new Date(Date.now() + 3600000).toISOString(),
    rules: "Mobile only",
  };
  await app("m", "create", draft, 403);
  assert.equal((await call("o", "admin", "create", draft)).drafts.length, 0);
  const announced = (await app("m", "state")).rooms.find(r => r.title === draft.title);
  assert(announced.announcementOnly);
  await app("m", "join", {id: announced.id, slot: 1, uid: "123", gameId: "Player", mobile: "on", method: "Wallet"}, 400);
  await call("o", "admin", "manage", {id: announced.id, status:"Live", secret:""});
  assert.equal((await app("m", "state")).rooms.find(r=>r.id===announced.id).status, "Live");
  await call("o","admin","manage",{id:announced.id,status:"Live"});
  for (const actor of ["guest","m","o"]) {
    const notices=(await app(actor,"state")).notices.filter(x=>x.tournamentLive&&x.room===announced.id);
    assert.equal(notices.length,1);
    assert.equal(notices[0].to,null);
    assert.equal(notices[0].message,"Published cup is live!");
  }
  // Manual split room credentials are independent from match status and never public.
  const free = {...draft, title:"Manual room", entry:"Free", fee:0, startIn:20};
  delete free.date;
  await call("o","admin","create",{...free,startIn:301},400);
  const made=(await call("o","admin","create",free)).rooms.find(r=>r.title===free.title);
  assert(made.date>Date.now()+19*60000 && made.date<=Date.now()+20*60000+2000);
  assert.equal(made.roomAccessVersion,2);
  const rid=made.id, roomState=async(who)=>(await app(who,"state")).rooms.find(r=>r.id===rid);
  const creds={id:rid,roomId:"LOCAL-ROOM-52",roomPassword:"TEST-PW-52"};
  await call("o","admin","releaseRoomAccess",{id:rid},400);
  await app("m","saveRoomAccess",creds,403);
  await call("o","admin","saveRoomAccess",creds);
  assert.equal((await roomState("m")).roomId,null);
  await app("m","join",{id:rid,slot:1,uid:"112233",gameId:"Test player",mobile:"on",method:"Free"});
  assert.equal((await roomState("m")).roomPassword,null);
  await call("o","admin","releaseRoomAccess",{id:rid});
  assert.equal((await roomState("m")).roomId,creds.roomId);
  assert.equal((await roomState("m")).roomPassword,creds.roomPassword);
  assert.equal((await roomState("guest")).roomPassword,null);
  assert.equal((await roomState("anon")).roomId,null);
  const ns=(await app("m","state")).notices.filter(n=>n.room===rid && n.message.includes("ready!"));
  assert.equal(ns.length,1);
  assert(!JSON.stringify(ns).includes(creds.roomPassword));
  await call("o","admin","releaseRoomAccess",{id:rid},400);
  await app("mod","join",{id:rid,slot:2,uid:"445566",gameId:"Late player",mobile:"on",method:"Free"});
  assert.equal((await roomState("mod")).roomPassword,creds.roomPassword);
  await call("o","admin","manage",{id:rid,status:"Open"});
  assert.equal((await roomState("m")).roomPassword,creds.roomPassword);
  await call("o","admin","saveRoomAccess",{...creds,roomPassword:"CHANGED-52"});
  assert.equal((await roomState("m")).roomPassword,null);
  await call("o","admin","releaseRoomAccess",{id:rid});
  assert.equal((await roomState("m")).roomPassword,"CHANGED-52");
  await call("o","admin","manage",{id:rid,status:"Completed"});
  assert.equal((await roomState("m")).roomPassword,null);
  await call("o","admin","saveRoomAccess",creds,400);
  await call("o","admin","saveRoomAccess",{...creds,id:announced.id});
  await call("o","admin","releaseRoomAccess",{id:announced.id},400);
  console.log("PASS quick schedule, separate credentials, manual release, notification, edit, late booking, private access and paid guard");
  for (const name of ["agent", "other"]) {
    const creds = {
      name,
      email: name + "@test.test",
      password: "TestAgentPassword",
    };
    await call("o", "admin", "staffAccount", creds);
    await app(name, "login", creds);
  }
  await app("m", "apply", {
    channel: "https://www.youtube.com/@sample",
    video: "https://youtube.com/watch?v=abcdefghijk",
    subs: 5100,
    mobile: "9000000000",
    proof: "on",
  });
  const who = (await call("agent", "staff", "state")).users.length
    ? "agent"
    : "other";
  const peer = who === "agent" ? "other" : "agent";
  const review = { id: uid, status: "Approved" };
  assert.equal((await call(peer, "staff", "state")).users.length, 0);
  await call(peer, "staff", "review", review, 400);
  assert(
    (await call(who, "staff", "review", review)).tasks.some(
      (t) => t.kind === "channel" && t.state === "Done",
    ),
  );
  const created = await call("m", "creator", "create", draft);
  const creatorCup = created.rooms.find(r => r.host===uid);
  assert(creatorCup.announcementOnly);
  assert.equal((await call("o", "admin", "state")).drafts.length, 0);
  await call("m", "creator", "manage", {id:creatorCup.id,status:"Completed",secret:""});
  const toggle = { id: uid, paused: true };
  await call(who, "staff", "monetization", toggle, 403);
  await call("m", "creator", "monetization", toggle, 403);
  const admin = await call("o", "admin", "monetization", toggle);
  assert(admin.system.gateway.includes("disabled"));
  assert(!(await app("m", "state")).system);
  assert(!(await app("m", "state")).paymentDiagnostic);
  await call("m", "creator", "create", draft, 400);
  await call("o", "admin", "monetization", { id: uid, paused: false });
  const updated = await call("m", "creator", "create", draft);
  assert.equal(updated.rooms.filter(r=>r.host===uid).length, 2);
  assert(updated.rooms.filter(r=>r.host===uid).every(r=>r.announcementOnly));
  await call("o", "admin", "review", { id: uid, status: "Revoked" });
  await call("m", "creator", "create", draft, 403);
  assert.equal((await app("m", "state")).me.id, uid);
  console.log(
    "PASS public announcements, manual funding disabled, staff review and isolation",
  );
  console.log(
    "PASS zero startup, credit exclusion, payment pause, referrer, publishing permissions, moderation isolation, stop live and promotion deduplication",
  );
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (proc.exitCode === null && proc.signalCode === null) {
      const stopped = require("node:events").once(proc, "close");
      proc.kill();
      await stopped;
    }
    fs.rmSync(dir, { recursive: true, force: true });
  });
