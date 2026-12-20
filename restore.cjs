// Offline restore. Never overwrite an existing file.
const { DatabaseSync } = require("node:sqlite"),
  fs = require("node:fs"),
  path = require("node:path");
const [src, dest] = process.argv.slice(2);
if (!src || !dest || path.basename(dest) !== "arena.sqlite")
  throw Error("Usage: node restore.cjs backup.sqlite /var/data/arena.sqlite");
if (["", "-wal", "-shm", "-journal"].some((ext) => fs.existsSync(dest + ext)))
  throw Error(
    "Destination exists. Stop the app and preserve existing files first.",
  );
const db = new DatabaseSync(src, { readOnly: true });
if (db.prepare("PRAGMA integrity_check").get().integrity_check !== "ok")
  throw Error("Integrity check failed");
const s = JSON.parse(
  db.prepare("SELECT data FROM arena WHERE id=1").get().data,
);
if (
  !s.users.some((x) => x.role === "owner") ||
  s.users.some((x) => x.sample) ||
  s.sandbox
)
  throw Error("Expected production accounts only");
const dir = fs.mkdtempSync(path.join(path.dirname(dest), ".restore-")),
  tmp = path.join(dir, "copy");
try {
  db.exec("VACUUM INTO '" + tmp.replaceAll("'", "''") + "'");
  db.close();
  fs.chmodSync(tmp, 0o600);
  fs.linkSync(tmp, dest);
  console.log("Accounts restored:", s.users.length);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
