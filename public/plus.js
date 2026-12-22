document.documentElement.dataset.mode = localStorage.apMode55 === "light" ? "light" : "dark";
async function squarePhoto(file) {
  if (!/image\/(png|jpeg|webp)$/.test(file.type) || file.size > 6000000)
    throw Error("Choose a JPG, PNG or WebP under 6 MB");
  const im = await createImageBitmap(file),
    n = Math.min(im.width, im.height),
    canvas = document.createElement("canvas");
  canvas.width = canvas.height = 192;
  canvas
    .getContext("2d")
    .drawImage(
      im,
      (im.width - n) / 2,
      (im.height - n) / 2,
      n,
      n,
      0,
      0,
      192,
      192,
    );
  im.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}
document.addEventListener("change", async (e) => {
  const f = e.target;
  if (f.name === "pic" && $("#photo")) {
    $("#photo").value = "";
    $("#newFace").hidden = true;
  }
  if (f.id === "photo" && f.files[0])
    try {
      const url = await squarePhoto(f.files[0]);
      $("#newFace").src = url;
      $("#newFace").hidden = false;
    } catch (err) {
      f.value = "";
      toast(err.message);
    }
});
function supportForms(c) {
  if(data.freeLaunch)return tag("Membership & Superchat · Coming soon");
  if (c.demonetized) return tag("Support paused");
  const v = data.streams.find((x) => x.host === c.id);
  if (!data.manualPayments) return hint("Real payments are disabled.");
  const method = hint("Uses owner-approved test credits. No real money.");
  return (
    '<div class="support46"><small>ArenaPass support · ' +
    money(data.supportFunds) +
    " available</small>" +
    "<details><summary>Membership</summary>" +
    (data.memberships.some(
      (x) => x.user === me.id && x.creator === c.id && x.until > Date.now(),
    )
      ? tag("Member")
      : form(
          "membership",
          sel("30 days · ₹", "amount", [59, 100, 500, 5000]) + method,
          "Join channel",
          c.id,
        )) +
    "</details>" +
    "<details><summary>Superchat</summary>" +
    (v
      ? form(
          "tip",
          sel("Amount · ₹", "amount", [10, 20, 50, 100, 200, 1000]) +
            field("Message", "message", "", "text", 'required maxlength="240"') + method,
          "Send Superchat",
          v.id,
        )
      : "Available during a live stream.") +
    "</details></div>"
  );
}
function depositsUI(owner) {
  const requests = data.testRequests || [];
  const pending = requests.filter(d => d.status === "Pending");
  const rows = [...pending, ...requests.filter(d => d.status !== "Pending")];
  return panel(
    owner ? "Test funding requests · " + pending.length + " pending" : "My funding requests",
    rows.map(d => '<div class="line fundingRow"><div><b>' + money(d.amount) +
      (owner ? " · " + E(person(d.user).name) : " · Test credits") + '</b><small>' +
      E(d.id) + " · " + date(d.time) + '</small>' +
      (d.note ? '<p>' + E(d.note) + '</p>' : '') +
      (d.reviewed ? '<small>Reviewed ' + date(d.reviewed) + '</small>' : '') +
      '</div><div class="fundActions">' + stateTag(d.status) +
      (owner && data.manualPayments && d.status === "Pending" ?
        btn("Approve", "fundDecision", d.id + ":Approved", "btn primary") +
        btn("Reject", "fundDecision", d.id + ":Rejected") : "") +
      '</div></div>').join("") || empty("No test funding requests yet."),
  );
}
function archivedFunding() {
  const old = [...(data.deposits || []), ...(data.orders || [])];
  if (!old.length && !data.archivedSupportFunds) return "";
  return panel("Previous payment records · read only",
    (data.archivedSupportFunds ? hint(money(data.archivedSupportFunds) + " previous support balance is retained separately. It is not included in test credits.") : "") +
    old.map(d => line(money(d.amount), E(d.id) + " · " + date(d.time), stateTag(d.status))).join(""));
}
function supportUI() {
  const eligible = data.manualPayments && ["member","creator"].includes(me.role);
  const hasPending = (data.testRequests || []).some(d => d.user === me.id && d.status === "Pending");
  return (
    grid(
      panel(
        "Test support balance",
        '<div class="testBalance"><div><small>AVAILABLE TEST CREDITS</small><b>' + money(data.testFunds) + '</b></div>' + tag("Simulation") + '</div>' +
        hint("No real payment or UPI transfer. Test credits are not withdrawable.") +
        (eligible ? (hasPending ?
          line("Request awaiting approval", "The owner must review your current request.", stateTag("Pending")) :
          form("fundRequest",
            field("Amount · ₹ (test)", "amount", "", "number", 'required min="1" max="10000" step="1"') +
            field("Note (optional)", "note", "", "text", 'maxlength="160" placeholder="e.g. Testing a tournament slot"'),
            "Request test funds")) :
          hint(data.manualPayments ? "Sign in with a player or creator account to request test funds." : "Real payments are disabled.")) +
        btn("Refresh status", "refreshFunding", "", "btn full"),
      ) +
      panel("Membership & Superchat",
        hint("Use approved test credits for test memberships, Superchats and eligible test tournament slots.") +
        (data.people.filter(x => x.id !== me.id && ["creator","owner"].includes(x.role) && !x.sample && !x.demonetized)
          .map(c => line(E(c.name), "Verified channel", membershipButton(c.id))).join("") ||
        empty("No verified channels available.")),
      ), "two"
    ) +
    depositsUI(false) +
    panel("Test credit activity",
      (data.testFundingLedger || []).map(d => line(E(d.reason), date(d.time), tag((d.delta > 0 ? "+" : "−") + money(Math.abs(d.delta))))).join("") || empty("No test credit activity yet.")
    ) + archivedFunding() + section("Withdrawals", "wallet")
  );
}
