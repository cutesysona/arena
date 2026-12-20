const crypto = require("node:crypto");
const digest = (x) => crypto.createHash("sha256").update(x).digest("hex");
const ready = () => !!(process.env.RESEND_API_KEY && process.env.STREAK_FROM);
function prepare(u) {
  if (
    !ready() ||
    u.googleVerified ||
    u.emailVerified ||
    !["member", "creator"].includes(u.role)
  )
    throw Error("Email verification unavailable");
  if (u.mailChallenge?.sent > Date.now() - 60000)
    throw Error("Wait a minute before requesting another code");
  const code = String(crypto.randomInt(100000, 1000000));
  u.mailChallenge = { hash: digest(code), sent: Date.now(), tries: 0 };
  return {
    to: [u.email],
    from: process.env.STREAK_FROM,
    subject: "Verify your ArenaPass account",
    text:
      "Your ArenaPass verification code is " +
      code +
      ". It expires in 10 minutes. Never share this code. If you did not sign up, ignore this email.",
  };
}
async function send(payload, transport = fetch) {
  const res = await transport("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + process.env.RESEND_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw Error("Resend delivery failed");
}
function confirm(u, code) {
  const c = u.mailChallenge;
  if (!c || c.tries >= 5 || c.sent <= Date.now() - 600000) return false;
  c.tries++;
  if (c.hash !== digest(String(code).trim())) return false;
  u.emailVerified = true;
  delete u.mailChallenge;
  return true;
}
module.exports = { prepare, send, ready, confirm };
