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
      ARENA_TEST_FIXTURES: "1",
      ...process.env,
      PORT: "0",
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
  assert.equal(m.finance.wallet.available, 20000);
  assert(!m.users.length);
  await call("m", "admin", "state", {}, 403);
  await call("m", "creator", "state", {}, 403);
  await call("m", "app", "settings", {}, 403);
  await call(
    "m",
    "app",
    "withdraw",
    { amount: "99.99", destination: "test UPI 1234" },
    400,
  );
  m = await call("m", "app", "withdraw", {
    amount: "150.05",
    destination: "test UPI 1234",
  });
  let w = m.finance.requests[0];
  assert.equal(w.fee, 1501);
  assert.equal(w.net, 13504);
  assert.equal(m.finance.wallet.available, 4995);
  await call(
    "m",
    "app",
    "withdraw",
    { amount: "100", destination: "test" },
    400,
  );
  await call(
    "o",
    "admin",
    "decision",
    { id: w.id, status: "Paid", reference: "demo1", note: "test" },
    400,
  );
  await call("o", "admin", "decision", {
    id: w.id,
    status: "Rejected",
    note: "rejected test",
  });
  m = await call("m", "app", "state");
  assert.equal(m.finance.wallet.available, 20000);
  m = await call("m", "app", "withdraw", {
    amount: 100,
    destination: "test UPI 1234",
  });
  w = m.finance.requests[0];
  await call("o", "admin", "decision", {
    id: w.id,
    status: "Approved",
    note: "reviewed",
  });
  await call("o", "admin", "decision", {
    id: w.id,
    status: "Paid",
    reference: "TEST-001",
    note: "demo transfer",
  });
  m = await call("m", "app", "state");
  assert.equal(m.finance.wallet.available, 10000);
  assert.equal(m.finance.requests[0].events.length, 3);
  m = await call("m", "app", "checkin");
  assert.equal(m.finance.points, 10);
  await call("m", "app", "checkin", {}, 400);
  await call("m", "app", "redeem", { points: 100 }, 400);
  const c = await call("c", "app", "login", {
    email: "sona@example.test",
    password: "CreatorDemo24!",
  });
  await call("c", "creator", "state");
  await call("c", "admin", "state", {}, 403);
  await call(
    "c",
    "creator",
    "decision",
    { id: w.id, status: "Paid", note: "bad" },
    403,
  );
  await call("o", "admin", "demoCredit", {
    id: uid,
    amount: 120,
    note: "test funding",
  });
  await call("o", "admin", "stream", {
    title: "Live test",
    game: "Free Fire",
    url: "https://youtu.be/ycy2-K_M4gk",
  });
  m = await call("m", "app", "state");
  const stream = m.streams.find((x) => x.title === "Live test");
  assert(m.notices.some((x) => x.stream === stream.id));
  m = await call("m", "app", "tip", {
    id: stream.id,
    amount: 10,
    message: "test tip",
  });
  assert(m.notices.some((x) => x.message.includes("Superchat")));
  m = await call("m", "app", "membership", { id: "host", amount: 59 });
  assert(m.memberships.length === 1);
  assert.equal(m.ledger.find((x) => x.type === "Membership").share, 41.3);
  assert.equal(m.ledger.find((x) => x.type === "Superchat").share, 7);
  await call("m", "app", "membership", { id: "host", amount: 59 }, 400);
  m = await call("m", "app", "history", { video: "ycy2-K_M4gk" });
  assert.equal(m.finance.history.length, 1);
  const other = await call("c", "creator", "state");
  assert(!other.finance.history.length);
  assert(!other.finance.requests.some((x) => x.user === uid));
  await call("m", "app", "clearHistory");
  assert.equal((await call("m", "app", "state")).finance.history.length, 0);
  let y = await call("m", "app", "discover", { mode: "Trending" });
  assert(!y.configured && y.items.length > 0);
  a = await call("o", "admin", "state");
  assert(a.finance.requests.length === 2);
  assert(a.notices.some((x) => x.message.includes("membership")));
  console.log(
    "PASS routes, roles, balance reservation, fee precision, reject/release, approval/payment, audit, check-in, notifications, Superchat, membership, private history and fallback discovery",
  );
  const admin = (action, fields, status) =>
    call("o", "admin", action, fields, status);
  const creator = (action, fields, status) =>
    call("c", "creator", action, fields, status);
  const staff = (action, fields, status) =>
    call("w", "staff", action, fields, status);
  const account = {
    name: "Agent",
    email: "worker@test.test",
    password: "TestAgentPassword",
  };
  await admin("staffAccount", account);
  await call("w", "app", "login", account);
  await staff("decision", {}, 403);
  await call("w", "admin", "state", {}, 403);
  const room = {
    game: "Free Fire",
    mode: "Battle Royale · Solo",
    cap: 4,
    title: "Test paid",
    rules: "Mobile only",
    fee: 20,
    date: new Date(Date.now() + 3600000).toISOString(),
    secret: "PRIVATE",
  };
  const created = await creator("create", room),
    match = created.rooms[0].id;
  await creator("create", room, 400);
  const members = [],
    requests = [];
  for (let j = 1; j <= 4; j++) {
    const who = "new" + j;
    let x = await call(who, "app", "register", {
      name: who,
      email: who + "@example.test",
      password: "TestPassword",
      confirm: "TestPassword",
      mobile: "9000000001",
    });
    members.push(x.me.id);
    const entry = {
      id: match,
      uid: "uid" + j,
      gameId: who,
      method: "Wallet",
      slot: j,
      code: "SONAVIP",
      mobile: "on",
    };
    if (j === 2) await call(who, "app", "join", { ...entry, slot: 1 }, 400);
    x = await call(who, "app", "join", entry);
    assert.equal(x.rooms[0].secret, null);
    assert.equal(x.finance.wallet.available, 18000);
    if (j === 1) await creator("pass", { id: match, user: x.me.id }, 400);
    if (j <= 2) {
      x = await call(who, "app", "withdraw", {
        amount: 100,
        destination: "UPI ending 1234",
      });
      requests.push(x.finance.requests[0].id);
    }
  }
  for (const id of requests)
    a = await admin("decision", { id, status: "Approved", note: "ok" });
  const total = (status) =>
    a.finance.requests
      .filter((r) => requests.includes(r.id) && r.status === status)
      .reduce((n, r) => n + r.net, 0);
  assert.equal(total("Approved"), 18000);
  assert.equal(total("Paid"), 0);
  for (const id of requests)
    a = await admin("decision", {
      id,
      status: "Paid",
      note: "paid",
      reference: "TEST" + id,
    });
  assert.equal(total("Paid"), 18000);
  for (let j = 0; j < 4; j++)
    await creator("pass", { id: match, user: members[j] }, j === 3 ? 400 : 200);
  const advance = (ms) =>
    fs.writeFileSync(path.join(dir, "offset"), String(ms));
  advance(56 * 60000);
  assert.equal((await call("new1", "app", "state")).rooms[0].secret, "PRIVATE");
  assert.equal((await call("anon", "app", "state")).rooms[0].secret, null);
  assert.equal((await staff("state")).rooms[0].secret, null);
  await creator("manage", { id: match, status: "Completed" });
  const file =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
  assert((await call("new1", "app", "state")).rooms[0].needsProof);
  assert(!(await call("anon", "app", "state")).rooms[0].needsProof);
  await call("new1", "app", "proof", { id: match, rank: 1, kills: 3, file });
  assert(!(await call("new1", "app", "state")).rooms[0].needsProof);
  await call("new4", "app", "proof", { id: match, rank: 4, kills: 0, file });
  await admin("cashback", { id: match, user: members[3] });
  await admin("cashback", { id: match, user: members[3] }, 400);
  await creator("report", { id: match, file, message: "Result" });
  await staff("settle", { id: match }, 400);
  advance(90 * 60000);
  await call(
    "new1",
    "app",
    "proof",
    { id: match, rank: 2, kills: 1, file },
    400,
  );
  for (const user of members) await staff("receipt", { id: match, user });
  let st = await staff("settle", { id: match });
  assert(
    !st.logs.length &&
      !st.ledger.length &&
      !st.finance.accounts.length &&
      !st.finance.requests.length,
  );
  await staff("settle", { id: match }, 400);
  assert.equal(
    (await call("new1", "app", "state")).finance.cashLedger[0].delta,
    5600,
  );
  assert.equal((await creator("state")).finance.cashLedger[0].delta, 800);
  const ticket = (
    await call("new1", "app", "support", {
      subject: "Prize",
      message: "Please help",
    })
  ).tickets[0].id;
  await staff("reply", { id: ticket, message: "Resolved" });
  await staff("resolve", { id: ticket });
  st = await call("new1", "app", "reply", { id: ticket, message: "Thanks" });
  assert.equal(st.tickets[0].messages.length, 3);
  assert.equal(st.tickets[0].status, "Active");
  await call("new2", "app", "reply", { id: ticket, message: "Private" }, 400);
  await admin("ban", { id: ticket, days: 1 });
  await call("new1", "app", "reply", { id: ticket, message: "Hi" }, 400);
  await admin("ban", { id: ticket, days: 0 });
  const squad = (
    await admin("create", {
      ...room,
      mode: "Battle Royale · Squad",
      cap: 48,
      title: "Finals",
      date: new Date(Date.now() + 4 * 3600000).toISOString(),
    })
  ).rooms[0];
  const lineup = (slot) => ({
    id: squad.id,
    slot,
    mobile: "on",
    method: "Wallet",
    ...Object.fromEntries(
      Array.from({ length: 4 }, (_, j) => [
        ["uid" + (j || ""), "id" + slot + j],
        ["gameId" + (j || ""), "Gamer" + slot + j],
      ]).flat(),
    ),
  });
  const play = (j, b, code) => call("new" + j, "app", "join", b, code);
  await play(1, { ...lineup(1), uid2: "ID11" }, 400);
  await play(1, lineup(13), 400);
  await play(1, { ...lineup(1), uid3: "" }, 400);
  const booked = await play(1, lineup(1));
  assert.equal(booked.rooms[0].count, 4);
  assert.equal(booked.rooms[0].teams[0].roster.length, 4);
  await play(2, lineup(1), 400);
  await play(2, { ...lineup(2), uid: "ID11" }, 400);
  await play(2, lineup(2));
  assert.equal((await call("anon", "app", "state")).rooms[0].teams.length, 0);
  const complaint = {
    id: squad.id,
    slot: 2,
    issue: "Suspected hacking",
    message: "Illegal movement",
    file,
  };
  await call("new1", "app", "complain", complaint, 400);
  await admin("manage", { id: squad.id, status: "Completed" });
  const report = (await call("new1", "app", "complain", complaint)).tickets[0];
  assert.equal(report.opponent, 2);
  await call("new1", "app", "complain", complaint, 400);
  await staff("resolve", { id: report.id });
  const app = await call("new3", "app", "apply", {
    channel: "https://www.youtube.com/@sample",
    video: "https://studio.youtube.com/video/abcdefghijk/livestreaming",
    subs: 10000,
    mobile: "9000000000",
    proof: "on",
  });
  assert.equal(app.me.status, "Pending");
  assert.equal(app.me.promo, "abcdefghijk");
  await admin("review", { id: app.me.id, status: "Approved" });
  assert.equal((await call("new3", "creator", "state")).me.role, "creator");
  const cfg = {
    ...room,
    fee: 0,
    mode: "Lone Wolf · 1v1",
    cap: 2,
    date: new Date(Date.now() + 5 * 3600000).toISOString(),
  };
  const unfinished = (await creator("create", cfg)).rooms[0];
  await creator("manage", { id: unfinished.id, status: "Completed" });
  assert((await creator("state")).rooms[0].verified);
  const next = (await creator("create", cfg)).rooms[0];
  const e = { id: next.id };
  for (const j of [1, 2])
    await call("new" + j, "app", "join", {
      ...e,
      uid: "id" + j,
      gameId: "p" + j,
      slot: j,
      mobile: "on",
    });
  await creator("manage", { ...e, status: "Completed" });
  await creator("create", cfg);
  await creator("report", { ...e, user: members[0] }, 400);
  await creator("report", { ...e, user: members[0], file });
  await staff("roomChat", {
    ...e,
    message: "Please clarify",
    file: "data:audio/webm;base64,QUJD",
  });
  const answer = await creator("roomChat", {
    ...e,
    message: "See screenshot",
    file,
  });
  assert.equal(answer.rooms.find((x) => x.id === e.id).conversation.length, 2);
  await call("new1", "app", "roomChat", { ...e, message: "private" }, 400);
  assert.equal(
    (await call("new1", "app", "state")).rooms.find((x) => x.id === e.id)
      .conversation,
    null,
  );
  await staff("requestInfo", e);
  await staff("winner", { ...e, user: members[0] }, 400);
  await creator("report", { ...e, user: members[0], file });
  const oldpoints = (await call("new1", "app", "state")).finance.points;
  await staff("winner", { ...e, user: members[0] });
  await staff("winner", { ...e, user: members[0] }, 400);
  assert.equal(
    (await call("new1", "app", "state")).finance.points,
    oldpoints + 50,
  );
  console.log(
    "PASS private chat, audio attachment, closing, new match while awaiting review, winner evidence and one credit",
  );
  const second = { ...account, email: "next@test.test", name: "Agent 2" };
  await admin("staffAccount", second);
  await call("w2", "app", "login", second);
  const all = (
    await admin("assign", {
      title: "Review videos\nCheck rosters\nCheck game rules\nTest mobile",
    })
  ).tasks.filter((t) => !t.kind);
  assert.equal(new Set(all.map((t) => t.worker)).size, 2);
  const t = all[0],
    who = t.worker === (await staff("state")).me.id ? "w" : "w2";
  const work = (op, note) => call(who, "staff", "work", { id: t.id, op, note });
  await call(
    who === "w" ? "w2" : "w",
    "staff",
    "work",
    { id: t.id, op: "Start" },
    400,
  );
  await work("Start");
  await work("Submit", "Evidence 1");
  await admin("work", { id: t.id, op: "Return", note: "Confirm details" });
  await work("Submit", "Evidence 2");
  assert.equal(
    (await admin("work", { id: t.id, op: "Approve" })).tasks.find(
      (x) => x.id === t.id,
    ).state,
    "Done",
  );
  console.log(
    "PASS squads, duplicate UIDs, private reports, Studio URL, approval, auto-distribution, assignment isolation, return and approval",
  );
  console.log(
    "PASS staff isolation, slot conflicts, VIP caps, ₹180 paid net, five-minute access, evidence deadlines, cashback, prize settlement, support lifecycle",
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
