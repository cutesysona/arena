function countdown(v) {
  const remaining = Math.max(0, Math.ceil((v.end - Date.now()) / 1000));
  return [
    Math.floor(remaining / 3600),
    Math.floor(remaining / 60) % 60,
    remaining % 60,
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
function warning(v, preview = false) {
  return `<section class="streakAlert" aria-label="Daily streak reminder"><div class="streakIcon">${i("flame")}</div><div class="warningText"><small>${preview ? "PREVIEW · " : ""}${v.count}-DAY STREAK &nbsp; / &nbsp; DAILY REWARD</small><h2>Your streak is at risk${explain("risk",true)}</h2><p>Check in before midnight IST to keep your streak.</p></div><div class="remaining"><strong ${preview ? "" : "data-clock"}>${preview ? "06:00:00" : countdown(v)}</strong><small>TIME LEFT</small></div>${preview ? "" : btn("Claim 10 coins", "checkin", "", "btn saveStreak", "gift")}</section>`;
}
function syncWarning() {
  const box = $("#streakSlot"),
    v = data.streak;
  if (!box) return;
  if (v?.risk && Date.now() < v.end) {
    if (box.dataset.key !== v.day) {
      box.innerHTML = warning(v);
      box.dataset.key = v.day;
      icons();
    }
  } else {
    box.innerHTML = "";
    delete box.dataset.key;
  }
}
function reminderSettings() {
  const v = data.streak;
  if (!v) return "";
  return (
    panel(
      "Daily streak reminders" + explain("streak"),
      line(
        "Your streak is at risk" + explain("risk"),
        "After 7 consecutive check-ins, get a reminder at 6 pm IST if you haven’t checked in that day.",
        paired(btn("Preview", "previewStreak"),"preview"),
      ) +
        line(
          "Email reminders" + explain("email"),
          !v.mailReady
            ? "Email delivery is not configured. In-app alerts are active."
            : !(me.googleVerified || me.emailVerified)
              ? "Confirm your account email to enable reminders."
              : E(me.email) + " · Once per day at most",
          me.streakMail ||
            (v.mailReady && (me.googleVerified || me.emailVerified))
            ? (me.streakMail ? paired(btn("Turn off","streakMail"),"off") : btn("Turn on","streakMail"))
            : data.mailEnabled
              ? btn("Verify email", "emailBox")
              : v.mailReady && data.google
                ? '<a class="btn" href="/google">Verify email</a>'
                : tag("Off"),
        ),
    ) + "<br>"
  );
}
setInterval(() => {
  if (!data?.streak?.risk) return;
  syncWarning();
  document
    .querySelectorAll("[data-clock]")
    .forEach((el) => (el.textContent = countdown(data.streak)));
}, 1000);
