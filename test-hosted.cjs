const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  assert = require("node:assert/strict"),
  { spawn } = require("node:child_process");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ap-hosted-"));
const origin = "https://arena.example.test",
  password = "Private-Test-Owner-43";
const server = spawn(
  process.execPath,
  [
    "-e",
    `const http=require('node:http');const l=http.Server.prototype.listen;http.Server.prototype.listen=function(){this.on('listening',()=>process.send(this.address().port));return l.call(this,0,"127.0.0.1")};require('./server')`,
  ],
  {
    env: {
      ...process.env,
      ARENA_LIVE: "1",
      PILOT_PASSWORD: "PrivateTest",
      ADSENSE_CLIENT: "ca-pub-1234567890123456",
      ARENA_URL: origin,
      ARENA_DATA_DIR: dir,
      OWNER_PASSWORD: password,
      PORT: "0",
    },
    stdio: ["ignore", "ignore", "inherit", "ipc"],
  },
);
const deadline = setTimeout(() => {
  server.kill();
  process.exitCode = 1;
}, 9000);
let passed = false;
server.once("exit", () => {
  clearTimeout(deadline);
  fs.rmSync(dir, { recursive: true, force: true });
  if (!passed) process.exitCode = 1;
});
server.once("message", async (port) => {
  assert.ok(
    fs
      .readdirSync(path.join(dir, "backups"))
      .some((x) => x.endsWith(".sqlite")),
  );
  try {
    const api = (fields, site = origin) =>
      fetch("http://127.0.0.1:" + port + "/api/app", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization:
            "Basic " + Buffer.from("preview:PrivateTest").toString("base64"),
          Origin: site,
        },
        body: JSON.stringify(fields),
      });
    const home = "http://127.0.0.1:" + port;
    assert.equal((await fetch(home + "/admin")).status, 401);
    assert.equal((await fetch(home + "/healthz")).status, 200);
    assert(
      (await (await fetch(home + "/")).text()).includes(
        "google-adsense-account",
      ),
    );
    assert(
      (await (await fetch(home + "/ads.txt")).text()).includes(
        "pub-1234567890123456",
      ),
    );
    const state = await (await api({ action: "state" })).json();
    assert.equal(state.people.length, 1);
    assert.equal(state.rooms.length, 0);
    assert.equal(state.streams.length, 0);
    assert.equal(
      (await api({ action: "state" }, "https://wrong.example")).status,
      400,
    );
    const login = await api({ action: "login", email: "owner", password });
    assert.equal(login.status, 200);
    assert.match(login.headers.get("set-cookie"), /; Secure/);
    assert.ok(fs.existsSync(path.join(dir, "arena.sqlite")));
    passed = true;
    console.log(
      "PASS hosted mode initialization, origin isolation, owner login and secure session cookie",
    );
  } finally {
    server.kill();
  }
});
