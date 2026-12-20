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
    from: process.env.STREAK_FROM.includes("<")
      ? process.env.STREAK_FROM
      : "ArenaPass <" + process.env.STREAK_FROM + ">",
    attachments: [
      {
        filename: "arena.png",
        content: require("node:fs")
          .readFileSync(
            require("node:path").join(__dirname, "../public/arena.png"),
          )
          .toString("base64"),
        content_id: "arena-logo",
        content_type: "image/png",
      },
    ],
    html: `<div style="background:#f4f4fc;padding:26px;font:16px Arial;color:#191632"><div style="max-width:460px;margin:auto;background:white;border-radius:18px;padding:30px"><img src="cid:arena-logo" width="42" alt=""> <strong>ArenaPass</strong><h2>Verify your email</h2><p>Enter this code on your ArenaPass sign-up screen within 10 minutes.</p><div style="padding:20px;background:#f0edff;text-align:center;color:#512db5;font:bold 32px monospace;letter-spacing:6px">${code}</div><p>Keep this code private. Our team will never ask for it.</p><small>If you did not request an account, you can ignore this email.</small></div></div>`,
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
