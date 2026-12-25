// Integer paise and points. All balances in this local prototype are simulated.
const MIN = 10000,
  RATE = 10,
  POINTS_PER_RUPEE = 10,
  date = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
function init(s) {
  s.finance ??= { points: [], cash: [], requests: [] };
  s.history ??= [];
}
function sum(list, user) {
  return list.filter((x) => x.user === user).reduce((a, x) => a + x.delta, 0);
}
function points(s, user) {
  return sum(s.finance.points, user);
}
function wallet(s, user) {
  const requests = s.finance.requests.filter((x) => x.user === user),
    excluded = sum(
      s.finance.cash.filter((x) => x.reason === "Starting test balance (demo)"),
      user,
    ),
    total = sum(s.finance.cash, user) - excluded;
  const active = requests
    .filter((x) => ["Pending", "Approved"].includes(x.status))
    .reduce((n, x) => n + x.gross, 0);
  const paid = requests
    .filter((x) => x.status === "Paid")
    .reduce((n, x) => n + x.gross, 0);
  const completed = requests.filter((r) => r.status === "Paid"),
    net = completed.reduce((n, r) => n + r.net, 0);
  const creator = s.users.some((x) => x.id === user && x.role === "creator");
  return {
    minimum:
      creator && completed.length
        ? completed.length === 1
          ? 1000
          : 10000
        : 100,
    net,
    bank: net >= 5000000,
    total,
    held: active,
    paid,
    excluded,
    available: Math.max(0, total - active - paid),
  };
}
function credit(s, user, paise, reason, id) {
  s.finance.cash.unshift({
    id: id(),
    user,
    delta: paise,
    reason,
    time: Date.now(),
  });
}
function reward(s, user, delta, reason, key, id) {
  if (delta>0 && require("./free").enabled && !s.users.some(v=>v.id===user && v.role==="creator" && !v.disabled && !v.demonetized)) return false;
  if (s.finance.points.some((x) => x.user === user && x.key === key)) return;
  s.finance.points.unshift({
    id: id(),
    user,
    delta,
    reason,
    key,
    time: Date.now(),
  });
}
function start(s, u, id) {
  if (
    process.env.ARENA_TEST_FIXTURES === "1" &&
    process.env.ARENA_LIVE !== "1" &&
    u.role !== "owner" &&
    !s.finance.cash.some((x) => x.user === u.id)
  )
    credit(s, u.id, 20000, "Integration test fixture", id);
}
function state(s, u, admin) {
  const own = (x) => admin || x.user === u?.id;
  const pts = u ? points(s, u.id) : 0;
  return {
    points: pts,
    tier: pts >= 1000 ? "Gold" : pts >= 300 ? "Silver" : "Bronze",
    wallet: u ? wallet(s, u.id) : wallet(s, "none"),
    pointLedger: s.finance.points.filter(own),
    cashLedger: s.finance.cash.filter(own),
    requests: s.finance.requests.filter(own),
    rules: { min: MIN, fee: RATE, rate: POINTS_PER_RUPEE },
    history: u
      ? s.history.filter(
          (x) => x.user === u.id && x.time > Date.now() - 30 * 86400000,
        )
      : [],
    accounts: admin
      ? s.users
          .filter((x) => x.role !== "owner")
          .map((x) => ({
            id: x.id,
            name: x.name,
            role: x.role,
            ...wallet(s, x.id),
            points: points(s, x.id),
          }))
      : [],
  };
}
function handle(b, s, u, { id, check }) {
  const f = s.finance,
    owner = u.role === "owner",
    a = b.action;
  const str = (k, n) => {
    const x = String(b[k] ?? "").trim();
    check(x && x.length <= n, "Check " + k);
    return x;
  };
  const paise = (k) => {
    const v = str(k, 12);
    check(/^\d+(\.\d{1,2})?$/.test(v), "Use rupees with at most two decimals");
    const [r, p = ""] = v.split(".");
    const n = Number(r) * 100 + Number(p.padEnd(2, "0"));
    check(Number.isSafeInteger(n) && n > 0 && n <= 1e8, "Invalid amount");
    return n;
  };
  const record = (x, status, note) => {
    x.status = status;
    x.events.push({ status, note, by: u.id, time: Date.now() });
  };
  switch (a) {
    case "withdraw": {
      check(!owner);
      const gross = paise("amount");
      const w = wallet(s, u.id),
        emergency = b.emergency === "on";
      if (u.role === "creator") {
        check(
          !f.requests.some(
            (r) =>
              r.user === u.id && ["Approved", "Pending"].includes(r.status),
          ),
          "Finish the current request first",
        );
        if (emergency)
          check(
            !f.requests.some(
              (r) => r.user === u.id && r.emergency === date().slice(0, 7),
            ),
            "Emergency request already used this month",
          );
      }
      const min = emergency && u.role === "creator" ? 5000 : w.minimum;
      check(gross >= min * 100, "Minimum withdrawal is ₹" + min);
      check(
        gross <= wallet(s, u.id).available,
        "Insufficient available balance",
      );
      const destination = str("destination", 60);
      check(
        !/[0-9]{5,}/.test(destination),
        "Use a masked payout label only, e.g. UPI ending 1234",
      );
      check(
        !w.bank || /^bank/i.test(destination),
        "Bank label required after ₹50,000",
      );
      const fee = Math.round((gross * RATE) / 100),
        r = {
          id: id(),
          user: u.id,
          emergency: emergency ? date().slice(0, 7) : null,
          gross,
          fee,
          net: gross - fee,
          destination,
          time: Date.now(),
          events: [],
        };
      record(r, "Pending", "Request received; funds reserved");
      f.requests.unshift(r);
      return true;
    }
    case "decision": {
      check(owner);
      const r = f.requests.find((x) => x.id === b.id);
      check(r, "Request not found");
      const status = b.status;
      check(
        (r.status === "Pending" && ["Approved", "Rejected"].includes(status)) ||
          (r.status === "Approved" && ["Paid", "Rejected"].includes(status)),
        "Invalid status transition",
      );
      if (status === "Paid") {
        const ref = str("reference", 80);
        check(
          !f.requests.some(
            (x) => x.reference?.toLowerCase() === ref.toLowerCase(),
          ),
          "Payout reference already used",
        );
        r.reference = ref;
      }
      record(r, status, str("note", 200));
      return true;
    }
    case "demoCredit": {
      check(owner);
      const user = s.users.find((x) => x.id === b.id && x.role !== "owner");
      check(user, "Choose an account");
      credit(
        s,
        user.id,
        paise("amount"),
        "Admin test credit: " + str("note", 100),
        id,
      );
      return true;
    }
    case "redeem": {
      check(!owner);
      const n = Number(b.points);
      check(
        Number.isInteger(n) &&
          n >= 100 &&
          n % 100 === 0 &&
          n <= points(s, u.id),
        "Redeem in blocks of 100 available coins",
      );
      reward(s, u.id, -n, "Converted to demo wallet", "redeem:" + id(), id);
      credit(s, u.id, n * 10, "Loyalty conversion", id);
      return true;
    }
    case "history": {
      check(/^[\w-]{11}$/.test(b.video), "Invalid video");
      s.history = s.history.filter(
        (x) => x.user !== u.id || x.video !== b.video,
      );
      s.history.unshift({ user: u.id, video: b.video, time: Date.now() });
      s.history = s.history.filter((x) => x.time > Date.now() - 30 * 86400000);
      let count = 0;
      s.history = s.history.filter((x) => x.user !== u.id || ++count <= 100);
      return true;
    }
    case "clearHistory":
      s.history = s.history.filter((x) => x.user !== u.id);
      return true;
    case "mediaTick": {
      check(
        !owner &&
          /^([a-zA-Z0-9_-]+)\.mp4$/.test(b.clip) &&
          b.clip !== "sponsor.mp4" &&
          require("fs").existsSync("public/media/" + b.clip),
        "Select a local video",
      );
      if (u.watchDay !== date()) {
        u.watchDay = date();
        u.clips = 0;
        u.watched = 0;
      }
      const elapsed = (Date.now() - (u.lastMedia || 0)) / 1000;
      u.lastMedia = Date.now();
      if (b.playing === true && elapsed > 0 && elapsed <= 12)
        u.watched += elapsed;
      if (u.watched >= 10800)
        reward(s, u.id, 10, "Daily video target", "watch:" + date(), id);
      return true;
    }
    case "lessonStart": {
      check(!owner);
      if (u.watchDay !== date()) {
        u.watchDay = date();
        u.clips = 0;
        u.watched = 0;
      }
      check(u.clips < 10 && u.watched < 10800, "Daily video limit reached");
      u.lesson = { start: Date.now(), last: Date.now(), seconds: 0 };
      return true;
    }
    case "lessonTick": {
      check(!owner && u.lesson, "Start the lesson first");
      const t = Date.now(),
        elapsed = (t - u.lesson.last) / 1000;
      u.lesson.last = t;
      if (elapsed >= 0 && elapsed <= 16 && b.playing === true)
        u.lesson.seconds = Math.min(30, u.lesson.seconds + elapsed);
      if (u.lesson.seconds >= 28) {
        check(u.watchDay === date(), "Restart for the new day");
        u.clips++;
        u.watched += u.lesson.seconds;
        if (u.clips >= 10 || u.watched >= 10800)
          reward(s, u.id, 10, "Daily video target", "watch:" + date(), id);
        delete u.lesson;
      }
      return true;
    }
    default:
      return false;
  }
}
function after(b, s, u, id) {
  if (!u || u.role === "staff" || (u.role === "owner" && b.action !== "winner"))
    return;
  if (["register", "login"].includes(b.action)) start(s, u, id);
  if (b.action === "checkin") {
    const days = new Set(u.days || []);
    let streak = 0;
    let t = new Date(date() + "T12:00:00Z");
    while (days.has(t.toISOString().slice(0, 10))) {
      streak++;
      t.setUTCDate(t.getUTCDate() - 1);
    }
    reward(s, u.id, 10, "Daily check-in", "daily:" + date(), id);
    if (streak > 0 && streak % 7 === 0)
      reward(s, u.id, 25, "7-day streak", "streak:" + date(), id);
  }
  if (!require("./free").enabled && u.ref && ["checkin", "register"].includes(b.action)) {
    const list = s.finance.points.filter(
      (x) => x.user === u.ref && x.key.startsWith("ref:"),
    );
    if (
      (!list.length || u.days?.length >= 20) &&
      list.filter((x) => x.time > Date.now() - 30 * 86400000).length < 10
    )
      reward(s, u.ref, 50, "Qualified referral", "ref:" + u.id, id);
  }
}
module.exports = { init, state, handle, after, start, credit, reward, wallet };
