const rupees = (n) => money(n / 100);
const stateTag = (s) =>
  '<span class="tag status-' + E(s) + '">' + E(s) + "</span>";
function walletPage() {
  const f = data.finance,
    w = f.wallet;
  return (
    head("Payments", "Request test funds, check owner approval and view your activity.") +
    supportUI() +
    '<div class="walletHero"><div><p>Recorded earnings · withdrawals paused</p><b>' +
    rupees(w.available) +
    "</b><small>₹" +
    w.minimum +
    " minimum · 10% service fee</small></div>" +
    tag("Withdrawals paused") +
    "</div><br>" +
    grid(
      stat("Held for review", rupees(w.held), "clock") +
        stat("Total credited", rupees(w.total), "wallet") +
        stat("Paid net", rupees(w.net), "check-circle"),
    ) +
    (w.excluded
      ? hint(
          rupees(w.excluded) +
            " of old test credit is excluded. Previous holds remain in the audit trail.",
        )
      : "") +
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
        .map((x) =>
          line(
            x.reason === "Starting test balance (demo)"
              ? "Excluded · Former starting credit"
              : E(x.reason),
            date(x.time),
            tag(rupees(x.delta)),
          ),
        )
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
  const actions = hint("Payout changes are paused.");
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
  toast("Payments paused");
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
      "Read-only · Review old credits before processing any requests.",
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
    section("Balances", "users") +
    panel(
      "Accounts",
      f.accounts
        .map((a) =>
          line(
            E(a.name) + " · " + a.role,
            rupees(a.available) + " available · " + a.points + " coins",
            a.excluded ? tag("Review old credit") : "",
          ),
        )
        .join("") || empty("No accounts."),
    )
  );
}
function pointsPage() {
  if(data.freeLaunch&&me?.role!=="creator")return panel("Free play",hint("Join for free. Only approved creators earn coins."));
  const f = data.finance,
    streak = data.streak?.count || 0;
  return (
    head("Loyalty & rewards", "Earn coins through ArenaPass activity.", audioLanguagePicker()) +
    '<div class="walletHero coinsHero"><div><p>Your coins balance</p><b>' +
    f.points.toLocaleString("en-IN") +
    " <small>PTS</small></b><small>" +
    f.tier +
    " tier · No cash value</small></div>" +
    tag("Free launch") +
    "</div><br>" +
    grid(
      stat("Tier", f.tier, "award") +
        stat("Daily streak", streak + " days", "flame") +
        stat("Verified matches", data.rooms.filter(r=>r.host===me.id&&r.winner&&r.verified).length,"trophy"),
    ) +
    meter("Coin goal · 20 verified hosted matches earn 1,000 coins", f.points, 1000) +
    streakDays() +
    inviteBox() +
    reminderSettings() +
    section("Earn coins" + explain("earn"), "zap") +
    grid(
      panel(
        "Daily check-in" + explain("daily"),
        line(
          "+10 coins" + explain("ten"),
          "First login each day · IST" + explain("once",true),
          me.days?.includes(data.today)
            ? tag("Done")
            : paired(btn("Check in","checkin"),"check"),
        ) + line("+25 coins" + explain("weekly",true), "Every seven consecutive check-ins"),
      ) +
        panel(
          "Watch ArenaPass guide" + explain("guide"),
          line(
            "+10 coins daily" + explain("lessonCoins",true),
            (me.watchDay === data.today ? me.clips : 0) +
              " / 10 tutorial plays today" + explain("tutorial",true),
            f.pointLedger.some((x) => x.key === "watch:" + data.today)
              ? tag("Completed")
              : paired(btn("Start lesson", "lesson"),"start"),
          ) + hint("YouTube viewing never earns coins." + explain("youtubeRule",true)),
        ) +
        panel(
          "Games & referrals" + explain("games"),
          line(
            "+50 coins",
            "Host a free tournament and get the result verified",
          ) +
            line(
              "+25 coins",
              "First free registration",
              me.claimed ? tag("Claimed") : btn("Claim", "claim"),
            ) +
            line(
              "+50 coins",
              "Once your friend logs in on 30 different days and plays 10 verified free matches.",
              btn("Copy link", "copy"),
            ) +
            data.referrals
              .map((r) => line(E(r.name), r.days + "/30 days · "+r.matches+"/10 matches"+(r.credited?" · Credited":"")))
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
