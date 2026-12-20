const rupees = (n) => money(n / 100);
const stateTag = (s) =>
  '<span class="tag status-' + E(s) + '">' + E(s) + "</span>";
function walletPage() {
  const f = data.finance,
    w = f.wallet;
  return (
    head("Withdrawals", "Request and track simulated payouts.") +
    '<div class="walletHero"><div><p>Available to withdraw</p><b>' +
    rupees(w.available) +
    "</b><small>₹" +
    w.minimum +
    " minimum · 10% service fee</small></div>" +
    btn("Request withdrawal", "withdrawDialog", "", "btn primary", "wallet") +
    "</div><br>" +
    grid(
      stat("Held for review", rupees(w.held), "clock") +
        stat("Total credited", rupees(w.total), "wallet") +
        stat("Paid (demo)", rupees(w.net), "check-circle"),
    ) +
    meter("Next withdrawal", w.available / 100, w.minimum, "₹") +
    (me.role === "creator"
      ? hint(
          "First ₹100 · Second ₹1,000 · Then ₹10,000. Emergency ₹5,000 once a month. अगली निकासी की सीमा ऊपर देखें। आपातकालीन निकासी महीने में एक बार।",
        )
      : "") +
    section("Withdrawal history", "history") +
    panel(
      "Requests",
      f.requests.map(payoutRow).join("") || empty("No withdrawal requests."),
    ) +
    section("Wallet ledger", "list") +
    panel(
      "Credits",
      f.cashLedger
        .map((x) => line(E(x.reason), date(x.time), tag(rupees(x.delta))))
        .join("") || empty("No credits yet."),
    )
  );
}
function payoutRow(r) {
  return (
    '<div class="line"><div class="between wrap"><div><b>' +
    rupees(r.gross) +
    (r.emergency ? " · Emergency " : " ") +
    stateTag(r.status) +
    "</b><small>" +
    date(r.time) +
    (view === "owner" ? " · " + E(person(r.user).name) : "") +
    "</small></div>" +
    btn("Details", "payoutDetail", r.id) +
    "</div><p>Fee " +
    rupees(r.fee) +
    " · Net " +
    rupees(r.net) +
    (r.reference ? " · Ref " + E(r.reference) : "") +
    "</p></div>"
  );
}
function payoutDetail(r) {
  if (!r) return;
  const history = r.events
    .map((x) => line(stateTag(x.status), date(x.time) + " · " + E(x.note)))
    .join("");
  const actions =
    view === "owner" && ["Pending", "Approved"].includes(r.status)
      ? '<div class="controls">' +
        (r.status === "Pending"
          ? btn("Approve", "decision", r.id + ":Approved", "btn primary")
          : btn("Mark paid", "decision", r.id + ":Paid", "btn primary")) +
        btn("Reject", "decision", r.id + ":Rejected") +
        "</div>"
      : "";
  pop(
    "Withdrawal details",
    meter(
      r.status === "Rejected" ? "Rejected" : "Payout progress",
      ["Pending", "Approved", "Paid"].indexOf(r.status) + 1,
      3,
    ) +
      line("Request ID", E(r.id)) +
      line("Payout label", E(r.destination)) +
      line("Gross", rupees(r.gross)) +
      line("Fee", rupees(r.fee)) +
      line("Net amount", rupees(r.net)) +
      line("Reference", E(r.reference || "—")) +
      section("Audit trail", "history") +
      history +
      "<br>" +
      actions,
  );
}
function withdrawalDialog() {
  pop(
    "Request withdrawal",
    hint("Local demonstration only. No money will be transferred.") +
      "<br>" +
      form(
        "withdraw",
        field(
          "Amount in ₹",
          "amount",
          data.finance.wallet.minimum,
          "number",
          'required min="100" step="0.01" max="' +
            data.finance.wallet.available / 100 +
            '"',
        ) +
          field(
            "Masked payout label",
            "destination",
            data.finance.wallet.bank ? "Bank ending 1234" : "UPI ending 1234",
            "text",
            'required maxlength="60"',
          ) +
          (me.role === "creator"
            ? tick(
                "emergency",
                "Emergency · ₹5,000 minimum, once per month",
                false,
              )
            : "") +
          hint("Masked demo label only. Bank label after ₹50,000 paid net.") +
          '<div id="netcalc" class="hint"></div>',
        "Submit request",
      ),
  );
  updateNet();
}
function updateNet() {
  const input = $("#modal [name=amount]"),
    el = $("#netcalc");
  if (input && el) {
    const gross = Math.round(Number(input.value) * 100),
      fee = Math.round(gross * 0.1);
    el.textContent =
      "Gross " +
      rupees(gross) +
      " · Fee " +
      rupees(fee) +
      " · You receive " +
      rupees(gross - fee);
  }
}
function queuePage() {
  const f = data.finance,
    req = f.requests;
  const list = req.filter((r) => filter === "All" || r.status === filter);
  return (
    head(
      "Payout approval queue",
      "Review and track demo user and creator withdrawals.",
    ) +
    grid(
      stat(
        "Pending",
        req.filter((r) => r.status === "Pending").length,
        "clock",
      ) +
        stat(
          "Approved",
          req.filter((r) => r.status === "Approved").length,
          "check-circle",
        ) +
        stat(
          "Approved net",
          rupees(
            data.finance.requests
              .filter((x) => x.status === "Approved")
              .reduce((n, x) => n + x.net, 0),
          ),
          "clock",
        ) +
        stat(
          "Paid net",
          rupees(
            req
              .filter((r) => r.status === "Paid")
              .reduce((n, r) => n + r.net, 0),
          ),
          "wallet",
        ),
      "four",
    ) +
    section("Requests", "wallet") +
    choices(["All", "Pending", "Approved", "Rejected", "Paid"]) +
    panel(
      "Withdrawal queue",
      list.map(payoutRow).join("") || empty("No requests in this status."),
    ) +
    section("Test balances", "users") +
    panel(
      "Accounts",
      f.accounts
        .map((a) =>
          line(
            E(a.name) + " · " + a.role,
            rupees(a.available) + " available · " + a.points + " coins",
            btn("Add demo credit", "credit", a.id),
          ),
        )
        .join("") || empty("No accounts."),
    )
  );
}
function pointsPage() {
  const f = data.finance,
    streak = data.streak?.count || 0;
  return (
    head("Loyalty & rewards", "Earn coins through ArenaPass activity.") +
    '<div class="walletHero coinsHero"><div><p>Your coins balance</p><b>' +
    f.points.toLocaleString("en-IN") +
    " <small>PTS</small></b><small>" +
    f.tier +
    " tier · 10 coins = ₹1 demo credit</small></div>" +
    btn("Redeem coins", "redeemDialog", "", "btn primary", "gift") +
    "</div><br>" +
    grid(
      stat("Tier", f.tier, "award") +
        stat("Daily streak", streak + " days", "flame") +
        stat("Redeemable", money(Math.floor(f.points / 100) * 10), "wallet"),
    ) +
    meter("Coin redemption · 100 coins = ₹10", f.points, 100) +
    reminderSettings() +
    section("Earn coins", "zap") +
    grid(
      panel(
        "Daily check-in",
        line(
          "+10 coins",
          "Once per calendar day",
          me.days?.includes(data.today)
            ? tag("Done")
            : btn("Check in", "checkin"),
        ) + line("+25 coins", "Every seven consecutive check-ins"),
      ) +
        panel(
          "Watch ArenaPass guide",
          line(
            "+10 coins daily",
            (me.watchDay === data.today ? me.clips : 0) +
              " / 10 tutorial plays today",
            f.pointLedger.some((x) => x.key === "watch:" + data.today)
              ? tag("Completed")
              : btn("Start lesson", "lesson"),
          ) + hint("YouTube viewing never earns coins."),
        ) +
        panel(
          "Games & referrals",
          line(
            "+50 coins",
            "Winner of an official or creator free-entry tournament",
          ) +
            line(
              "+25 coins",
              "First free registration",
              me.claimed ? tag("Claimed") : btn("Claim", "claim"),
            ) +
            line(
              "+50 coins",
              "First signup immediately, then 20 active days each. Max 10 per 30 days.",
              btn("Copy invite", "copy"),
            ) +
            data.referrals
              .map((r) => line(E(r.name), r.days + "/20 days"))
              .join(""),
        ),
    ) +
    section("Points ledger", "list") +
    panel(
      "Activity",
      f.pointLedger
        .map((x) =>
          line(
            E(x.reason),
            date(x.time),
            tag((x.delta > 0 ? "+" : "") + x.delta + " pts"),
          ),
        )
        .join("") || empty("Your activity appears here."),
    )
  );
}
let lessonTimer;
function stopLesson() {
  clearInterval(lessonTimer);
  lessonTimer = null;
}
async function openLesson() {
  await api("lessonStart");
  pop(
    "ArenaPass quick guide",
    '<video id="lessonPlayer" class="video" controls playsinline src="/media/lesson.mp4"></video>' +
      hint(
        "Watch the tutorial in this window. Finish ten native tutorial plays for 10 coins per day.",
      ) +
      '<p id="lessonProgress">0 / 30 seconds</p>',
    true,
  );
  let last = 0,
    busy = false;
  lessonTimer = setInterval(async () => {
    const v = $("#lessonPlayer");
    if (!v) {
      stopLesson();
      return;
    }
    if (busy) return;
    busy = true;
    try {
      const playing =
        (!v.paused || v.ended) &&
        !v.seeking &&
        document.visibilityState === "visible" &&
        v.currentTime > last &&
        v.playbackRate === 1;
      last = v.currentTime;
      await api("lessonTick", { playing });
      if (
        data.finance.pointLedger.some((x) => x.key === "watch:" + data.today)
      ) {
        stopLesson();
        close();
        render();
        toast("10 coins added");
        return;
      }
      if (!me.lesson) {
        stopLesson();
        return done(me.clips + "/10 plays today");
      }
      if ($("#lessonProgress"))
        $("#lessonProgress").textContent =
          Math.floor(me.lesson?.seconds || 0) + " / 30 seconds";
    } catch (e) {
      stopLesson();
      error(e);
    } finally {
      busy = false;
    }
  }, 2000);
}
