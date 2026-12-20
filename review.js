const canTalk = (s, u, r) =>
  !!u &&
  (u.role === "owner" ||
    u.id === r.host ||
    (u.role === "staff" &&
      s.tasks.some(
        (t) =>
          t.worker === u.id &&
          t.state !== "Cancelled" &&
          t.link === r.id &&
          ["receipt", "match"].includes(t.kind),
      )));
function chat(s, u, r, b, { check, str, upload, id }) {
  check(canTalk(s, u, r), "Open an assigned match to message the host");
  check(!(u.muted > Date.now()), "Messaging is paused");
  const message = str("message", 1200, true),
    file = b.file ? upload(true) : "";
  check(message || file, "Add a message, voice note or screenshot");
  const time = Date.now();
  (s.roomMessages ??= []).push({
    id: id(),
    room: r.id,
    name: u.name,
    role: u.role,
    by: u.id,
    message,
    file,
    time,
  });
  const targets = new Set([
    "host",
    r.host,
    ...s.tasks
      .filter((t) => t.link === r.id && t.worker && t.state !== "Cancelled")
      .map((t) => t.worker),
  ]);
  targets.delete(u.id);
  for (const to of targets)
    s.notices.unshift({
      time,
      to,
      roomChat: r.id,
      message: "Tournament chat · " + r.title + " · " + u.name,
    });
}
function allocate(s, r, id) {
  if (!r.fee || !r.verified || s.staffPay?.some((x) => x.room === r.id)) return;
  const work = s.tasks.filter(
    (t) =>
      t.link === r.id &&
      t.worker &&
      t.state === "Done" &&
      ["match", "receipt"].includes(t.kind),
  );
  if (!work.length) return;
  const gross = r.players.length * r.size * r.fee * 100;
  const gifts = r.players.reduce(
    (n, p) => n + (p.pass ? r.fee * 100 : 0) + (p.back ? r.fee * 50 : 0),
    0,
  );
  const base = Math.max(0, Math.round(gross * 0.2) - gifts),
    pool = Math.round(base * 0.05);
  let i = 0;
  const shares = new Map();
  for (const t of work) {
    const share = shares.get(t.worker) || { count: 0, paise: 0 };
    share.count++;
    share.paise +=
      Math.floor(pool / work.length) + Number(i++ < pool % work.length);
    shares.set(t.worker, share);
  }
  for (const [worker, values] of shares) {
    const time = Date.now();
    (s.staffPay ??= []).unshift({
      id: id(),
      room: r.id,
      title: r.title,
      worker,
      time,
      ...values,
    });
    s.notices.unshift({
      to: worker,
      time,
      message:
        r.title +
        " · Staff credit ₹" +
        (values.paise / 100).toFixed(2) +
        " (demo)",
    });
  }
}
module.exports = { allocate, canTalk, chat };
