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
const fs=require("fs");
global.fetch=async(url,opts)=>{
 const q=JSON.parse(opts.body);
 if(url.includes("resend.com")){if(!q.subject.includes("Reset") && !q.attachments?.[0].content||(!q.subject.includes("Reset") && !q.html.includes("cid:arena-logo")))throw Error("missing logo");fs.writeFileSync("mail",q.text);return {ok:true}}
 throw Error("Unexpected external network request");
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
    await api("topup", {amount:200},400);
    await api("checkOrder", {order:"broken"},400);
    const email="test@fake.test", password="ExampleChanged59!";
    const savedCookie=cookie;
    cookie="";
    await api("requestReset",{email:"missing@fake.test"});
    await api("requestReset",{email});
    await api("requestReset",{email},400);
    const reset={email,password,confirm:password,code:fs.readFileSync(path.join(dir,"mail"),"utf8").match(/[0-9]{8}/)[0]};
    await api("finishReset",{...reset,code:"00000000"},400);
    await api("finishReset",{...reset,confirm:"bad"},400);
    await api("finishReset",reset);
    await api("finishReset",reset,400);
    cookie=savedCookie;
    assert(!(await api("state")).me);
    await api("login",{email,password:"TestExample1"},400);
    assert.equal((await api("login",{email,password})).me.id,result.me.id);
    console.log("PASS reset, wrong code, confirmation, replay, session revocation and new login");
    console.log("PASS staff split, mock Resend email logo, OTP verification and disabled external checkout");
  } finally {
    child.kill();
  }
});
