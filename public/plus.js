document.documentElement.dataset.mode = localStorage.apMode50 || "dark";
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
  if (c.demonetized) return tag("Support paused");
  const v = data.streams.find((x) => x.host === c.id);
  const method = data.paytm && ["member", "creator"].includes(me.role)
    ? sel("Pay with", "payWith", ["Paytm", "Support balance"])
    : hint("Checkout unavailable. You can use existing support funds.");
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
  return panel(
    owner ? "Incoming transfers" : "Funding history",
    data.deposits
      .map((d) =>
        line(
          money(d.amount) + " · " + E(person(d.user).name),
          E(d.ref) + " · " + date(d.time),
          owner && d.status === "Pending"
            ? btn(
                "Confirm",
                "fundDecision",
                d.id + ":Confirmed",
                "btn primary",
              ) + btn("Reject", "fundDecision", d.id + ":Rejected")
            : tag(d.status),
        ),
      )
      .join("") || empty("No transfers yet"),
  );
}
function supportUI() {
  return (
    grid(
      panel(
        "Support balance · " + money(data.supportFunds),
        "<p>Use for ArenaPass memberships and Superchats only. Separate from withdrawable earnings.</p><details open><summary>Add funds</summary>" +
          (data.paytm && ["member", "creator"].includes(me.role)
            ? hint(
                data.paytm === "production"
                  ? "Pay securely on Paytm. Return here to check your payment status."
                  : "Test checkout only. Use Paytm staging credentials.",
              ) +
              form(
                "topup",
                field(
                  "Amount · ₹",
                  "amount",
                  "",
                  "number",
                  'required min="1" max="10000" step="1"',
                ),
                "Continue to Paytm",
              ) +
              btn("Payment status", "showOrders")
            : hint(
                data.publicTest
                  ? "Public beta: Paytm checkout is disabled. No real money can be added."
                  : data.paytm
                  ? "Use a player or creator account to add funds."
                  : (me.role === "owner" && data.paymentDiagnostic ? E(data.paymentDiagnostic) : "Checkout is currently unavailable. No payment was taken."),
              )) +
          "</details>",
      ) +
        panel(
          "Membership & Superchat",
          data.people
            .filter(
              (x) =>
                x.id !== me.id &&
                ["creator", "owner"].includes(x.role) &&
                !x.sample &&
                !x.demonetized,
            )
            .map((c) =>
              line(E(c.name), "Verified channel", membershipButton(c.id)),
            )
            .join("") || empty("No other verified channels yet"),
        ),
      "two",
    ) +
    panel(
      "Paytm payment history",
      data.orders
        .filter((x) => x.user === me.id)
        .map((x) =>
          line(
            money(x.amount),
            E(x.product) + " · " + E(x.id) + " · " + date(x.time),
            x.status === "Pending"
              ? btn("Verify payment", "checkOrder", x.id)
              : tag(x.status),
          ),
        )
        .join("") || empty("No Paytm orders yet."),
    ) +
    (data.deposits.length ? depositsUI(false) : "") +
    section("Withdrawals", "wallet")
  );
}
