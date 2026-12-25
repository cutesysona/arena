const tick = (key, text, req = true) =>
  '<label class="row"><input style="width:auto" type="checkbox" name="' +
  key +
  '" ' +
  (req ? "required" : "") +
  ">" +
  text +
  "</label>";
const meter = (name, n, max, prefix = "") =>
  '<div class="meter"><div class="between"><b>' +
  name +
  "</b><small>" +
  prefix +
  Number(n).toLocaleString("en-IN") +
  " / " +
  prefix +
  max.toLocaleString("en-IN") +
  '</small></div><div class="progress"><div style="width:' +
  Math.max(0, Math.min(100, (n / (max || 1)) * 100)) +
  '%"></div></div></div>';
const hidden = (key, v) =>
  '<input type="hidden" name="' + key + '" value="' + E(v) + '">';
const fileInput = (required = true) =>
  '<label>Screenshot · JPG, PNG or WebP<input type="file" name="file" accept="image/png,image/jpeg,image/webp" ' +
  (required ? "required" : "") +
  "></label>";
const proofImage = (file) =>
  file
    ? '<details><summary>View screenshot</summary><img class="proof" src="' +
      E(file) +
      '"></details>'
    : "";
const closed = (r) => ["Completed", "Cancelled"].includes(r.status);
const team = (r) => r.size || 1;
const steps = (n) =>
  '<div class="steps">' +
  ["Slot", "Roster", "Review", "Room"]
    .map(
      (v, j) =>
        '<span class="' +
        (j <= n ? "selected" : "") +
        '">' +
        (j + 1) +
        " " +
        v +
        "</span>",
    )
    .join("") +
  "</div>";
// The event's publication status and the ability to reserve a slot are independent.
function bookingState(r) {
  if (r.registration || r.joined)
    return { open: false, title: "Registered", text: "Your slot has already been booked." };
  if (r.status === "Cancelled") return {open:false,title:"Event cancelled",text:"Bookings are closed."};
  if (closed(r)) return {open:false,title:"Event completed",text:"Bookings are closed."};
  if (r.status !== "Open" || r.date <= Date.now())
    return {open:false,title:"Registration ended",text:"The scheduled match time has arrived or the match has started."};
  if (r.count >= r.cap) return {open:false,title:"Room full",text:"All slots are booked."};
  if (r.announcementOnly || (r.fee && !data.tournamentTest))
    return {open:false,title:"Paid bookings unavailable",text:"The event is published, but real-money tournament registration is not enabled. No payment will be taken."};
  if (r.host === me?.id)
    return {open:false,title:"Host account",text:"You cannot book your own event. Use a separate player account to book."};
  if (me?.role === "staff")
    return {open:false,title:"Staff account",text:"Sign in with a player account to book."};
  return {open:true,title:r.fee?"Test booking open":"Booking open",text:r.fee?"Book using approved test credits. No real money.":"Free registration. Choose an available slot."};
}
function bookingLabel(r) {
  return r.fee ? "Book slot · "+money(r.fee*team(r))+" (test)" : "Book free slot";
}
function bookingPanel(r) {
  const b=bookingState(r);
  return '<section class="apBooking"><div><strong>'+E(b.title)+'</strong><small>'+E(b.text)+'</small></div>'+
    (b.open ? btn(me ? bookingLabel(r) : "Sign in to book",me?"slots":"login",r.id,"btn primary full","ticket") :
      (!closed(r) ? '<button class="btn primary full" disabled>Book slot'+(r.fee?' · '+money(r.fee*team(r)):'')+'</button>'+btn("Preview slot availability","previewSlots",r.id,"btn full","eye") : ''))+
    '</section>';
}
const price = (r) =>
  '<div class="cost"><div><small>' +
  (r.fee ? "PAID ENTRY" : "FREE ENTRY") +
  "</small><strong>" +
  (r.fee ? money(r.fee) + " / player" : "₹0") +
  "</strong></div><div><small>BOOKING STATUS</small><strong>" +
  E(bookingState(r).title) +
  "</strong></div></div>";
const actionBtn = (title, action, r, p = "", cls = "btn") =>
  btn(title, "operate", [action, r.id, p].join(":"), cls);
let draft = {};
function roomAccessContent(r) {
  if(r.status==="Cancelled")return hint("Match cancelled · "+E(r.review||"Registration closed"));
  if (!r.registration || r.registration.dq || closed(r)) return hint("Room access is no longer available.");
  if (r.roomId && r.roomPassword)
    return (r.quickFree&&r.status==="Open"?matchClock(r,"Match starts in"):"")+'<div class="roomAccessCard"><h3>Room access ready</h3>' +
      line("Room ID", '<strong class="roomValue">'+E(r.roomId)+'</strong>',btn("Copy ID","copyRoomId",r.id,"btn soft")) +
      line("Room password", '<strong class="roomValue">'+E(r.roomPassword)+'</strong>',btn("Copy password","copyRoomPassword",r.id,"btn soft")) +
      hint("Open the game, enter these details and join your assigned slot.")+'</div>';
  if (r.secret) return line("Legacy room ID & password", '<strong>'+E(r.secret)+'</strong>');
  if(r.quickFree)return matchClock(r,"Waiting for room ID & password");
  return hint(r.roomAccessVersion===2 ? "Waiting for the host to publish the room details. You will receive a notification." :
    Date.now()<r.date-300000 ? "Legacy room unlocks "+date(r.date-300000) : "Waiting for the host");
}
function manageRoomAccess(r) {
  if(r.quickFree){
    if(r.status==="Live")return line("Room ID · "+E(r.roomId),"Password · "+E(r.roomPassword));
    return matchClock(r,r.roomReleased?"Room shared · Starts in":"Share before the match starts")+
      form("saveRoomAccess",grid(field("Room ID","roomId",r.roomId||"")+field("Room password","roomPassword",r.roomPassword||""),"two")+
      hint("Only registered players can see these details."),r.roomReleased?"Update & notify players":"Share ID & password",r.id)+
      btn("Copy invite link","inviteRoom",r.id,"btn full");
  }
  const legacy = r.roomAccessVersion!==2 && r.secret;
  const parts = legacy && r.secret.split(/\s+pass(?:word)?\s*[:=]?\s*|\s+\/\s+/i);
  const rid = r.roomId || (parts?.length===2?parts[0]:"") || "";
  const pwd = r.roomPassword || (parts?.length===2?parts[1]:"") || "";
  const state = r.roomReleased?"Published to registered players":r.roomId&&r.roomPassword?"Saved privately":"Not set";
  return '<section class="roomAccessCard"><div class="between"><h3>Room access</h3>'+tag(state)+'</div>'+
    (legacy?hint("This older event used a combined field. Save the separate values to upgrade it."):"")+
    form("saveRoomAccess",
      field("Room ID","roomId",rid,"text",'required maxlength="80" placeholder="Enter the game room ID" autocomplete="off"')+
      field("Room password","roomPassword",pwd,"text",'required maxlength="80" placeholder="Enter the game room password" autocomplete="off"')+
      hint("Save privately. Editing either value after publishing hides the new details until you publish again."),
      "Save room details",r.id)+
    (r.announcementOnly?hint("Room access cannot be published for an announcement-only event."):
      r.roomReleased?hint("Registered players can now see and copy both values."):
      r.roomId&&r.roomPassword?form("releaseRoomAccess",hint("Notify all registered, eligible team captains. Future bookings can see the details immediately."),"Publish room details & notify players",r.id):
      hint("Save both fields to enable publishing."))+
    (!r.announcementOnly&&r.status==="Open"&&r.date>Date.now()&&r.count<r.cap?btn("Copy tournament invite link","inviteRoom",r.id,"btn full"):"")+
    '</section>';
}
function roomDialog(r, manage = false) {
  if (!r) return toast("Room unavailable");
  if(r.quickFree && !manage && !closed(r)){
    const state=bookingState(r),p=r.registration;
    const intro=line(E(r.game)+" · "+E(r.mode),date(r.date)+" · "+E(person(r.host).name),tag("Free"))+meter("Players",r.count,r.cap);
    const content=p?'<div id="playerRoomAccess">'+roomAccessContent(r)+'</div>'+line("Slot #"+p.slot,E(p.gameId)+" · "+E(p.uid),tag("Registered"))+talkBtn(r):
      !state.open?hint(E(state.title)+" · "+E(state.text)):
      !me?btn("Sign in to join","login","","btn primary"):
      form("join",field("In-game name","gameId","","text",'required maxlength="45" autocomplete="off"')+
        field("Game UID","uid","","text",'required maxlength="45" autocomplete="off"')+
        hint("Mobile only · Your slot is automatic. No payment or screenshot."),"Join free",r.id);
    pop(r.title,intro+content);
    modal.dataset.openRoom=r.id;
    return;
  }
  const p = r.registration,
    ended = closed(r),
    t = team(r),
    past = r.status === "Completed",
    manager = manage && ["owner", "creator"].includes(view),
    reviewer = manage && (["staff", "owner"].includes(view) || (!data.freeLaunch && view==="creator" && r.host===me?.id));
  let html =
    price(r) +
    (!manager && !reviewer && !p ? bookingPanel(r) : "") +
    (!ended
      ? hint(
          "Mobile only · " +
            E(
              data.games[r.game]?.find((x) => x[0] === r.mode)?.[3] || r.rules,
            ) +
            ' · <a class="plain" target="_blank" href="/play-guide">Booking guide ↗</a>',
        )
      : "") +
    talkBtn(r) +
    (!r.fee
      ? hint(
          "Free match · No uploads. Eligible creators get 50 coins after independent result review.",
        )
      : "") +
    line(
      E(r.game) + " · " + E(r.mode),
      date(r.date) + " · " + r.cap / t + " × " + t + " players",
      tag(ended ? "Closed" : r.announcementOnly ? (r.status === "Live" ? "Live · booking closed" : "Announced") : r.status),
    ) +
    meter(
      t > 1 ? "Team slots · " + r.count + " players" : "Registered",
      r.count / t,
      r.cap / t,
    ) +
    (r.quickFree&&manager&&!ended?"":rosterList(r)) +
    line("Hosted by · "+E(person(r.host).name), E(r.rules)) +
    hint(
      "Mobile only · No PC or emulator. The host checks game IDs and fair play.",
    );
  if(r.quickFree && manager && !ended)html=line(E(r.mode),date(r.date),tag("Free"))+meter("Registered",r.count,r.cap);
  if(r.quickFree && r.status==="Cancelled" && r.review)html=hint(E(r.review))+html;
  if (r.announcementOnly) html += hint("Public announcement. No registration fee collected or prize promised.");
  if(r.podium)html+=line("Podium · 70% of booked entry credits","First / second / third · "+r.podium.join("% / ")+"%. No kill bonus. Submit your screenshot within 30 minutes. Unfilled shares are unallocated. Test credits only.");
  else if (r.fee && !r.announcementOnly)
    html += line(
      (data.tournamentTest ? "Simulated performance " : "Historical performance ") +
        money(r.fee * r.cap * 0.6365) +
        " · Winner " +
        money(r.fee * r.cap * 0.0635),
      data.tournamentTest ? "Full-room estimate. Prizes use booked slots and verified kills. The booking account receives test credits after approval. Submit your result within 30 minutes. No real cash." : "Historical full-room estimates. Real paid bookings are unavailable.",
    );
  if (view === "owner" && r.fee && !r.announcementOnly)
    html += line(
      "Owner estimate · 20%",
      "Full capacity less VIP credits · " +
        money(
          r.cap * r.fee * 0.2 - r.players.filter((x) => x.pass).length * r.fee,
        ) +
        " • Host 10%",
    );
  if (manager || reviewer) {
    if (manager && !ended)
      html += manageRoomAccess(r) + form(
        "manage",
        sel(
            "Status",
            "status",
            r.quickFree && r.status==="Open" ? ["Open","Cancelled"] : r.status === "Live"
              ? ["Live", "Completed", "Cancelled"]
              : ["Open", "Live", "Completed", "Cancelled"],
            r.status,
          ),
        "Update match",
        r.id,
      );
    if (manager && r.quickFree && !ended)html+=talkBtn(r);
    if (manager && r.fee && !ended && !r.announcementOnly)
      html += hint(
        "VIP · " +
          (r.count === r.cap ? "Full room" : "Unlocks at full capacity") +
          " · New players with your code only. Up to 3 per room and 20 per month.",
      );
    if (past && !r.fee) {
      html += line(
        "Free tournament",
        E(r.review || "Waiting for host results"),
        tag(r.winner ? "Awarded" : r.verified ? "Closed" : "Review"),
      );
      if (r.report)
        html +=
          line(E(r.report.note), date(r.report.time)+" · Attended slots "+r.players.filter(p=>r.report.attended?.includes(p.user)).map(p=>p.slot).join(", ")) +
          proofImage(r.report.file);
      if (
        !r.verified &&
        manager &&
        r.players.length &&
        Date.now() < r.finished + 86400000
      )
        html += form(
          "report",
          '<label>Winning slot<select name="user">' +
            r.players
              .filter((p) => !p.dq)
              .map(
                (p) =>
                  '<option value="' +
                  p.user +
                  '">#' +
                  p.slot +
                  " · " +
                  E(p.gameId) +
                  "</option>",
              )
              .join("") +
            "</select></label>" +
            ('<p>Mark all slots that played. Winner included automatically.</p>'+r.players.filter(x=>!x.dq).map(x=>'<label class="row"><input type="checkbox" name="attended" value="'+E(x.user)+'"> #'+x.slot+' · '+E(x.gameId)+'</label>').join("")),
          "Submit result",
          r.id,
        );
      if (!r.verified && reviewer && r.report && r.review === "Pending")
        html +=
          actionBtn("Request details", "requestInfo", r, r.host) +
          actionBtn(
            "Verify match result",
            "winner",
            r,
            r.report.user,
            "btn primary",
          );
    }
    if (past && r.fee && !r.announcementOnly) {
      html += line(
        "Host deadline",
        date(r.finished + 86400000),
        tag(r.verified ? "Verified" : r.review || "Awaiting results"),
      );
      if (r.report)
        html +=
          line(E(r.report.note), date(r.report.time)+" · Attended slots "+r.players.filter(p=>r.report.attended?.includes(p.user)).map(p=>p.slot).join(", ")) +
          proofImage(r.report.file);
      if (!r.verified && manager && Date.now() < r.finished + 86400000)
        html += form(
          "report",
          area("Host result summary", "message") + fileInput(),
          "Submit for review",
          r.id,
        );
      if (!r.verified && reviewer)
        html +=
          '<div class="controls">' +
          actionBtn("Request details", "requestInfo", r, r.host) +
          actionBtn("Verify results & credit prizes", "settle", r, "", "btn primary") +
          "</div>" +
          hint(
            "Check screenshots and receipts below. Approve when all eligible results are in, or after " +
              date(r.finished + 1800000) +
              ". Late hosts lose their fee.",
          );
    }
    html +=
      (r.quickFree&&!r.players.length?"":section(r.quickFree?"Players":"Player verification", "users")) +
      r.players
        .map((x) => {
          let buttons = "";
          if (!r.verified && !x.dq && r.status !== "Cancelled") {
            if (reviewer && r.fee && !x.checked)
              buttons += actionBtn("Verify test receipt", "receipt", r, x.user);
            if (
              manager &&
              r.status === "Open" &&
              r.fee &&
              r.count === r.cap &&
              x.first &&
              x.code &&
              !x.pass
            )
              buttons += actionBtn("Gift VIP refund", "pass", r, x.user);

            if (
              view === "owner" &&
              past &&
              x.first &&
              x.proof?.rank > r.cap / r.size / 2 &&
              !x.pass &&
              !x.back
            )
              buttons += actionBtn(
                "50% first-loss reward",
                "cashback",
                r,
                x.user,
              );
            if (manager || reviewer)
              buttons += actionBtn("Disqualify", "disqualify", r, x.user);
          }
          return (
            line(
              "#" + x.slot + " · " + E(x.gameId) + " · " + E(x.uid),
              E(person(x.user).name) +
                " · " +
                (r.quickFree?"Free":E(x.method)+" "+E(x.receipt)) +
                (x.checked ? " ✓" : "") +
                (x.pass ? " · VIP refunded" : "") +
                (x.dq ? " · DQ " + E(x.dq) : "") +
                (x.proof
                  ? "<br>In-game position #" +
                    x.proof.rank +
                    " · " +
                    x.proof.kills +
                    " kills" +
                    (x.prize ? " · Credited " + money(x.prize.paise/100) : "") + proofImage(x.proof.file)
                  : ""),
            ) +
            '<div class="controls">' +
            buttons +
            "</div>"
          );
        })
        .join("");
  } else if (p) {
    html +=
      (r.quickFree?"":steps(3)) +
      line(
        "Slot #" + p.slot + (t > 1 ? " · Captain" : ""),
        E(p.gameId) + " · " + E(p.uid),
        tag(p.pass ? "VIP refunded" : "Registered"),
      );
    if (p.prize) {
      const award=p.prize.coins ? p.prize.coins+" coins added to Rewards" :
        p.prize.paise ? money(p.prize.paise/100)+(p.prize.manual?" added to test credits":" added to demo wallet") : "Result verified";
      html += '<div class="prizeCard"><strong>'+(p.place===1?"🏆 Congratulations! You won!":"Results verified")+'</strong><p>In-game position #'+p.place+' · '+award+'</p><small>'+date(p.prize.time)+(p.prize.reference?' · Ref '+E(p.prize.reference.slice(0,12)):'')+'</small></div>';
    }
    if (p.dq) html += hint("Disqualified · " + E(p.dq));
    else if (!ended)
      html +=
        hint(
          "Note your slot number. Joining a different slot may result in removal or spectator mode.",
        ) +
        '<div id="playerRoomAccess">'+roomAccessContent(r)+'</div>';
    else if (past && r.fee)
      html +=
        line(
          "Screenshot deadline",
          date(r.finished + 1800000),
          tag(p.proof ? "Submitted" : "Proof required"),
        ) +
        (p.proof
          ? hint("In-game position #" + p.proof.rank + " · " + p.proof.kills + " kills · " + (r.verified ? "Review complete" : "Screenshot submitted. Waiting for verification."))
          : p.dq
            ? hint("Entry disqualified.")
            : Date.now() < r.finished + 1800000
              ? form(
                  "proof",
                  hint("Enter the final position on your game result screen. For example, #1 means you won. This is different from your slot number or account level. Upload a screenshot showing position and kills.") +
                  grid(
                    field(
                      t > 1 ? "Team in-game position" : "In-game position",
                      "rank",
                      "",
                      "number",
                      'required min="1" max="' + r.cap / t + '"',
                    ) +
                      field(
                        t > 1 ? "Team kills" : "Kills",
                        "kills",
                        0,
                        "number",
                        'required min="0"',
                      ),
                    "two",
                  ) + fileInput(),
                  "Send result",
                  r.id,
                )
              : hint(
                  "Submission closed. Missing evidence is ineligible for prizes.",
                ));
    if (past)
      html += line(
        "Fair play",
        "Send a private complaint about another team.",
        btn("Report gameplay", "complaint", r.id, "btn soft", "flag"),
      );
    if (ended) html += go("Contact support", "Contact", "btn");
  }
  pop(r.title, html);
  modal.dataset.openRoom = r.id;
}
function rosterRows(players) {
  return players
    .map(
      (x, i) =>
        `<div class="apPlayer"><span>${i + 1}</span><b>${E(x.gameId)}</b><small>UID ${E(x.uid)}</small></div>`,
    )
    .join("");
}
function rosterList(r) {
  if (!r.teams?.length) return "";
  return (
    '<details class="apRoster" ' +
    (r.teams.length <= 2 ? "open" : "") +
    "><summary>Registered lineups · " +
    r.teams.length +
    "</summary>" +
    [...r.teams]
      .sort((a, b) => a.slot - b.slot)
      .map(
        (t) =>
          "<article><b>Slot #" +
          t.slot +
          "</b>" +
          rosterRows(t.roster) +
          "</article>",
      )
      .join("") +
    "</details>"
  );
}
function complaint(r) {
  const options = r.teams.filter((x) => x.slot !== r.registration.slot);
  if (!options.length)
    return pop(
      "Report gameplay",
      hint(
        "No other registered teams in this room. Contact support for other concerns.",
      ) + go("Contact", "Contact"),
    );
  pop(
    "Report gameplay",
    line(E(r.title), "Your slot #" + r.registration.slot) +
      form(
        "complain",
        '<label>Opponent<select name="slot">' +
          options
            .map(
              (x) =>
                '<option value="' +
                x.slot +
                '">#' +
                x.slot +
                " · " +
                x.roster.map((p) => E(p.gameId)).join(", ") +
                "</option>",
            )
            .join("") +
          "</select></label>" +
          sel("Reason", "issue", [
            "Suspected hacking",
            "PC or emulator",
            "Teaming",
            "Other unfair play",
          ]) +
          area("Player UID, time and what happened", "message") +
          fileInput(false) +
          hint(
            "Only the review team receives your report. See Contact for updates.",
          ),
        "Send report",
        r.id,
      ),
  );
}
function slots(r, preview=false) {
  if (!r) return toast("Room unavailable");
  if (!preview && (!bookingState(r).open || !me)) return roomDialog(r);
  const t = team(r),
    n = r.cap / t;
  pop(
    preview ? "Slot availability" : t === 1 ? "Choose a slot" : "Choose a team slot",
    (preview ? hint("Read-only preview. No slot will be reserved and no payment will be taken.") : steps(0)) +
      price(r) +
      meter(
        n - r.count / t + " available · " + t + " per slot",
        r.count / t,
        n,
      ) +
      (t > 1
        ? hint(
            "One captain registers all " +
              t +
              " players. " +
              (r.fee ? money(r.fee * t) + " total per team. " : "") +
              "The captain receives room access and team rewards.",
          )
        : "") +
      '<div class="apSlots ' +
      (t === 1 ? "solo" : "") +
      '">' +
      Array.from({ length: n }, (_, j) => {
        const k = j + 1,
          used = r.slots.includes(k) || j < r.base / t;
        const label =
          "<b>Slot " +
          String(k).padStart(2, "0") +
          "</b><small>" +
          (used ? "Taken" : preview ? "Unreserved" : t > 1 ? t + " players" : "Open") +
          "</small>";
        return used || preview
          ? "<button disabled>" + label + "</button>"
          : btn(label, "seat", r.id + ":" + k, "apSeat");
      }).join("") +
      "</div>",
    t > 1,
  );
}
function details(r, slot) {
  if (!r || !me || !bookingState(r).open) return roomDialog(r);
  const old = draft.id === r.id ? draft : {};
  pop(
    team(r) > 1 ? "Team lineup" : "Player details",
    steps(1) +
      line(
        "Slot #" + slot,
        team(r) + " player" + (team(r) > 1 ? "s · One booking" : ""),
        btn("Change", "slots", r.id),
      ) +
      form(
        "playerInfo",
        hidden("slot", slot) +
          Array.from(
            { length: team(r) },
            (_, j) =>
              '<div class="apMember"><b>Player ' +
              (j + 1) +
              (j === 0 && team(r) > 1 ? " · Captain" : "") +
              "</b>" +
              grid(
                field(
                  "In-game name",
                  "gameId" + (j || ""),
                  old["gameId" + (j || "")] || "", "text", 'required placeholder="Player name" autocomplete="off"',
                ) +
                  field(
                    "Game UID",
                    "uid" + (j || ""),
                    old["uid" + (j || "")] || "", "text", 'required placeholder="Game UID" autocomplete="off"',
                  ),
                "two",
              ) +
              "</div>",
          ).join("") +
          (r.fee
            ? '<div class="promo">' +
              field(
                "VIP promo code · optional",
                "code",
                "",
                "text",
                'maxlength="24" placeholder="Enter code if you have one"',
              ) +
              "<small>First paid entry only. Host selects up to 3 refunds after the room fills.</small></div>"
            : "") +
          tick(
            "mobile",
            "All players will use mobile devices. No PC or emulator.",
          ),
        "Continue",
        r.id,
      ),
  );
}
function checkout(b) {
  draft = b;
  const r = room(b.id);
  if (!r || !me || !bookingState(r).open) return roomDialog(r);
  pop(
    "Confirm entry",
    steps(2) +
      price(r) +
      (r.fee ? hint("Available test credits: " + money(data.testFunds) + ". Request funds in Payments if needed.") : "") +
      line(
        team(r) + " × " + money(r.fee) + " = " + money(r.fee * team(r)),
        "Slot #" + b.slot,
        btn("Edit", "seat", r.id + ":" + b.slot),
      ) +
      rosterRows(
        Array.from({ length: team(r) }, (_, j) => ({
          gameId: b["gameId" + (j || "")],
          uid: b["uid" + (j || "")],
        })),
      ) +
      form(
        "join",
        tick(
          "agree",
          "I understand my slot is confirmed only after submission.",
        ),
        r.fee ? "Book with test credits" : "Confirm free slot",
        r.id,
      ),
  );
}
function reviewPage() {
  let list = data.rooms.filter(
    (r) =>
      (r.fee || r.report || r.status === "Completed") &&
      r.status !== "Cancelled" &&
      match(r.title, r.game, person(r.host).name),
  );
  return (
    head(
      "Match review",
      "Check attendance and winning slots. Request corrections before approval.",
    ) +
    choices(["All", "Active", "Pending", "Verified"]) +
    panel(
      "Verification queue",
      list
        .filter(
          (r) =>
            filter === "All" ||
            filter ===
              (r.verified ? "Verified" : closed(r) ? "Pending" : "Active"),
        )
        .map((r) =>
          line(
            E(r.title) + " · " + E(person(r.host).name),
            E(r.game) +
              " · " +
              r.count +
              " entries · " +
              (r.review || r.status),
            btn("Review", "manage", r.id),
          ),
        )
        .join("") || empty("Nothing to review."),
    )
  );
}
function supportPage() {
  const admin = ["staff", "owner"].includes(view);
  return (
    head(
      "Support inbox",
      "Replies reopen closed conversations. Messages and attachments expire after seven days.",
      me
        ? btn("New message", "compose", "", "btn primary", "plus")
        : btn("Sign in", "login"),
    ) +
    (!admin ? '<button class="btn soft" data-helper="open">Ask AI · Hindi / English</button><br><br>' : "") +
    (!admin
      ? hint(
          "Missing coins? Include the match name and slot number. No screenshot needed.",
        ) + whatsapp()
      : "") +
    choices(["Active", "Closed"]) +
    panel(
      "Conversations",
      data.tickets
        .filter(
          (t) =>
            (filter === "Closed") === (t.status === "Resolved") &&
            match(t.message, t.email),
        )
        .sort((a, b) => b.updated - a.updated)
        .map((t) =>
          line(
            E(t.message),
            E(person(t.user).name) +
              " · " +
              (t.updated ? date(t.updated) : E(t.status)),
            btn("Open", "thread", t.id),
          ),
        )
        .join("") || empty("No conversations here."),
    )
  );
}
const attachments = () =>
  fileInput(false) +
  btn("Record voice note", "record", "", "btn soft", "mic") +
  '<small class="recordStatus"></small>';
function compose(user = "", subject = "") {
  const admin = ["staff", "owner"].includes(view);
  pop(
    "New conversation",
    form(
      "support",
      (admin
        ? '<label>Send to<select name="user">' +
          data.people
            .filter((x) => !["owner", "staff"].includes(x.role))
            .map(
              (x) =>
                '<option value="' +
                x.id +
                '" ' +
                (x.id === user ? "selected" : "") +
                ">" +
                E(x.name) +
                " · " +
                x.id.slice(0, 6) +
                "</option>",
            )
            .join("") +
          "</select></label>"
        : "") +
        field("Subject", "subject", subject) +
        area("Message", "message") +
        attachments(),
      "Send message",
    ),
  );
}
function thread(id) {
  const t = data.tickets.find((x) => x.id === id);
  if (!t) return;
  const admin = ["staff", "owner"].includes(view);
  pop(
    t.message,
    '<div class="conversation">' +
      (t.messages || [])
        .map(
          (x) =>
            '<div class="bubble ' +
            (x.by === me.id ? "mine" : "") +
            '"><small>' +
            E(person(x.by).name) +
            " · " +
            date(x.time) +
            "</small><div>" +
            E(x.message) +
            "</div>" +
            (x.file?.startsWith("data:audio")
              ? '<audio controls src="' + E(x.file) + '"></audio>'
              : proofImage(x.file)) +
            "</div>",
        )
        .join("") +
      "</div>" +
      form(
        "reply",
        field("Reply", "message", "", "text", 'maxlength="1200"') +
          attachments(),
        t.status === "Resolved" ? "Reopen & reply" : "Send reply",
        id,
      ) +
      (admin && t.status !== "Resolved"
        ? actionBtn("Resolve ticket", "resolve", t)
        : "") +
      (view === "owner"
        ? form(
            "ban",
            sel("Chat suspension · days (0 to lift)", "days", [0, 1, 3, 7, 90]),
            "Apply restriction",
            id,
          )
        : ""),
  );
  const box = $(".conversation");
  box.scrollTop = box.scrollHeight;
}
let mic,
  voice = "";
function stopVoice() {
  if (mic?.state === "recording") mic.stop();
  mic?.stream.getTracks().forEach((t) => t.stop());
  mic = null;
  voice = "";
}
const readFile = (f) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(f);
  });
async function record(target) {
  if (mic?.state === "recording") {
    mic.stop();
    return;
  }
  const capture = await navigator.mediaDevices.getUserMedia({ audio: true }),
    chunks = [];
  if (!target.isConnected) {
    capture.getTracks().forEach((t) => t.stop());
    return;
  }
  const m = (mic = new MediaRecorder(capture));
  m.ondataavailable = (e) => chunks.push(e.data);
  m.onstop = async () => {
    capture.getTracks().forEach((t) => t.stop());
    if (target.isConnected) {
      voice = await readFile(
        new Blob(chunks, { type: m.mimeType.split(";")[0] }),
      );
      target.textContent = "Record again";
      $(".recordStatus").textContent = "Voice note ready";
    }
  };
  m.start();
  target.textContent = "Stop recording";
  setTimeout(() => {
    if (m.state === "recording") m.stop();
  }, 45000);
}
async function resize(file) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
    throw Error("Select an image");
  const img = await createImageBitmap(file),
    c = document.createElement("canvas"),
    scale = Math.min(1, 1600 / Math.max(img.width, img.height));
  c.width = img.width * scale;
  c.height = img.height * scale;
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return c.toDataURL("image/jpeg", 0.83);
}
function creatorEarn() {
  return (
    head(
      "Earn",
      "Your wallet, verified match fees and creator milestones.",
      go("Withdrawals", "Withdrawals", "btn primary"),
    ) +
    grid(
      stat("Available", rupees(data.finance.wallet.available), "wallet") +
        stat("New followers · 30 days", me.recent, "heart") +
        stat("Active days", me.active, "award"),
    ) +
    section("Creator goals", "award") +
    grid(
      panel(
        "Consistency " + (me.loyal ? tag("Loyalty ✓") : ""),
        meter("₹10 milestone", me.active, 15) +
          meter("₹50 · 2,000 followers required", me.active, 30) +
          hint(
            "Check in daily. Miss three consecutive days to reset loyalty. Rewards are one-time.",
          ) +
          go("Check in", "Rewards", "btn"),
      ) +
        panel(
          "Audience",
          meter("Loyal creator · 70% ad share", person(me.id).followers, 1000) +
            meter("₹1,000–₹5,000 review", me.recent, 10000) +
            hint(
              "Your current website ad rate is " +
                Math.round(me.rate * 100) +
                "%. Reach 10,000 new followers in 30 days for a 65% rate or keep the higher loyalty rate.",
            ),
        ),
      "two",
    ) +
    section("Earnings history", "wallet") +
    panel(
      "Credits & spending",
      data.finance.cashLedger
        .map((x) =>
          line(
            x.reason === "Starting test balance (demo)"
              ? "Excluded · Former starting credit"
              : E(x.reason),
            date(x.time),
            tag(rupees(x.delta)),
          ),
        )
        .join(""),
    )
  );
}
function adStrip() {
  const ad = nextCampaign();
  return ad
    ? '<div class="sponsor"><img width="92" alt="" src="https://i.ytimg.com/vi/' +
        ad.video +
        '/mqdefault.jpg">' +
        tag("Sponsored") +
        " <b>" +
        E(ad.title) +
        "</b> · " +
        E(person(ad.creator).name) +
        btn("Watch", "impression", ad.id, "btn soft") +
        "</div>"
    : "";
}
function accessPage() {
  return (
    head(
      "Staff access",
      "Review matches and messages. Owner financial controls remain private.",
      go("Work board", "Work board", "btn primary"),
    ) +
    grid(
      panel(
        "Add reviewer",
        form(
          "staffAccount",
          field("Name", "name") +
            field("Work email", "email", "", "email") +
            field(
              "Temporary password · 12+ characters",
              "password",
              "",
              "password",
              'required minlength="12"',
            ) +
            hint("Sign in at /staff. Share the temporary password privately."),
          "Create staff account",
        ),
      ) +
        panel(
          "Review team",
          data.users
            .filter((x) => x.role === "staff")
            .map((x) =>
              line(
                E(x.name),
                E(x.email),
                actionBtn(x.disabled ? "Restore" : "Suspend", "suspend", x),
              ),
            )
            .join("") || empty("No reviewers yet."),
        ),
      "two",
    )
  );
}
function finances() {
  const ads = data.ledger.filter((x) => x.type === "Website ads" && !x.sample);
  const gross = ads.reduce((n, t) => n + t.amount, 0),
    share = ads.reduce((n, t) => n + t.share, 0);
  const rooms = data.rooms.filter((r) => r.fee && !r.announcementOnly && r.status !== "Cancelled"),
    pool = rooms.reduce((n, r) => n + r.players.length * r.size * r.fee, 0);
  return (
    head(
      "Finance",
      "Review test funding requests. Approval adds simulated credits only; no real money is transferred.",
    ) +
    depositsUI(true) + archivedFunding() +
    grid(
      stat("Recorded ad revenue", money(gross), "radio") +
        stat("Creator credits", money(share), "users") +
        stat("Owner ad share", money(gross - share), "wallet"),
    ) +
    section("Tournaments", "trophy") +
    panel(
      "Allocation · confirmed test entries",
      line("Collection", money(pool)) +
        line(
          "Players · 70%",
          "63.65% performance · 6.35% winner",
          tag(money(pool * 0.7)),
        ) +
        line("Host · 10%", "Held until review", tag(money(pool * 0.1))) +
        line(
          "Website · 20%",
          "Before VIP and cashback",
          tag(money(pool * 0.2)),
        ) +
        line(
          "VIP credits",
          money(data.passes.reduce((n, v) => n + v.amount, 0)),
        ) +
        line(
          "First-loss credits",
          money(
            rooms.reduce(
              (n, r) =>
                n + (r.players.filter((x) => x.back).length * r.fee) / 2,
              0,
            ),
          ),
        ),
    ) +
    section("Ad attribution", "video") +
    grid(
      data.users
        .filter((x) => x.role === "creator")
        .map((x) => {
          const records = ads.filter((t) => t.creator === x.id),
            g = records.reduce((n, t) => n + t.amount, 0),
            h = records.reduce((n, t) => n + t.share, 0);
          return panel(
            E(x.name),
            line(
              "Recorded " + money(g),
              "Creator " + money(h) + " · Owner " + money(g - h),
            ) + hint("Payment actions paused."),
          );
        })
        .join(""),
    ) +
    section("History", "history") +
    panel("All events", ledger(data.ledger))
  );
}
function applyPage() {
  return (
    head(
      "Creator verification",
      "Reviewer approval unlocks tournament hosting.",
    ) +
    grid(
      panel(
        "Eligibility",
        meter("New followers · 30 days", me.recent, 500) +
          meter("Stream visits", me.views, 100) +
          hint(
            "Reach both targets or have 5,000 YouTube subscribers. Publish a promo video and add your channel link on YouTube.",
          ) +
          line(
            "Your ArenaPass link",
            E(location.origin + "/channel/" + me.id),
            btn("Copy", "channelLink"),
          ),
      ) +
        panel(
          "Channel details",
          me.status === "Pending"
            ? line("Awaiting review", E(me.channel), tag("Pending"))
            : form(
                "apply",
                field("Public YouTube channel", "channel", "", "url") +
                  field("YouTube subscribers", "subs", 0, "number") +
                  field("Promo video link", "video", "", "url") +
                  hint(
                    "Paste a YouTube share or Studio video URL. The owner needs access to the public or unlisted video.",
                  ) +
                  field("Mobile", "mobile", me.mobile) +
                  tick("proof", "I added my ArenaPass link to YouTube."),
                "Send for review",
              ),
        ),
      "two",
    )
  );
}
function staffHome() {
  return (
    grid(
      stat(
        "Awaiting review",
        data.rooms.filter((x) => x.finished && x.fee && !x.verified).length,
        "trophy",
      ) +
        stat(
          "Active tickets",
          data.tickets.filter((t) => t.status !== "Resolved").length,
          "mail",
        ) +
        stat(
          "Open matches",
          data.rooms.filter((r) => !closed(r)).length,
          "radio",
        ),
    ) +
    section("Next actions", "clock") +
    panel(
      "Queues",
      line(
        "Match verification",
        "Receipts and results",
        go("Open", "Match review"),
      ) + line("Support", "Reply by text or voice", go("Open", "Tickets")),
    ) +
    section("Account", "settings") +
    panel(
      "Change password",
      form(
        "password",
        field("Current password", "current", "", "password") +
          field("New password · 12+", "password", "", "password"),
        "Update",
      ),
    )
  );
}
function openPasses() {
  return (
    head("VIP passes", "New players · Full paid rooms only") +
    '<div class="promo"><small>YOUR PROMO CODE</small><strong class="code">' +
    E(me.code) +
    "</strong>" +
    btn("Copy code", "promoCopy") +
    "</div>" +
    meter(
      "Monthly refunds",
      data.passes.filter((x) => x.month === data.month).length,
      20,
    ) +
    hint(
      "Select a registered first-time player who entered your code. Up to three gifts per full paid room.",
    ) +
    section("Paid matches", "ticket") +
    grid(
      mine()
        .filter((x) => x.fee && x.status === "Open")
        .map((x) => roomCard(x, true))
        .join("") || empty("No open paid matches."),
    ) +
    section("Recipients", "users") +
    panel(
      "Reward history",
      data.passes
        .map((x) => line(E(person(x.user).name), x.month, tag(money(x.amount))))
        .join("") || empty("No gifts yet."),
    )
  );
}
function newPage() {
  switch (tab) {
    case "Arena videos":
      return nativePage();
    case "Overview":
      if (view === "staff")
        return (
          head(
            "Staff overview",
            "Review results and help players.",
            go(
              "My tasks · " +
                data.tasks.filter(
                  (t) => !["Done", "Cancelled"].includes(t.state),
                ).length,
              "My tasks",
              "btn primary",
            ),
          ) + staffHome()
        );
      break;
    case "Contact":
    case "Tickets":
      return supportPage();
    case "Match review":
      return reviewPage();
    case "Work board":
    case "My tasks":
      return workBoard();
    case "Staff":
      return accessPage();
    case "Apply":
      return applyPage();
    case "Finance":
      return finances();
    case "Revenue":
      return creatorEarn();
    case "Promotions":
      return promotion();
    case "VIP passes":
      return openPasses();
    case "Past tournaments":
      return (
        head(tab, "Closed events and verified results") +
        grid(
          (view === "public" ? data.rooms : mine())
            .filter(closed)
            .map(
              (r) =>
                "<div>" +
                roomCard(r, view !== "public") +
                (r.needsProof
                  ? btn(
                      "Upload screenshot · In-game position & kills",
                      "uploadResult",
                      r.id,
                      "btn primary full",
                    )
                  : r.registration?.proof
                    ? tag("Screenshot submitted")
                    : "") +
                "</div>",
            )
            .join("") || empty("No past tournaments yet."),
        )
      );
  }
}
async function extraClick(a, k, target) {
  switch (a) {
    case "roomChat":
      return openTalk(k);
    case "complaint":
      return complaint(room(k));
    case "task":
      return taskDialog(k);
    case "assignTasks":
      return assignDialog();
    case "channelLink":
      await navigator.clipboard.writeText(
        location.origin + "/channel/" + me.id,
      );
      return toast("Channel link copied");
    case "promoCopy":
      await navigator.clipboard.writeText(me.code);
      return toast("Promo code copied");
    case "compose":
      return compose();
    case "thread":
      return thread(k);
    case "record":
      return record(target);
    case "localClip":
      return playNative(k);
    case "previewSlots":
      return slots(room(k), true);
    case "slots":
      return slots(room(k));
    case "seat": {
      const [id, slot] = k.split(":");
      return details(room(id), slot);
    }
    case "operate": {
      const [act, id, user] = k.split(":"),
        b = { id, user };
      if (act === "disqualify") {
        b.reason = prompt("Reason for disqualification");
        if (!b.reason) return;
      }
      if (!confirm(["settle","winner"].includes(act) ? "Confirm the winning slot and attendance? Approval credits rewards immediately and closes review." : "Confirm this action?")) return;
      await api(act, b);
      if (act === "requestInfo") {
        render();
        return openTalk(id);
      }
      if (room(id)) {
        render();
        return roomDialog(room(id), true);
      }
      return done("Updated");
    }
    case "impression": {
      const video = data.ads.find((x) => x.id === k).video;
      if (me) await api("impression", { id: k });
      return openYT(video);
    }
    case "showPass": {
      const input = target.previousElementSibling;
      const reveal = input.type === "password";
      input.type = reveal ? "text" : "password";
      target.title = (reveal ? "Hide " : "Show ") + target.dataset.label;
      target.setAttribute("aria-label", target.title);
      return;
    }
    case "orientation": {
      modal.classList.toggle("portrait");
      target.textContent = modal.classList.contains("portrait")
        ? "Landscape"
        : "Portrait";
      return;
    }
    case "cinema":
      modal.classList.toggle("cinema");
      return;
    case "reload": {
      const el = $(".watch iframe");
      el.src = el.src;
      return;
    }
    case "chatMode":
    case "pin":
      await api(a, { id: watch, comment: k });
      refreshChat();
      return;
    case "shareLive":
      if (!me) return auth();
      return pop(
        "Share a live broadcast",
        liveGuide()+form(
          "stream",
          field("Title", "title") +
            sel("Game", "game", Object.keys(data.games)) +
            field("Public YouTube Live URL", "url", "", "url") +
            sel("Video format", "format", ["Landscape", "Portrait"]) +
            hint(
              "Enable embedding in YouTube Studio. Paste a watch or /live/ video URL.",
            ),
          "Publish & notify",
        ),
      );
  }
}
function roomAlert() {
  if (!me || modal.open || view !== "public") return;
  for (const r of data.rooms) {
    const key = "room-" + me.id + r.id + (r.roomReleaseVersion || r.date);
    if (r.joined && !r.registration?.dq && (r.secret || (r.roomId && r.roomPassword)) && !closed(r) && !sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, "1");
      return roomDialog(r);
    }
  }
}
let mediaTimer;
function stopNative() {
  clearInterval(mediaTimer);
}
function nativePage() {
  return (
    head(
      "Arena videos",
      "Watch community videos hosted by ArenaPass.",
      go("Rewards", "Rewards"),
    ) +
    officialVideos() +
    adStrip() +
    (me
      ? meter(
          "Daily watch goal · minutes",
          me.watchDay === data.today ? Math.floor((me.watched || 0) / 60) : 0,
          180,
        )
      : "") +
    hint(
      "Only eligible creators earn coins. YouTube viewing and advertisements do not earn coins.",
    ) +
    section("Video library", "video") +
    grid(
      data.native
        .filter((x) => x !== "sponsor.mp4")
        .map(
          (x, j) =>
            '<button class="card" data-a="localClip" data-key="' +
            E(x) +
            '"><span class="shot"><img src="/media/' +
            ((j % 8) + 1) +
            '.webp" alt=""><span class="play">' +
            i("play") +
            '</span></span><div class="pad"><h3>' +
            E(
              x === "lesson.mp4"
                ? "ArenaPass quick guide"
                : x.replace(".mp4", "").replaceAll("-", " "),
            ) +
            "</h3><small>ArenaPass video</small></div></button>",
        )
        .join(""),
    )
  );
}
function playNative(clip) {
  if (!data.native.includes(clip)) return;
  pop(
    clip === "lesson.mp4" ? "ArenaPass quick guide" : clip.replace(".mp4", ""),
    '<video controls playsinline class="video" id="native" src="/media/' +
      E(clip) +
      '"></video><div id="break"></div>',
    true,
  );
  const v = $("#native");
  let seconds = 0,
    last = 0,
    busy = false;
  mediaTimer = setInterval(async () => {
    if (busy || !v.isConnected) return;
    const on =
      !v.paused &&
      !v.seeking &&
      v.playbackRate === 1 &&
      !document.hidden &&
      v.currentTime > last;
    last = v.currentTime;
    if (!on) return;
    seconds += 5;
    if (seconds >= 600 && data.native.includes("sponsor.mp4")) {
      seconds = 0;
      v.pause();
      v.hidden = true;
      $("#break").innerHTML =
        '<b>Sponsored break</b><video controls autoplay playsinline class="video" src="/media/sponsor.mp4"></video><button id="resume" class="btn">Resume video</button>';
      const resume = () => {
        v.hidden = false;
        $("#break").innerHTML = "";
        v.play().catch(error);
      };
      $("#break video").onended = resume;
      $("#resume").onclick = resume;
      return;
    }
    if (me && !["owner", "staff"].includes(me.role)) {
      busy = true;
      try {
        await api("mediaTick", { clip, playing: true });
      } catch (e) {
        error(e);
      } finally {
        busy = false;
      }
    }
  }, 5000);
}
function picker() {
  return (
    '<label>Assign to<select name="worker"><option value="">Auto · Balance open work</option>' +
    data.users
      .filter((x) => x.role === "staff" && !x.disabled)
      .map(
        (x) =>
          '<option value="' +
          x.id +
          '">' +
          E(x.name) +
          " · " +
          E(x.email) +
          "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
function assignDialog() {
  pop(
    "Assign work",
    form(
      "assign",
      area("One task per line · up to 160 characters each", "title") +
        picker() +
        hint(
          "Each task goes to one reviewer. With no active staff, work waits in the queue.",
        ),
      "Send assignments",
    ),
  );
}
function workBoard() {
  const owner = view === "owner",
    tasks = data.tasks.filter((t) => t.state !== "Cancelled"),
    people = owner ? data.users.filter((x) => x.role === "staff") : [me];
  return (
    head(
      owner ? "Work board" : "My tasks",
      owner
        ? "Track assignments, reviews and completed work."
        : "Open an assignment to start work or request a handoff.",
      owner
        ? btn("Assign tasks", "assignTasks", "", "btn primary", "plus")
        : "",
    ) +
    line(
      "Pending tasks",
      "All unfinished assignments",
      tag(tasks.filter((t) => !["Done", "Cancelled"].includes(t.state)).length),
    ) +
    '<div class="apScores">' +
    people
      .map((p) => {
        const list = tasks.filter((t) => t.worker === p.id),
          n = list.filter((t) => t.state === "Done").length,
          updated = list
            .flatMap((t) => t.history)
            .filter((h) => h.actor === p.id)
            .sort((a, b) => b.time - a.time)[0];
        return panel(
          '<div class="between">' +
            E(p.name) +
            tag(p.disabled ? "Suspended" : p.online ? "Online" : "Offline") +
            "</div>",
          meter(
            (list.length ? Math.round((100 * n) / list.length) : 0) +
              "% complete",
            n,
            list.length,
          ) +
            "<small>" +
            list.filter((x) => x.state === "In progress").length +
            " in progress · " +
            list.filter((x) => x.state === "Submitted").length +
            " awaiting approval</small><p>" +
            (updated
              ? E(updated.text) + " · " + date(updated.time)
              : "No activity recorded") +
            "</p>",
        );
      })
      .join("") +
    "</div>" +
    hint(
      "Progress counts finished tasks out of assigned tasks. Online means connected within the past minute.",
    ) +
    hint("Staff payments · Upcoming feature") +
    section("Assignments", "clipboard-list") +
    panel(
      "Work queue",
      tasks
        .filter((t) => match(t.title, t.state, person(t.worker).name))
        .sort(
          (a, b) =>
            Number(a.state === "Done") - Number(b.state === "Done") ||
            b.updated - a.updated,
        )
        .map((t) =>
          line(
            E(t.title),
            (t.worker ? E(person(t.worker).name) : "Unassigned") +
              " · " +
              date(t.updated),
            '<div class="controls">' +
              tag(t.state) +
              btn("Open", "task", t.id) +
              "</div>",
          ),
        )
        .join("") || empty("No assignments yet."),
    ) +
    (owner
      ? section("Recent staff actions", "history") +
        panel(
          "Activity",
          data.tasks
            .flatMap((t) => t.history.map((h) => ({ ...h, title: t.title })))
            .sort((a, b) => b.time - a.time)
            .slice(0, 35)
            .map((h) =>
              line(
                E(h.by) + " · " + E(h.text),
                E(h.title) + " · " + date(h.time),
              ),
            )
            .join("") || empty("Your team’s actions will appear here."),
        )
      : "")
  );
}
function taskDialog(k) {
  const t = data.tasks.find((x) => x.id === k);
  if (!t) return toast("This task has been reassigned");
  const owner = view === "owner",
    active = !["Done", "Cancelled"].includes(t.state);
  const action = (op, body = "") =>
    form("work", hidden("op", op) + body, op, t.id);
  let html = line(
    E(t.title),
    t.worker ? E(person(t.worker).name) : "Waiting for staff",
    tag(t.state),
  );
  if (t.kind === "channel") html += active ? review(t.link) : tag(t.state);
  else if (t.kind === "ticket")
    html += btn("Open conversation", "thread", t.link, "btn soft full");
  else if (t.kind)
    html +=
      talkBtn(room(t.link)) +
      btn("Open match review", "manage", t.link, "btn soft full");
  if (active) {
    if (owner) {
      if (t.state === "Submitted")
        html +=
          action("Approve") +
          action("Return", field("Correction needed", "note"));
      html += action(
        "Reassign",
        picker().replace(
          '<option value="">Auto · Balance open work</option>',
          "",
        ),
      );
    } else if (t.state !== "Submitted") {
      if (t.state === "Assigned") html += action("Start");
      if (t.kind)
        html += hint(
          {
            channel: "Check the channel and decide on the application",
            ticket: "Reply and resolve the ticket",
            receipt: "Check the receipt for the assigned slot",
            match: "Review the report and settle eligible results",
          }[t.kind] + " to complete this task.",
        );
      else if (t.state === "In progress")
        html += action("Submit", area("Work completed and evidence", "note"));
      html +=
        "<details><summary>Request handoff</summary>" +
        action("Decline", field("Reason", "note")) +
        "</details>";
    }
  }
  pop(
    "Assignment",
    '<div class="stack">' +
      html +
      "<h3>Activity</h3>" +
      t.history
        .map((h) => line(E(h.text), E(h.by) + " · " + date(h.time)))
        .join("") +
      "</div>",
  );
}

function talkBtn(r) {
  if (!r?.conversation) return "";
  return (
    '<div class="apTalk">' +
    btn(
      "Tournament chat · " + r.conversation.length,
      "roomChat",
      r.id,
      "btn primary",
      "message-circle",
    ) +
    (r.quickFree?"<small>Private · No upload required</small></div>":"<small>Private · Text, voice notes and screenshots</small></div>")
  );
}
function openTalk(id) {
  const r = room(id);
  if (!r?.conversation) return toast("Open an assigned match first");
  pop(
    "Tournament chat",
    line(
      E(r.title),
      "Host and assigned reviewers · 7-day history",
      btn("Review", "manage", id),
    ) +
      '<div class="conversation" id="apChat" data-room="' +
      id +
      '"></div>' +
      form(
        "roomChat",
        field(
          "Message",
          "message",
          "",
          "text",
          'maxlength="1200" placeholder="Ask for a result or missing evidence"',
        ) + attachments(),
        "Send to tournament chat",
        id,
      ),
  );
  syncTalk();
}
function syncTalk() {
  const el = $("#apChat");
  if (!el || !modal.open) return;
  const list = room(el.dataset.room)?.conversation;
  if (!list) return close();
  const sig = list.length + "-" + list.at(-1)?.id;
  if (el.dataset.sig === sig) return;
  el.dataset.sig = sig;
  el.innerHTML =
    list
      .map(
        (m) =>
          '<div class="bubble ' +
          (m.by === me.id ? "mine" : "") +
          '"><small>' +
          E(m.name) +
          " · " +
          E(m.role) +
          " · " +
          date(m.time) +
          "</small><div>" +
          E(m.message) +
          "</div>" +
          (m.file?.startsWith("data:audio")
            ? '<audio controls src="' + E(m.file) + '"></audio>'
            : proofImage(m.file)) +
          "</div>",
      )
      .join("") ||
    empty(
      "Ask the host for details here. Voice notes can be up to 45 seconds.",
    );
  el.scrollTop = el.scrollHeight;
}
