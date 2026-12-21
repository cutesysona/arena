// Daily coin streak uses IST calendar dates. The loyalty badge has its own grace period.
const day = 86400000,
  offset = 19800000;
const iso = (n) => new Date(n * day).toISOString().slice(0, 10);
function get(u, now = Date.now()) {
  if (!u || !["member", "creator"].includes(u.role)) return null;
  const n = Math.floor((now + offset) / day),
    days = new Set(u.days || []),
    claimed = days.has(iso(n)),
    end = (n + 1) * day - offset,
    start = end - 6 * 3600000;
  let count = 0;
  while (days.has(iso(n - (claimed ? 0 : 1) - count))) count++;
  return {
    count,
    claimed,
    day: iso(n),
    start,
    end,
    risk: !claimed && count >= 7 && now >= start,
    mailReady: configured(),
  };
}
const configured = () =>
  Boolean(
    process.env.RESEND_API_KEY &&
    process.env.STREAK_FROM &&
    /^https?:\/\/[\w.:-]+$/.test(process.env.ARENA_URL || ""),
  );
const esc = (x) =>
  String(x).replace(
    /[<>&"']/g,
    (c) =>
      ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
function email(u, status, site) {
  const name = esc(u.name),
    url = esc(site + "/app?rewards=1");
  return {
    subject: "🚨 Your streak is at risk",
    text:
      "Hi " +
      u.name +
      ", check in before midnight IST on " +
      status.day +
      " to keep your " +
      status.count +
      "-day streak. Claim 10 coins at " +
      site +
      "/app?rewards=1. Turn reminders off in Rewards.",
    html: `<div style="background:#eef0f7;padding:24px 8px;font-family:Arial,sans-serif"><div style="max-width:570px;margin:auto;background:#11121c;color:#fff;padding:32px 20px;text-align:center;border-radius:18px"><b style="font-size:23px">Arena<span style="color:#ad99ff">Pass</span></b><p style="color:#51f6bb;letter-spacing:3px;margin-top:34px">STREAK WARNING</p><h1>Your streak is at risk</h1><div style="font-size:40px;color:#51f6bb;font-weight:bold">🔥 ${status.count} days</div><p style="font-size:16px;line-height:1.6;color:#dae0ee">Hi ${name}, check in before midnight IST on ${status.day} to keep your streak and collect 10 coins.</p><a href="${url}" style="display:inline-block;background:#51f6bb;color:#0b1720;padding:15px 22px;border-radius:9px;font-weight:bold;text-decoration:none">Check in on ArenaPass</a><p style="margin-top:32px;font-size:13px;color:#c5c3d2">Already checked in? You're all set.<br><a style="color:#c6b8ff" href="${url}">Manage reminders in Rewards</a></p></div></div>`,
  };
}
function scheduler(state, save, send = fetch) {
  let busy = false;
  return async function run() {
    if (busy || !configured()) return;
    busy = true;
    try {
      for (const id of state()
        .users.filter((x) => x.streakMail)
        .map((x) => x.id)) {
        const u = state().users.find((x) => x.id === id),
          v = get(u);
        if (
          !v?.risk ||
          !u.streakMail ||
          !(u.googleVerified || u.emailVerified) ||
          u.disabled ||
          u.sample ||
          u.mailDay === v.day ||
          u.mailNext > Date.now()
        )
          continue;
        // A fixed per-day key prevents duplicate delivery if a request times out.
        try {
          const response = await send("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: "Bearer " + process.env.RESEND_API_KEY,
              "Content-Type": "application/json",
              "Idempotency-Key": "streak-" + id + "-" + v.day,
            },
            body: JSON.stringify({
              from: process.env.STREAK_FROM,
              to: [u.email],
              ...email(u, v, process.env.ARENA_URL),
            }),
            signal: AbortSignal.timeout(10000),
          });
          if (!response.ok) throw Error("Delivery failed");
          state().users.find((x) => x.id === id).mailDay = v.day;
        } catch {
          state().users.find((x) => x.id === id).mailNext = Date.now() + 900000;
          console.warn("Streak reminder failed. Check your email settings.");
        }
        await save();
      }
    } finally {
      busy = false;
    }
  };
}
module.exports = { get, email, scheduler };
