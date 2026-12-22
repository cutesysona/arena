const staff = (s) => s.users.filter((x) => x.role === "staff" && !x.disabled);
function note(s, t, text, by, target) {
  t.updated = Date.now();
  t.history.unshift({
    time: t.updated,
    actor: by?.id,
    by: by?.name || "ArenaPass",
    text,
  });
  if (target)
    s.notices.unshift({
      to: target,
      time: t.updated,
      message: text + " · " + t.title,
      task: t.id,
    });
}
function create(s, id, title, extra, by) {
  const t = { id: id(), title, state: "Queued", history: [], ...extra };
  s.tasks.unshift(t);
  note(s, t, "Created", by);
  return t;
}
function distribute(s, t, by, manual, except) {
  const list = staff(s).filter((x) => x.id !== except);
  const load = (x) =>
    s.tasks.filter(
      (v) =>
        v !== t &&
        v.worker === x.id &&
        !["Done", "Cancelled"].includes(v.state),
    ).length;
  const w = manual
    ? list.find((x) => x.id === manual)
    : list.sort((a, b) => load(a) - load(b))[0];
  t.worker = w?.id || "";
  t.state = w ? "Assigned" : "Queued";
  note(s, t, w ? "Assigned to " + w.name : "Waiting for staff", by, w?.id);
}
function act(s, u, b, { id, str, check, find }) {
  if (!["work", "assign"].includes(b.action)) return false;
  const owner = u.role === "owner";
  if (b.worker)
    check(
      staff(s).some((v) => v.id === b.worker),
      "Choose available staff",
    );
  if (b.action === "assign") {
    check(owner);
    for (const title of str("title", 1800)
      .split(/\r?\n/)
      .map((t) => t.trim())
      .filter(Boolean)) {
      check(title.length <= 160, "Use 160 characters or fewer per task");
      const t = create(s, id, title, {}, u);
      distribute(s, t, u, b.worker);
    }
    return true;
  }
  const t = find(s.tasks);
  check(!["Done", "Cancelled"].includes(t.state));
  if (owner) {
    if (b.op === "Reassign") {
      check(b.worker);
      distribute(s, t, u, b.worker);
      return true;
    }
    check(t.state === "Submitted" && ["Approve", "Return"].includes(b.op));
    t.state = b.op === "Approve" ? "Done" : "In progress";
    note(
      s,
      t,
      b.op === "Approve" ? "Work approved" : "Returned · " + str("note", 500),
      u,
      t.worker,
    );
  } else {
    check(u.role === "staff" && t.worker === u.id);
    if (b.op === "Start") {
      check(t.state === "Assigned");
      t.state = "In progress";
      note(s, t, "Started", u, "host");
    } else if (b.op === "Decline") {
      check(["Assigned", "In progress"].includes(t.state));
      note(s, t, "Declined · " + str("note", 500), u, "host");
      if (staff(s).length > 1) distribute(s, t, null, null, u.id);
      else note(s, t, "Handoff requested · waiting for owner", u, "host");
    } else {
      check(!t.kind && t.state === "In progress" && b.op === "Submit");
      t.state = "Submitted";
      note(s, t, "Submitted · " + str("note", 500), u, "host");
    }
  }
  return true;
}
function guard(s, u, b, check) {
  if (u.role !== "staff") return;
  const kind = {
    reply: "ticket",
    resolve: "ticket",
    receipt: "receipt",
    settle: "match",
    winner: "match",
    requestInfo: "match",
  }[b.action];
  if (b.action === "disqualify") {
    const task =
      s.tasks.find(
        (x) =>
          x.worker === u.id &&
          x.link === b.id &&
          (x.kind === "match" || x.player === b.user),
      ) ||
      s.tasks.find(
        (x) =>
          x.worker === u.id &&
          x.kind === "ticket" &&
          s.tickets.some((c) => c.id === x.link && c.room === b.id),
      );
    check(task, "Only the assigned reviewer or host can disqualify this entry");
    note(
      s,
      task,
      "Disqualified entry · " + String(b.reason || "").slice(0, 200),
      u,
      "host",
    );
  }
  if (!kind) return;
  const t = s.tasks.find(
    (x) =>
      x.kind === kind &&
      x.link === b.id &&
      (kind !== "receipt" || x.player === b.user),
  );
  check(
    t && t.worker === u.id,
    "This task belongs to another reviewer. Ask the owner to reassign it.",
  );
  if (t.state === "Assigned") {
    t.state = "In progress";
    note(s, t, "Started", u);
  }
  note(
    s,
    t,
    {
      reply: "Sent reply",
      resolve: "Resolved ticket",
      receipt: "Checked receipt",
      settle: "Verified results",
      winner: "Verified winner screenshot",
      requestInfo: "Requested details",
    }[b.action],
    u,
  );
}
function sync(s, id, u, b = {}) {
  s.tasks ??= [];
  const wanted = new Set();
  function add(kind, link, title, player) {
    const key = kind + ":" + link + ":" + (player || "");
    wanted.add(key);
    let t = s.tasks.find((x) => x.key === key);
    if (!t) t = create(s, id, title, { key, kind, link, player }, u);
    if (t.state === "Done") {
      t.state = "Queued";
      t.worker = "";
      note(s, t, "Reopened", u);
    }
  }
  for (const v of s.users)
    if (v.status === "Pending" && v.role === "member")
      add("channel", v.id, "Verify YouTube · " + v.name);
  for (const x of s.tickets)
    if (x.status === "Active")
      add("ticket", x.id, (x.room ? "Fair play · " : "Support · ") + x.message);
  for (const r of s.rooms)
    if (r.status !== "Cancelled" && !r.verified && (r.fee || r.report)) {
      for (const p of r.players)
        if (r.fee && !p.checked && !p.dq)
          add(
            "receipt",
            r.id,
            "Check entry · " + r.title + " #" + p.slot,
            p.user,
          );
      if (r.status === "Completed")
        add("match", r.id, "Review results · " + r.title);
    }
  if (b.action === "support" && u?.role === "staff") {
    const t = s.tasks.find(
      (x) => x.kind === "ticket" && x.link === s.tickets[0]?.id,
    );
    if (t) distribute(s, t, u, u.id);
  }
  const list = staff(s);
  for (const t of s.tasks) {
    if (["Done", "Cancelled"].includes(t.state)) continue;
    if (t.kind && !wanted.has(t.key)) {
      const ok =
        ["review", "resolve", "winner", "settle", "receipt"].includes(
          b.action,
        ) && !(b.action === "settle" && t.kind === "receipt");
      t.state = ok ? "Done" : "Cancelled";
      if (u?.role !== "staff" && ok) t.worker = null;
      note(s, t, ok ? "Completed" : "Closed without credit", u, "host");
    } else if (
      (t.worker && !list.some((v) => v.id === t.worker)) ||
      (!t.worker &&
        list.length &&
        (t.history.length === 1 ||
          ["staffAccount", "suspend"].includes(b.action) ||
          t.history[0].text === "Reopened"))
    )
      distribute(s, t);
  }
  if (b.action === "settle")
    require("./review").allocate(
      s,
      s.rooms.find((r) => r.id === b.id),
      id,
    );
  if (["staffAccount", "suspend"].includes(b.action) && list.length > 1) {
    const count = (w) =>
      s.tasks.filter(
        (t) =>
          t.worker === w.id && ["Assigned", "In progress"].includes(t.state),
      ).length;
    for (let i = 0; i < s.tasks.length; i++) {
      list.sort((a, b) => count(a) - count(b));
      const t = s.tasks.find(
        (t) => t.worker === list.at(-1).id && t.state === "Assigned",
      );
      if (!t || count(list.at(-1)) - count(list[0]) < 2) break;
      distribute(s, t, u, list[0].id);
    }
  }
}
module.exports = { act, guard, sync };
