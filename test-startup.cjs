const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const net = require("node:net"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "arena-startup-"));
const children = [];
const holder = net.createServer();
function newProject(name) {
  const folder = path.join(temp, name);
  fs.mkdirSync(folder);
  for (const file of ["server.js", "games.json", "lib", "public"]) {
    fs.cpSync(path.join(__dirname, file), path.join(folder, file), {
      recursive: true,
    });
  }
  return folder;
}
function launch(folder, port) {
  const env = {
    ...process.env,
    OWNER_PASSWORD: "ExampleTestOwner!",
    YOUTUBE_API_KEY: "",
  };
  delete env.PORT;
  if (port !== undefined) env.PORT = String(port);
  // Launch outside the project to verify path-independent startup.
  const proc = spawn(process.execPath, [path.join(folder, "server.js")], {
    cwd: temp,
    env,
    stdio: "pipe",
  });
  children.push(proc);
  let output = "";
  let readyResolve, readyReject, doneResolve;
  const ready = new Promise((resolve, reject) => {
    readyResolve = resolve;
    readyReject = reject;
  });
  ready.catch(() => {});
  const done = new Promise((resolve) => {
    doneResolve = resolve;
  });
  function collect(chunk) {
    output += chunk;
    const url = /Owner dashboard:\s+http:\/\/127\.0\.0\.1:(\d+)\/admin/.exec(
      output,
    );
    if (url) readyResolve(Number(url[1]));
  }
  proc.stdout.on("data", collect);
  proc.stderr.on("data", collect);
  proc.on("close", (code) => {
    readyReject(new Error(output));
    doneResolve({ code, output });
  });
  return {
    proc,
    ready,
    done,
    get output() {
      return output;
    },
  };
}
async function main() {
  // Occupy port 3000 with a separate service if it is not already occupied.
  try {
    holder.listen(3000, "127.0.0.1");
    await once(holder, "listening");
  } catch (error) {
    if (error.code !== "EADDRINUSE") throw error;
  }
  const folder = newProject("first");
  const first = launch(folder);
  const port = await first.ready;
  assert.notEqual(port, 3000);
  assert.match(first.output, /Port 3000 is in use/);
  const root = "http://127.0.0.1:" + port;
  for (const route of ["/app", "/creator", "/admin"]) {
    assert.equal((await fetch(root + route)).status, 200);
  }
  const login = await fetch(root + "/api/app", {
    method: "POST",
    headers: { Origin: root, "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "login",
      email: "owner",
      password: "ExampleTestOwner!",
    }),
  });
  assert.equal(login.status, 200, await login.text());
  const credentials = {
    email: "recovery@example.test",
    password: "Recovery-Test-123",
    confirm: "Recovery-Test-123",
    name: "Saved player",
    mobile: "9000000000",
  };
  async function request(url, action) {
    return fetch(url + "/api/app", {
      method: "POST",
      headers: { Origin: url, "Content-Type": "application/json" },
      body: JSON.stringify({ ...credentials, action }),
    });
  }
  assert.equal((await request(root, "register")).status, 200);
  const duplicate = await launch(folder).done;
  assert.equal(duplicate.code, 1);
  assert.match(duplicate.output, /already running from this folder/);
  const conflict = await launch(newProject("second"), port).done;
  assert.equal(conflict.code, 1);
  assert.match(conflict.output, /is already in use/);
  assert.doesNotMatch(conflict.output, /Unhandled 'error'/);
  first.proc.kill();
  await first.done;
  const restarted = launch(folder, 0);
  assert((await restarted.ready) > 0);
  const relogin = await request(
    "http://127.0.0.1:" + (await restarted.ready),
    "login",
  );
  assert.equal((await relogin.json()).me.name, "Saved player");
  console.log("PASS user login after restart");
  restarted.proc.kill();
  await restarted.done;
  console.log(
    "PASS occupied default port fallback, working role routes and API, duplicate folder lock, explicit port error, free port and restart",
  );
}
const watchdog = setTimeout(() => {
  console.error("Startup test timed out");
  for (const p of children) p.kill();
  if (holder.listening) holder.close();
  process.exit(1);
}, 20000);
main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    clearTimeout(watchdog);
    await Promise.all(
      children
        .filter((p) => p.exitCode === null && p.signalCode === null)
        .map(async (p) => {
          const closed = once(p, "close");
          p.kill();
          await closed;
        }),
    );
    if (holder.listening) await new Promise((resolve) => holder.close(resolve));
    fs.rmSync(temp, { recursive: true, force: true });
  });
