const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const base = path.resolve(__dirname, "..");
function digest(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}
function verify(staged = false) {
  const gitBlob = relative => require("node:child_process").execFileSync("git", ["show", ":"+relative], {cwd:base, maxBuffer:30*1024*1024});
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "release.json"), "utf8"));
  const errors = [];
  if (staged && !gitBlob("lib/release.json").equals(fs.readFileSync(path.join(__dirname, "release.json"))))
    errors.push("lib/release.json differs from staged manifest");
  for (const [relative, hash] of Object.entries(manifest.files)) {
    const filename = path.join(base, relative);
    if (!fs.existsSync(filename)) errors.push(relative + " missing");
    else if (digest(filename) !== hash) errors.push(relative + " is from a different release");
    else if (staged) {
      try {
        if (crypto.createHash("sha256").update(gitBlob(relative)).digest("hex") !== hash)
          errors.push(relative + " differs from staged Git bytes");
      } catch { errors.push(relative + " missing from staged Git tree"); }
    }
  }
  if (errors.length) throw Error("ArenaPass upload incomplete or mixed version. Upload the whole folder tree.\n" + errors.join("\n"));
  console.log("ArenaPass " + manifest.version + " • complete release verified");
  return true;
}
module.exports = { verify };
if (require.main === module) verify(process.argv.includes("--staged"));
