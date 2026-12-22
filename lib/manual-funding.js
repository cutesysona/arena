// Simulation only: never credit withdrawal ledger or previous gateway funds.
const eligible = u => u && !u.disabled && ["member", "creator"].includes(u.role);
function init(s) { s.testFunding ??= { requests: [], ledger: [] }; }
function balance(s, user) {
  return s.testFunding.ledger.filter(x => x.user === user).reduce((n, x) => n + Math.round(x.delta * 100), 0) / 100;
}
function spend(s, u, amount, reason, id, check) {
  check(eligible(u) && Number.isSafeInteger(amount) && amount > 0, "Invalid test purchase");
  check(balance(s, u.id) >= amount, "Not enough approved test credits. Request funds in Payments first.");
  s.testFunding.ledger.unshift({ id: id(), user: u.id, delta: -amount, reason, time: Date.now() });
}
function handle(s, u, b, { enabled, id, check, log }) {
  if (!["fundRequest", "fundReview"].includes(b.action)) return false;
  check(enabled, "Test funding is disabled outside the sandbox");
  const f = s.testFunding;
  const notify = (to, message) => s.notices.unshift({ to, message, time: Date.now() });
  if (b.action === "fundRequest") {
    check(eligible(u), "Sign in with a player or creator account");
    const amount = String(b.amount ?? "");
    check(/^\d{1,5}$/.test(amount) && Number(amount) >= 1 && Number(amount) <= 10000, "Enter a whole amount from ₹1 to ₹10,000");
    check(!f.requests.some(x => x.user === u.id && x.status === "Pending"), "You already have a pending request");
    check(f.requests.filter(x => x.user === u.id && x.time > Date.now() - 86400000).length < 10, "Daily test request limit reached");
    const note = String(b.note ?? "").trim();
    check(note.length <= 160, "Note must be 160 characters or fewer");
    const r = { id: id(), user: u.id, amount: Number(amount), note, time: Date.now(), status: "Pending" };
    f.requests.unshift(r);
    notify("host", "New test funding request · " + u.name + " · ₹" + r.amount);
    notify(u.id, "Test funding request submitted · ₹" + r.amount + " · Pending owner approval");
    log("Test funding request " + r.id);
  } else {
    check(u?.role === "owner", "Owner approval required");
    const r = f.requests.find(x => x.id === b.id);
    check(r && r.status === "Pending", "Request already reviewed or unavailable");
    check(["Approved", "Rejected"].includes(b.status), "Invalid review decision");
    const person = s.users.find(x => x.id === r.user);
    check(person && (b.status === "Rejected" || eligible(person)), "Account unavailable");
    r.status = b.status;
    r.reviewed = Date.now();
    r.reviewedBy = u.id;
    if (r.status === "Approved") {
      check(!f.ledger.some(x => x.request === r.id), "Request already credited");
      f.ledger.unshift({ id: id(), user: r.user, delta: r.amount, request: r.id, reason: "Owner-approved test funding", time: r.reviewed });
    }
    notify(r.user, "Test funding request · ₹" + r.amount + " · " + r.status + (r.status === "Approved" ? ". Test credits are ready." : ""));
    log("Test funding " + r.id + " · " + r.status);
  }
  return true;
}
module.exports = { init, balance, spend, handle };
