const assert = require("node:assert/strict");
const F = require("./lib/finance"),
  Y = require("./lib/youtube");
let seq = 0,
  id = () => String(++seq),
  check = (v, m) => assert(v, m);
const u = { id: "member", role: "member" },
  s = { users: [u], rooms: [] };
F.init(s);
F.reward(s, u.id, 100, "Test milestone", "first", id);
F.reward(s, u.id, 100, "Duplicate", "first", id);
assert.equal(F.state(s, u, false).points, 100);
F.handle({ action: "redeem", points: "100" }, s, u, { id, check });
assert.equal(F.state(s, u, false).wallet.available, 1000);
assert.equal(F.state(s, u, false).points, 0);
F.handle({ action: "lessonStart" }, s, u, { id, check });
for (let j = 0; j < 10; j++) {
  if (j) F.handle({ action: "lessonStart" }, s, u, { id, check });
  for (let k = 0; k < 4; k++) {
    u.lesson.last = Date.now() - 7500;
    F.handle({ action: "lessonTick", playing: true }, s, u, { id, check });
  }
}
assert.equal(F.state(s, u, false).points, 10);
assert.throws(() => F.handle({ action: "lessonStart" }, s, u, { id, check }));
async function run() {
  process.env.YOUTUBE_API_KEY = "test-only";
  let calls = 0;
  global.fetch = async (url) => {
    calls++;
    assert.equal(url.hostname, "www.googleapis.com");
    if (url.pathname.endsWith("search")) {
      assert.equal(url.searchParams.get("videoEmbeddable"), "true");
      assert.equal(url.searchParams.get("eventType"), "live");
      return {
        ok: true,
        json: async () => ({ items: [{ id: { videoId: "ycy2-K_M4gk" } }] }),
      };
    }
    assert.equal(url.searchParams.get("key"), "test-only");
    return {
      ok: true,
      json: async () => ({
        items: [
          {
            id: "ycy2-K_M4gk",
            snippet: {
              title: "test",
              channelTitle: "test",
              liveBroadcastContent: "live",
            },
            status: { embeddable: true },
            contentDetails: { duration: "PT1M" },
          },
        ],
      }),
    };
  };
  let r = await Y.discover({ mode: "Live" }, {});
  assert.equal(r.items[0].kind, "Live");
  r = await Y.discover({ mode: "Live" }, {});
  assert.equal(r.cached, true);
  assert.equal(calls, 2);
  console.log(
    "PASS point deduplication, conversion, tutorial milestone and API request/cache (mocked YouTube)",
  );
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
