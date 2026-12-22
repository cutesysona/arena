const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { spawn, spawnSync } = require("node:child_process"),
  { once } = require("node:events");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ap49-")),
  origin = "https://sandbox.example.test",
  password = "Private-Test-Only-49";
const env = {
  ...process.env,
  PORT: "0",
  ARENA_LIVE: "1",
  ARENA_TEST_FIXTURES: "0",
  ARENA_URL: origin,
  ARENA_DATA_DIR: dir,
  ARENA_SANDBOX: "1",
  PILOT_PASSWORD: password,
  OWNER_PASSWORD: password,
  PAYTM_MODE: "staging",
  PAYTM_MID: "TEST",
  PAYTM_MERCHANT_KEY: "abcdefghijklmnop",
  RESEND_API_KEY: "",
  ARENA_REQUIRE_EXISTING_DB: "1",
};
async function run() {
  const fail = spawnSync(process.execPath, ["server.js"], {
    env,
    timeout: 3500,
  });
  assert.match(fail.stderr.toString(), /Existing database missing/);
  for (const guard of ["0", "1"]) {
    const proc = spawn(
      process.execPath,
      [
        "-e",
        `const http=require("node:http"),listen=http.Server.prototype.listen;http.Server.prototype.listen=function(){this.prependListener("listening",()=>console.log("LOCALPORT "+this.address().port));return listen.call(this,0,"127.0.0.1")};require("./server")`,
      ],
      {
        env: { ...env, ARENA_REQUIRE_EXISTING_DB: guard },
        stdio: ["ignore", "pipe", "inherit"],
      },
    );
    const timer = setTimeout(() => proc.kill(), 7500);
    try {
      let txt = "";
      for await (const chunk of proc.stdout) {
        txt += chunk;
        if (txt.includes("User dashboard:")) break;
      }
      const base = "http://127.0.0.1:" + txt.match(/LOCALPORT (\d+)/)[1];
      let cookie = "";
      async function api(scope, action, fields = {}) {
        const r = await fetch(base + "/api/" + scope, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Origin: origin,
            Authorization:
              "Basic " + Buffer.from("preview:" + password).toString("base64"),
            Cookie: cookie,
          },
          body: JSON.stringify({ action, ...fields }),
        });
        if (r.headers.has("set-cookie"))
          cookie = r.headers.get("set-cookie").split(";")[0];
        const data = await r.json();
        assert.equal(r.status, 200, data.error);
        return data;
      }
      await api("app", "login", { email: "owner", password });
      const state = await api("admin", "state");
      assert(state.tournamentTest);
      assert.equal(state.paytm, null); assert(state.manualPayments);
      if (guard === "0")
        await api("admin", "create", {
          entry: "Paid",
          title: "Sandbox cup",
          fee: 20,
          game: "Free Fire",
          mode: "Battle Royale · Solo",
          date: new Date(Date.now() + 3600000).toISOString(),
          cap: 48,
          rules: "Mobile",
        });
      else assert.equal(state.rooms[0].title, "Sandbox cup");
      assert(!fs.existsSync(path.join(dir, "arena.sqlite")));
    } finally {
      clearTimeout(timer);
      if (proc.exitCode === null && !proc.signalCode) {
        proc.kill();
        await once(proc, "exit");
      }
    }
  }
  console.log(
    "PASS empty disk guard, isolated hosted manual sandbox, paid room persistence",
  );
}
run()
  .finally(() => fs.rmSync(dir, { recursive: true, force: true }))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
