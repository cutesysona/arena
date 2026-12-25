const freeLaunch=require("./free").enabled;
const full = (r) =>
  r.players.length * r.size === r.cap &&
  (!(/^Free Fire/.test(r.game) && r.mode.startsWith("Battle Royale")) ||
    r.cap === 48);
const F = require("./finance"),
  day = 86400000,
  today = (t = Date.now()) => new Date(t + 19800000).toISOString().slice(0, 10);
function stats(s, u) {
  const followers = s.users.filter((x) => x.follows?.includes(u.id)),
    recent = followers.filter(
      (x) => x.followAt?.[u.id] > Date.now() - 30 * day,
    ).length;
  const days = [...new Set(u.days || [])].sort().reverse();
  let prev = Date.parse(today()),
    active = 0;
  for (const d of days) {
    const at = Date.parse(d);
    if (prev - at > (active ? 3 : 2) * day) break;
    active++;
    prev = at;
  }
  const loyal = active >= 30;
  return {
    active,
    loyal,
    recent,
    views: u.views || 0,
    eligible: (recent >= 500 && u.views >= 100) || u.subs >= 5000,
    rate:
      loyal && followers.length >= 1000 ? 0.7 : recent >= 10000 ? 0.65 : 0.5,
  };
}
function prune(s) {
  let changed = false;
  const before = s.roomMessages?.length || 0;
  s.roomMessages = (s.roomMessages || []).filter(
    (m) => m.time > Date.now() - 7 * day,
  );
  if (before !== s.roomMessages.length) changed = true;
  for (const t of s.tickets)
    if (t.messages) {
      const n = t.messages.length;
      t.messages = t.messages.filter((m) => m.time > Date.now() - 7 * day);
      if (n !== t.messages.length) changed = true;
    }
  return changed;
}
function handle(ctx) {
  const { u, s, b, num, str, id, check, find, hash, entry, vid, month } = ctx,
    a = b.action,
    owner = u.role === "owner",
    staff = owner || u.role === "staff",
    creator = u.role === "creator",
    now = Date.now();
  const notify = (to, message, extra = {}) =>
    s.notices.unshift({ time: now, to, message, ...extra });
  const alert = (text, extra = {}) =>
    s.users
      .filter((v) => ["owner", "staff"].includes(v.role))
      .forEach((v) => notify(v.id, text, extra));
  const user = (x) => s.users.find((v) => v.id === x);
  const grant = (uid, n, label) => F.credit(s, uid, n, label, id);
  const upload = (audio = false) => {
    const v = str("file", 2200000);
    const img =
      /^data:image\/(png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/|webp;base64,UklGR)[\w+/]+=*$/.test(
        v,
      );
    check(
      img ||
        (audio &&
          /^data:audio\/(webm|ogg|mp4)(;codecs=opus)?;base64,[\w+/]+=*$/.test(
            v,
          )),
      "Use a JPG, PNG, WebP or short voice note under 1.5 MB",
    );
    return v;
  };
  if (a === "roomChat") {
    require("./review").chat(s, u, find(s.rooms), b, {
      check,
      str,
      upload,
      id,
    });
    return true;
  }
  if (a === "staffAccount") {
    check(owner);
    const email = str("email").toLowerCase(),
      pw = str("password", 128);
    check(
      !s.users.some((x) => x.email === email) && pw.length >= 12,
      "Use a new email and 12+ characters",
    );
    s.users.push({
      id: id(),
      role: "staff",
      pic: 68,
      name: str("name", 30),
      email,
      key: hash(pw),
    });
  } else if (a === "suspend") {
    const v = find(s.users);
    check(owner && v.role === "staff");
    v.disabled = !v.disabled;
  } else if (
    a === "support" ||
    a === "reply" ||
    a === "resolve" ||
    a === "ban"
  ) {
    let t;
    if (a === "support") {
      const target = staff ? find(s.users, "user") : u;
      t = {
        id: id(),
        user: target.id,
        email: target.email,
        message: str("subject", 100),
        messages: [],
        status: "Active",
      };
      s.tickets.unshift(t);
    } else t = find(s.tickets);
    check(staff || t.user === u.id);
    if (a === "ban") {
      check(owner && user(t.user) && [0, 1, 3, 7, 90].includes(+b.days));
      user(t.user).muted = now + Number(b.days) * day;
      return true;
    }
    if (a === "resolve") {
      check(staff);
      t.status = "Resolved";
      notify(t.user, "Ticket closed · " + t.message, { ticket: t.id });
      return true;
    }
    check(
      staff || !(u.muted > now),
      "Messaging paused until " +
        new Date(u.muted || now).toLocaleString("en-IN"),
    );
    const message = str("message", 1200, true);
    check(message || b.file, "Write a reply or attach evidence");
    (t.messages ??= []).push({
      time: now,
      by: u.id,
      message,
      file: b.file ? upload(true) : "",
    });
    t.status = "Active";
    t.updated = now;
    if (staff)
      notify(t.user, "Support replied · " + t.message, { ticket: t.id });
    else alert("New message · " + t.message, { ticket: t.id });
  } else if (a === "complain") {
    const room = find(s.rooms),
      me = room.players.find((p) => p.user === u.id),
      other = room.players.find((p) => p.slot === +b.slot);
    check(
      me &&
        room.status === "Completed" &&
        other &&
        other !== me &&
        !(u.muted > now),
      "Select another registered team after the match",
    );
    check(
      !s.tickets.some(
        (t) =>
          t.room === room.id && t.user === u.id && t.opponent === other.slot,
      ),
      "Open your existing report in Contact to add more evidence.",
    );
    const issue = str("issue", 50),
      message = str("message", 1200);
    const ticket = {
      id: id(),
      room: room.id,
      opponent: other.slot,
      user: u.id,
      email: u.email,
      status: "Active",
      updated: now,
      message: issue + " · " + room.title + " · Slot #" + other.slot,
      messages: [
        {
          by: u.id,
          time: now,
          message:
            "Reporting slot #" +
            me.slot +
            " against #" +
            other.slot +
            " — " +
            message,
          file: b.file ? upload() : "",
        },
      ],
    };
    s.tickets.unshift(ticket);
    notify(u.id, "Report received · " + room.title, { ticket: ticket.id });
    notify("host", ticket.message, { ticket: ticket.id });
  } else if (a === "join") {
    const r = find(s.rooms),
      size = r.size,
      total = size * r.fee,
      slot = r.quickFree ? Array.from({length:r.cap},(_,i)=>i+1).find(n=>!r.players.some(p=>p.slot===n)) : num("slot", 1, r.cap / size),
      code = str("code", 24, true).toUpperCase(),
      uid = str("uid", 45);
    check(!r.announcementOnly, "Paid bookings are not enabled for this event");
    check(!staff && r.host !== u.id, "Use a separate player account to book this slot");
    check(r.status === "Open" && r.date > now, "Registration has ended");
    check(r.quickFree || b.mobile === "on", "Confirm mobile play only");
    const roster = Array.from({ length: size }, (_, i) => ({
      gameId: str("gameId" + (i || ""), 45),
      uid: str("uid" + (i || ""), 45),
    }));
    const ids = new Set(roster.map((v) => v.uid.toLowerCase()));
    check(
      ids.size === size &&
        slot > r.base / size &&
        r.players.length * size + r.base < r.cap &&
        !r.players.some(
          (p) =>
            p.slot === slot ||
            p.user === u.id ||
            (p.roster || [p]).some((v) => ids.has(v.uid.toLowerCase())),
        ),
      "Slot or game UID already registered. Choose another slot.",
    );
    const first =
      !!r.fee &&
      !s.rooms.some(
        (v) =>
          v.fee &&
          v.status !== "Cancelled" &&
          v.players.some((p) => p.user === u.id),
      );
    check(
      !code || (first && code === user(r.host).code),
      "VIP codes are for your first paid match with this host code.",
    );
    if (r.fee) {
      check(
        ["Wallet", "Paytm / UPI simulation", "Manual test credits"].includes(b.method),
        "Choose demo payment",
      );
      if (b.method === "Wallet") {
        check(
          F.wallet(s, u.id).available >= total * 100,
          "Insufficient wallet balance",
        );
        grant(u.id, -100 * total, "Booking · " + r.title);
      }
      entry("Entry", total, r.host, 0, { room: r.id });
    }
    r.players.push({
      user: u.id,
      slot,
      uid,
      roster,
      gameId: str("gameId", 45),
      first,
      code,
      method: r.fee ? b.method : "Free",
      receipt: id().slice(0, 12),
      checked: !!r.fee && b.method === "Manual test credits",
    });
    notify(
      u.id,
      r.title +
        " · Slot " +
        slot +
        (r.roomAccessVersion === 2
          ? (r.roomReleasedAt ? " confirmed. Room ID and password are ready." : " confirmed. You will be notified when the host releases the room details.")
          : " confirmed. Room unlocks 5 minutes before play."),
      { room: r.id },
    );
  } else if (
    [
      "manage",
      "saveRoomAccess",
      "releaseRoomAccess",
      "pass",
      "proof",
      "report",
      "disqualify",
      "cashback",
      "settle",
      "winner",
      "receipt",
      "requestInfo",
    ].includes(a)
  ) {
    const r = find(s.rooms),
      manager = owner || (creator && r.host === u.id),
      p = r.players.find((x) => x.user === (a === "proof" ? u.id : b.user));
    check(!r.verified && r.status !== "Cancelled", "This event is closed");
    check(!r.announcementOnly || ["manage", "saveRoomAccess"].includes(a), "No paid booking or room release for announced events");
    if (a === "saveRoomAccess" || a === "releaseRoomAccess") {
      check(manager && ["Open","Live"].includes(r.status), "Only the host or owner can manage an active room");
      if (a === "saveRoomAccess") {
        const roomId = str("roomId", 80), roomPassword = str("roomPassword", 80);
        const changed = r.roomAccessVersion !== 2 || r.roomId !== roomId || r.roomPassword !== roomPassword;
        r.roomAccessVersion = 2;
        r.roomId = roomId;
        r.roomPassword = roomPassword;
        if(r.quickFree){
          check(now<r.date,"Room deadline passed");
          r.roomReleasedAt=now;
          if(changed)for(const x of r.players.filter(x=>!x.dq))notify(x.user,r.title+" · Room details ready. Open My tournaments.",{room:r.id});
        }else if (changed) r.roomReleasedAt = 0;
        delete r.secret;
      } else {
        check(r.roomAccessVersion === 2 && r.roomId && r.roomPassword, "Save both room fields first");
        check(!r.roomReleasedAt, "Room access is already published");
        r.roomReleasedAt = now;
        for (const p of r.players.filter(p => !p.dq))
          notify(p.user, r.title + " · Room ID and password ready! Open your tournament · Slot " + p.slot, {room:r.id});
      }
    } else if (a === "manage") {
      check(
        manager &&
          r.status !== "Completed" &&
          ["Open", "Live", "Completed", "Cancelled"].includes(b.status),
      );
      check(!(r.status === "Live" && b.status === "Open"));
      if (r.roomAccessVersion !== 2 && Object.hasOwn(b,"secret")) r.secret = str("secret", 120, true);
      if (r.status !== b.status) {
        if(r.quickFree && ["Live","Completed"].includes(b.status))check(r.roomReleasedAt && now>=r.date,"Share room details and wait for the scheduled start.");
        if (b.status === "Completed") {
          r.finished = now;
          if (r.announcementOnly) { r.verified = true; r.review = "Announcement closed · No payments"; }
          if (!r.fee && (freeLaunch?!r.players.length:!full(r))) {
            r.verified = true;
            r.review = "Closed · Not full · No prize";
            notify(r.host, r.title + " · No prize. The room did not fill.");
          }
          r.players.forEach((x) =>
            notify(
              x.user,
              r.title + (r.fee ? " · Match closed" : " · Match finished"),
              { room: r.id },
            ),
          );
        }
        if (b.status === "Live")
          notify(null, r.title + " is live!", { room: r.id, tournamentLive: true });
        if (b.status === "Cancelled")
          for (const x of r.players) {
            if (x.method === "Wallet" && (!x.pass || r.size > 1))
              grant(
                x.user,
                (r.size - Number(!!x.pass)) * r.fee * 100,
                "Cancellation refund",
              );
            if (x.method === "Manual test credits") {
              const refund = (r.size - Number(!!x.pass)) * r.fee;
              if (refund > 0) s.testFunding.ledger.unshift({id:id(), user:x.user, delta:refund, reason:"Test cancellation refund · " + r.title, time:Date.now()});
            }
            notify(x.user, r.title + " cancelled");
          }
        r.status = b.status;
      }
    } else if (a === "receipt") {
      check((staff || manager) && p && r.fee);
      p.checked = true;
    } else if (a === "pass") {
      check(
        manager &&
          r.fee &&
          r.status === "Open" &&
          r.players.length * r.size + r.base === r.cap &&
          p?.first &&
          p.code &&
          !p.pass &&
          !p.dq,
        "Full paid room and eligible new player required",
      );
      check(
        s.passes.filter((v) => v.creator === r.host && v.month === month())
          .length < 20 && r.players.filter((x) => x.pass).length < 3,
        "VIP limit reached",
      );
      p.pass = true;
      s.passes.push({
        creator: r.host,
        room: r.id,
        user: p.user,
        month: month(),
        amount: r.fee,
      });
      if (p.method === "Manual test credits") s.testFunding.ledger.unshift({id:id(), user:p.user, delta:r.fee, reason:"Test VIP refund · " + r.title, time:Date.now()});
      else grant(p.user, r.fee * 100, "VIP reward · " + r.title);
      notify(p.user, "VIP reward credited · ₹" + r.fee);
    } else if (a === "disqualify") {
      check((manager || staff) && p && !p.dq);
      p.dq = str("reason", 200);
      notify(p.user, "Disqualified · " + p.dq);
    } else {
      check(r.status === "Completed" && r.finished, "Finish the match first");
      if (["winner", "settle"].includes(a))
        check(
          !s.tickets.some((t) => t.room === r.id && t.status === "Active"),
          "Resolve outstanding fair play reports first",
        );
      if (a === "proof") {
        check(
          p && !p.proof && r.fee && !p.dq && now <= r.finished + 1800000,
          "Paid proof window closed",
        );
        p.proof = {
          rank: num("rank", 1, r.cap / r.size),
          kills: num("kills", 0, 10000),
          file: upload(),
          time: now,
        };
        notify(r.host, "Result uploaded · " + p.gameId);
      } else if (a === "cashback") {
        check(
          owner &&
            r.fee &&
            p?.first &&
            !p.dq &&
            !p.pass &&
            !user(p.user).back &&
            p.proof &&
            p.proof.rank > r.cap / r.size / 2,
          "First paid early elimination only",
        );
        user(p.user).back = true;
        p.back = true;
        F.reward(
          s,
          p.user,
          5 * r.fee,
          "Better luck next time",
          "early-out",
          id,
        );
        notify(p.user, "फिर से कोशिश कीजिए! शुभकामनाएँ · " + 5 * r.fee + " coins");
      } else if (a === "winner") {
        check(
          (staff || manager) &&
            !r.fee &&
            p &&
            !p.dq &&
            !r.winner &&
            (freeLaunch||full(r)) &&
            r.report?.user === p.user &&
            (freeLaunch||r.report.file) &&
            r.review === "Pending",
          "Select the reported winning slot before approval",
        );
        if(freeLaunch){
          check(owner || (staff && u.id!==r.host),"An independent reviewer must confirm creator results");
          const host=user(r.host);
          if(host.role==="creator"&&!host.disabled&&!host.demonetized){
            F.reward(s,r.host,50,"Verified free tournament · "+r.title,"host:"+r.id,id);
            notify(r.host,"50 creator coins added · "+r.title,{room:r.id});
          }
        }else F.reward(s, p.user, 50, "Free tournament win", "game:" + r.id, id);
        r.review = "Verified";
        r.winner = p.user;
        if(freeLaunch)for(const x of r.players)x.played=!x.dq&&(x===p||r.report.attended?.includes(x.user));
        p.place = 1;
        r.verified = true;
        p.prize = {coins:freeLaunch?0:50, time:now};
        r.prizeReviewer = u.id;
        notify(p.user, "Congratulations! You won " + r.title + (freeLaunch?" · Result verified.":" · 50 coins added to Rewards."), {room:r.id, prize:true});
      } else if (a === "report") {
        check(
          manager &&
            (r.fee || ((freeLaunch||full(r)) && p && !p.dq)) &&
            now <= r.finished + day,
          "Host deadline expired",
        );
        r.report = {
          user: r.fee ? null : p.user,
          note: r.fee
            ? str("message", 1000)
            : "Winner · Slot " + p.slot + " · " + p.gameId,
          file: freeLaunch?null:upload(),
          attended:freeLaunch?r.players.filter(x=>!x.dq&&(x===p||Array.isArray(b.attended)&&b.attended.includes(x.user))).map(x=>x.user):undefined,
          time: now,
        };
        r.review = "Pending";
        alert("Review results · " + r.title);
      } else if (a === "requestInfo") {
        check((staff || manager) && r.report);
        r.review = "Needs details";
        notify(r.host, "Results need details · " + r.title);
      } else if (a === "settle") {
        check(
          (staff || manager) && r.fee, "Only the host or an authorized reviewer can award prizes");
        check(now >= r.finished + 1800000 || r.players.every(x=>x.dq || x.proof),
          "Wait until the 30-minute evidence window closes",
        );
        check(
          r.report || now > r.finished + day,
          "Waiting for the host report",
        );
        const valid = r.players.filter((x) => x.proof && !x.dq);
        check(
          valid.every((x) => x.checked),
          "Check each eligible payment first",
        );
        const winners = valid.filter((x) => x.proof.rank === 1),
          score = valid.reduce((a, x) => a + x.proof.kills, 0);
        check(
          winners.length <=
            (r.size > 1
              ? 1
              : ctx.games[r.game].find((x) => x[0] === r.mode)[2]),
          "Review conflicting winner claims",
        );
        check(winners.length === 1, "One eligible screenshot showing in-game position #1 is required");
        check(r.review !== "Needs details" || now > r.finished + day, "Wait for the corrected host report");
        r.winner = winners[0].user;
        r.prizeReviewer = u.id;
        const pool = r.players.length * r.size * r.fee * 100,
          performance = Math.round(pool * 0.6365),
          bonus = Math.round(pool * 0.7) - performance;
        const budget = Math.round(pool*0.7);
        if(r.podium)for(let i=0;i<3;i++){
          if(!r.podium[i] || i>=r.players.filter(x=>!x.dq).length)continue;
          check(valid.filter(x=>x.proof.rank===i+1).length===1,"Verify one eligible result for position #"+(i+1));
        }
        let allocated=0;
        for (const x of valid) {
          x.place = x.proof.rank;
          const amount = r.podium ? Math.floor(budget*(r.podium[x.place-1]||0)/100) :
            (score ? Math.floor((performance * x.proof.kills) / score) : 0) +
            (x.place === 1
              ? Math.floor((bonus + (score ? 0 : performance)) / winners.length)
              : 0);
          const manual = x.method === "Manual test credits";
          allocated+=amount;
          check(allocated<=budget,"Award exceeds the test prize pool");
          x.prize = {paise:amount, manual, time:now, reference:id()};
          if (amount && manual) {
            const ledger = s.testFunding.ledger;
            check(!ledger.some(row=>row.prizeRoom===r.id && row.user===x.user),"Prize already credited");
            ledger.unshift({id:x.prize.reference,user:x.user,prizeRoom:r.id,delta:amount/100,
              reason:"Tournament prize · " + r.title + " · Slot #" + x.slot,time:now});
          } else if (amount) grant(x.user, amount, "Prize · " + r.title);
          const prefix = x.place===1 ? "Congratulations! You won " : "Results confirmed · ";
          notify(x.user, prefix + r.title + (amount ? " · ₹" + (amount/100).toFixed(2) +
            (manual ? " added to test credits." : " added to demo wallet.") : " · No prize earned."),
            {room:r.id,prize:amount>0});
        }
        r.prizeSummary={grossPaise:pool,budgetPaise:budget,allocatedPaise:allocated,simulation:true};
        if (r.report && r.host !== "host" && r.review !== "Needs details") {
          grant(r.host, pool / 10, "Verified host · " + r.title);
          entry("Hosting", pool / 100, r.host, 0.1, {
            room: r.id,
            user: r.host,
          });
        } else if (r.review === "Needs details")
          check(now > r.finished + day, "Wait for host corrections");
        r.verified = true;
        r.review = "Reviewed";
        notify(r.host, "Review complete · " + r.title);
      }
    }
  } else if (a === "pin" || a === "chatMode" || a === "visit") {
    const v = find(s.streams);
    if (a === "visit") {
      v.seen ??= [];
      if (u.id !== v.host && !v.seen.includes(u.id)) {
        v.seen.push(u.id);
        const c = user(v.host);
        c.views = (c.views || 0) + 1;
      }
    } else {
      check(owner || v.host === u.id);
      if (a === "pin") {
        check(s.chat.some((x) => x.stream === v.id && x.id === b.comment));
        v.pin = v.pin === b.comment ? "" : b.comment;
      } else v.limited = !v.limited;
    }
  } else if (a === "moderate") {
    const v = find(s.streams),
      target = find(s.users, "target"),
      boss = u.id === v.host || owner;
    const rules = ((s.rules ??= {})[v.host] ??= { mods: [], bans: {} });
    const mods = new Set(rules.mods);
    check(boss || mods.has(u.id), "Channel moderators only");
    check(
      target.id !== v.host &&
        target !== u &&
        !["owner", "staff"].includes(target.role) &&
        (boss || !mods.has(target.id)),
      "Protected account",
    );
    if (["grant", "revoke"].includes(b.op)) {
      check(boss, "Only the channel host can change moderators");
      if (b.op === "grant") {
        mods.add(target.id);
        delete rules.bans[target.id];
      } else mods.delete(target.id);
      rules.mods = [...mods];
    } else {
      check(!mods.has(target.id), "Remove the moderator role first");
      check(["hide", "restore", "1", "5", "60", "1440"].includes(b.op));
      if (b.op === "restore") delete rules.bans[target.id];
      else
        rules.bans[target.id] =
          b.op === "hide" ? -1 : now + Number(b.op) * 60000;
    }
  } else if (a === "post") {
    const video = vid(str("url", 300));
    check(
      !(s.posts || []).some((x) => x.creator === u.id && x.video === video),
      "Already shared",
    );
    (s.posts ??= []).unshift({
      creator: u.id,
      title: str("title", 80),
      video,
      kind: b.kind === "Shorts" ? "Shorts" : "Video",
    });
  } else if (a === "campaign") {
    const video = vid(str("url", 300));
    check(
      !(s.ads || []).some(
        (x) =>
          x.creator === u.id &&
          x.video === video &&
          (x.status === "Pending" ||
            (x.status === "Active" && x.until > now && x.seen.length < 5000)),
      ),
      "This video already has a campaign",
    );
    (s.ads ??= []).unshift({
      id: id(),
      creator: u.id,
      title: str("title", 80),
      video,
      status: "Pending",
      until: 0,
      seen: [],
      shown: [],
    });
    notify(
      s.users.find((x) => x.role === "owner").id,
      "Promotion awaiting review",
    );
  } else if (a === "campaignDecision") {
    const ad = find(s.ads || []);
    check(
      owner &&
        ad.status === "Pending" &&
        ["Active", "Rejected"].includes(b.status),
    );
    ad.status = b.status;
    if (b.status === "Active") {
      ad.start = now;
      ad.until = now + 4 * day;
    }
    notify(ad.creator, "Promotion · " + ad.title + " · " + b.status);
  } else if (["exposure", "impression"].includes(a)) {
    const ad = find(s.ads || []);
    check(
      ad.status === "Active" &&
        ad.until > now &&
        ad.seen.length < 5000 &&
        u.id !== ad.creator,
      "Campaign unavailable",
    );
    if (!ad.shown.includes(u.id)) ad.shown.push(u.id);
    if (a === "impression" && !ad.seen.includes(u.id)) ad.seen.push(u.id);
  } else if (a === "bonus") {
    const c = find(s.users);
    check(
      owner &&
        c.role === "creator" &&
        stats(s, c).recent >= 10000 &&
        c.bonus !== month(),
    );
    c.bonus = month();
    grant(c.id, num("amount", 1000, 5000) * 100, "Creator milestone");
  } else return false;
  return true;
}
module.exports = { handle, stats, prune };
