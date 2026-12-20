const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  { spawn } = require("node:child_process"),
  os = require("node:os");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ap-services-"));
const review = require("./lib/review");
const state = {
  tasks: ["a", "a", "b"].map((worker) => ({
    link: "cup",
    worker,
    state: "Done",
    kind: "receipt",
  })),
  notices: [],
  ledger: [{ type: "Website ads", amount: 10000 }],
};
const cup = {
  fee: 125,
  size: 1,
  players: [{}, {}, {}, {}],
  id: "cup",
  verified: true,
};
for (let i = 0; i < 2; i++)
  review.allocate(state, cup, () => String(Math.random()));
assert.equal(
  state.staffPay.reduce((n, x) => n + x.paise, 0),
  500,
);
assert.equal(state.staffPay.length, 2);
for (const f of ["public", "server.js", "lib", "games.json"])
  fs.cpSync(f, path.join(dir, f), { recursive: true });
fs.writeFileSync(
  path.join(dir, "mock.cjs"),
  `
const checksum=require("paytmchecksum"),fs=require("fs"),key=process.env.PAYTM_MERCHANT_KEY
const orders={}
global.fetch=async(url,opts)=>{
 const q=JSON.parse(opts.body)
 if(url.includes("resend.com")){if(!q.attachments?.[0].content||!q.html.includes("cid:arena-logo"))throw Error("missing logo");fs.writeFileSync("mail",q.text);return {ok:true}}
 if(!checksum.verifySignature(JSON.stringify(q.body),key,q.head.signature))throw Error("bad request signature")
 const {orderId,mid}=q.body
 let body
 if(url.includes("initiateTransaction")){
 orders[orderId]=q.body.txnAmount.value
 body={txnToken:"fake",resultInfo:{resultStatus:"S"}}
 }else{
 body={orderId,mid,txnId:"tx"+orderId,txnAmount:fs.existsSync("mismatch")?"0.01":orders[orderId],resultInfo:{resultStatus:"TXN_SUCCESS"}}
 }
 const signature=await checksum.generateSignature(JSON.stringify(body),key)
 return {ok:true,json:async()=>({body,head:{signature}})}
}
`,
);
const child = spawn(process.execPath, ["-r", "./mock.cjs", "server.js"], {
  cwd: dir,
  env: {
    ARENA_TEST_FIXTURES: "1",
    ...process.env,
    NODE_PATH: path.resolve("node_modules"),
    PORT: "0",
    ARENA_LIVE: "0",
    PAYTM_MODE: "staging",
    PAYTM_MERCHANT_KEY: "abcdefghijklmnop",
    PAYTM_MID: "TEST123",
    RESEND_API_KEY: "mock",
    STREAK_FROM: "test@example.test",
    OWNER_PASSWORD: "LocalTestingOnly",
  },
});
let root,
  cookie = "";
const api = async (action, fields = {}, status = 200) => {
  const r = await fetch(root + "/api/app", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: root,
      Cookie: cookie,
    },
    body: JSON.stringify({ action, ...fields }),
  });
  const d = await r.json();
  if (r.headers.get("set-cookie"))
    cookie = r.headers.get("set-cookie").split(";")[0];
  assert.equal(r.status, status, d.error || action);
  return d;
};
const timer = setTimeout(() => {
  child.kill();
  process.exitCode = 1;
}, 12000);
child.stderr.pipe(process.stderr);
child.once("exit", () => {
  clearTimeout(timer);
  if (!root) process.exitCode = 1;
  fs.rmSync(dir, { recursive: true, force: true });
});
child.stdout.on("data", async (d) => {
  const m = d.toString().match(/http:\/\/127.0.0.1:\d+/);
  if (!m || root) return;
  root = m[0];
  try {
    let result = await api("register", {
      email: "test@fake.test",
      mobile: "9000000000",
      name: "Example",
      password: "TestExample1",
      confirm: "TestExample1",
    });
    assert(!result.me.mailChallenge);
    const code = fs
      .readFileSync(path.join(dir, "mail"), "utf8")
      .match(/\d{6}/)[0];
    await api("verifyCode", { code: "bad" }, 400);
    assert((await api("verifyCode", { code })).me.emailVerified);
    await api("verifyCode", { code }, 400);
    await api("topup", { amount: -1 }, 400);
    const funding = (await api("topup", { amount: 200 })).checkout.fields
      .orderId;
    fs.writeFileSync(path.join(dir, "mismatch"), "1");
    await api("checkOrder", { order: funding }, 400);
    assert.equal((await api("state")).supportFunds, 0);
    fs.unlinkSync(path.join(dir, "mismatch"));
    assert.equal(
      (await api("checkOrder", { order: funding })).supportFunds,
      200,
    );
    await api("checkOrder", { order: funding }, 400);
    assert.equal((await api("state")).supportFunds, 200);
    const order = (await api("membership", { id: "sona", amount: 59 })).checkout
      .fields.orderId;
    assert.equal((await api("state")).memberships.length, 0);
    fs.writeFileSync(path.join(dir, "mismatch"), "1");
    await api("checkOrder", { order }, 400);
    fs.unlinkSync(path.join(dir, "mismatch"));
    assert.equal((await api("checkOrder", { order })).memberships.length, 1);
    await api("checkOrder", { order }, 400);
    const id = result.rooms[0].id;
    const booking = await api("join", {
      id,
      slot: 1,
      gameId: "A",
      uid: "1",
      gameId1: "B",
      uid1: "2",
      gameId2: "C",
      uid2: "3",
      gameId3: "D",
      uid3: "4",
      mobile: "on",
    });
    assert.equal((await api("state")).rooms[0].count, 0);
    assert.equal(
      (await api("checkOrder", { order: booking.checkout.fields.orderId }))
        .rooms[0].count,
      4,
    );
    console.log(
      "PASS staff split ₹5 from ₹500, mock Resend, signed mock Paytm, mismatch and replay checks, gated membership and squad",
    );
  } finally {
    child.kill();
  }
});
