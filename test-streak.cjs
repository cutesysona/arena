const assert = require("node:assert/strict"),
  { get, scheduler, email } = require("./lib/streak");
const u = {
  id: "m",
  role: "member",
  name: "A & B",
  days: ["2026-12-17", "2026-12-18", "2026-12-19"],
  googleVerified: true,
  email: "test@example.test",
  streakMail: true,
};
const t = Date.parse("2026-12-20T18:00:00+05:30");
assert.equal(get(u, t - 1).risk, false);
assert.equal(get(u, t).count, 3);
assert.equal(get(u, t).risk, false);
u.days.unshift("2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16");
assert.equal(get(u, t).risk, true);
assert.equal(get({ ...u, role: "creator" }, t).risk, true);
assert.equal(get({ ...u, role: "owner" }, t), null);
assert.equal(get({ ...u, days: [] }, t).risk, false);
assert.equal(get(u, t + 21600000).count, 0);
assert.equal(get(u, t + 21599999).risk, true);
assert.match(email(u, get(u, t), "https://example.test").html, /A &amp; B/);
async function run() {
  Date.now = () => t;
  Object.assign(process.env, {
    RESEND_API_KEY: "test",
    STREAK_FROM: "ArenaPass <demo@example.test>",
    ARENA_URL: "https://example.test",
  });
  const s = {
    users: [
      u,
      { ...u, id: "other", googleVerified: false },
      { ...u, id: "off", streakMail: false },
    ],
  };
  const calls = [];
  const tick = scheduler(
    () => s,
    () => {},
    async (url, opts) => {
      calls.push(opts);
      return { ok: calls.length > 1 };
    },
  );
  const warn = console.warn;
  let warning = "";
  console.warn = (text) => {
    warning = text;
  };
  try {
    await tick();
  } finally {
    console.warn = warn;
  }
  assert.match(warning, /Streak reminder failed/);
  await tick();
  assert.equal(calls.length, 1);
  Date.now = () => t + 900001;
  await tick();
  await tick();
  assert.equal(calls.length, 2);
  assert.equal(
    calls[0].headers["Idempotency-Key"],
    calls[1].headers["Idempotency-Key"],
  );
  assert.equal(u.mailDay, "2026-12-20");
  u.days.push(u.mailDay);
  assert.equal(get(u, t).risk, false);
  assert.equal(get(u, t).count, 8);
  console.log(
    "PASS IST boundaries, check-in, role isolation, email consent, retry and deduplication (mock delivery)",
  );
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
