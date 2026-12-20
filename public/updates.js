function avatarPicker() {
  return (
    '<fieldset class="faces"><legend>Profile picture</legend>' +
    [68, 47, 11, 32, 53]
      .map(
        (n) =>
          '<label><input type="radio" name="pic" value="' +
          n +
          '" aria-label="Avatar ' +
          n +
          '" ' +
          (n === me.pic ? "checked" : "") +
          ">" +
          avatar({ pic: n }) +
          "</label>",
      )
      .join("") +
    '</fieldset><label>Upload your photo · JPG, PNG or WebP<input id="photo" type="file" accept="image/jpeg,image/png,image/webp"></label><img id="newFace" class="avatar" hidden alt="Photo preview">'
  );
}
function inviteBox() {
  const url = location.origin + "/app?ref=" + me.invite;
  return panel(
    "Invite friends",
    '<p>Your friend can open the link to fill in the optional referral code automatically.</p><div class="invite">' +
      E(me.invite) +
      '</div><div class="controls">' +
      btn("Copy code", "copyRef") +
      btn("Copy link", "copy", "", "btn primary") +
      '<a class="btn soft" target="_blank" rel="noopener" href="https://wa.me/?text=' +
      encodeURIComponent("Join me on ArenaPass " + url) +
      '">WhatsApp ↗</a></div>',
  );
}
function streakDays() {
  const n = data.streak?.count || 0;
  return panel(
    n + " day" + (n === 1 ? "" : "s") + " in a row",
    '<p>Check in every day before midnight IST to keep your streak.</p><div class="dayRow">' +
      [1, 2, 3, 4, 5, 6, 7, 20, 30, 365]
        .map(
          (day) =>
            '<span class="' +
            (n >= day ? "lit" : "") +
            '">Day ' +
            day +
            "</span>",
        )
        .join("") +
      "</div>",
  );
}
function streamButton() {
  const v = data.streams.find((x) => x.host === me?.id);
  return v
    ? btn("Stop live", "end", v.id, "btn primary")
    : btn("Go live", "shareLive", "", "btn primary", "radio");
}
function chatLine(v, c, can) {
  const user = person(c.user),
    host = v.host === c.user,
    mod = v.mods.includes(c.user);
  const manage =
    (can || v.mods.includes(me?.id)) &&
    !host &&
    c.user !== me.id &&
    user.role !== "owner" &&
    (can || !mod);
  return (
    '<p class="' +
    (host
      ? "channelHost"
      : mod
        ? "channelMod"
        : c.member
          ? "green"
          : "normal") +
    '"><b>' +
    E(user.name) +
    (host ? " · Host" : mod ? " · Moderator" : c.member ? " · Member" : "") +
    "</b> " +
    (c.tip ? tag(money(c.tip)) : "") +
    E(c.message) +
    " " +
    (can ? btn(c.id === v.pin ? "Unpin" : "Pin", "pin", c.id, "plain") : "") +
    (manage ? btn("•••", "manageChat", c.user, "plain dots46") : "") +
    "</p>"
  );
}
function chatTools(id) {
  const v = stream(watch),
    can = v.host === me.id || me.role === "owner";
  const action = (name, op) => btn(name, "channelAction", id + ":" + op);
  const mod = v.mods.includes(id);
  let content = id
    ? '<div class="between"><strong>' +
      E(person(id).name) +
      "</strong>" +
      btn("Close", "dismissTools", "", "plain") +
      '</div><div class="controls">' +
      (can
        ? action(
            mod ? "Remove moderator" : "Make moderator",
            mod ? "revoke" : "grant",
          )
        : "") +
      (mod
        ? ""
        : action("1 min", "1") +
          action("5 min", "5") +
          action("1 hour", "60") +
          action("24 hours", "1440") +
          action("Hide", "hide") +
          action("Restore", "restore")) +
      "</div>"
    : '<div class="between"><b>Channel permissions</b>' +
      btn("Close", "dismissTools", "", "plain") +
      "</div>" +
      [...new Set([...v.mods, ...Object.keys(v.restricted || {})])]
        .map((x) =>
          line(
            E(person(x).name),
            v.mods.includes(x)
              ? "Moderator"
              : v.restricted[x] === -1
                ? "Hidden"
                : "Timeout until " + date(v.restricted[x]),
            can || !v.mods.includes(x) ? btn("Edit", "manageChat", x) : "",
          ),
        )
        .join("") +
      "<small>Use ••• beside a chat message to manage its sender.</small>";
  $("#toolsChat")?.remove();
  $(".comments").insertAdjacentHTML(
    "beforebegin",
    '<div id="toolsChat" class="hint">' + content + "</div>",
  );
}
function seenVideo(id) {
  return data.finance.history.some((x) => x.video === id);
}
function communityFeed(only = false) {
  const items = data.posts
    .filter((p) => !only || me?.follows?.includes(p.creator))
    .sort(
      (a, b) =>
        Number(!!me?.follows?.includes(b.creator)) -
        Number(!!me?.follows?.includes(a.creator)),
    );
  return (
    '<div class="between topline"><h2>' +
    (only ? "From your channels" : "Community videos") +
    "</h2>" +
    btn("Share video", "newPost", "", "btn soft", "video") +
    "</div>" +
    (items.length
      ? grid(
          items
            .slice(0, only ? 100 : 9)
            .map(
              (p) =>
                "<div>" +
                ytCard({
                  id: p.video,
                  title: p.title,
                  channel: person(p.creator).name,
                  kind: p.kind,
                }) +
                btn(E(person(p.creator).name), "creator", p.creator, "plain") +
                "</div>",
            )
            .join(""),
        )
      : empty("Share a YouTube video with the community."))
  );
}
function officialVideos() {
  const admin = view === "owner";
  return (
    (admin
      ? panel(
          "Add an official link",
          form(
            "publish",
            field("Title", "title") +
              field("YouTube link", "url", "", "url") +
              sel("Format", "kind", ["Video", "Shorts", "Live"]),
            "Publish to Arena videos",
          ),
        )
      : "") +
    grid(
      data.config.videos
        .map(
          (p) =>
            "<div>" +
            ytCard({
              id: p.video,
              title: p.title,
              channel: "ArenaPass · " + (p.kind || "Video"),
              kind: p.kind,
            }) +
            (admin ? btn("Remove", "unpublish", p.id) : "") +
            "</div>",
        )
        .join(""),
    ) +
    "<br>"
  );
}
function promotion() {
  const admin = view === "owner";
  return (
    head("Promotions", "One video per request · Payments paused") +
    (!admin
      ? panel(
          "₹500  /  4 days",
          hint(
            "Target 5,000 unique ArenaPass opens. Delivery depends on traffic. YouTube views are not guaranteed.",
          ) +
            (me
              ? form(
                  "campaign",
                  field("Campaign headline", "title") +
                    field("YouTube URL", "url", "", "url"),
                  "Request review · No charge",
                )
              : btn("Sign in", "login")),
        )
      : "") +
    section(admin ? "Review campaigns" : "My campaigns", "megaphone") +
    grid(
      data.ads
        .filter((x) => admin || x.creator === me?.id)
        .map((x) =>
          panel(
            E(x.title),
            line(
              E(person(x.creator).name),
              x.until
                ? "Deadline · " + date(x.until)
                : x.status === "Pending"
                  ? "Awaiting review"
                  : "Reviewed",
              tag(x.status),
            ) +
              line("Unique reach", x.reach + " signed-in viewers") +
              meter("Unique opens", x.count, 5000) +
              (x.status === "Active" && x.count < 4500
                ? hint(
                    "Working towards 90% · " +
                      (4500 - x.count) +
                      " opens to go",
                  )
                : "") +
              '<a class="plain" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=' +
              x.video +
              '">Review video ↗</a>' +
              (admin && x.status === "Pending"
                ? '<div class="controls">' +
                  btn("Approve placement", "approveAd", x.id, "btn primary") +
                  btn("Reject", "rejectAd", x.id) +
                  "</div>"
                : ""),
          ),
        )
        .join("") || empty("No campaigns yet."),
      "two",
    )
  );
}
function nextCampaign() {
  const priority = (x) =>
    Math.min(1, (Date.now() - x.start) / 345600000) - x.count / 5000;
  return data.ads
    .filter(
      (x) =>
        x.status === "Active" &&
        x.until > Date.now() &&
        x.creator !== me?.id &&
        !x.opened,
    )
    .sort((a, b) => priority(b) - priority(a))[0];
}
function homeCampaign() {
  if (tab !== "Home" || modal.open || q || view !== "public") return;
  const ad = nextCampaign();
  if (!ad || sessionStorage.getItem("sponsor-" + ad.id)) return;
  sessionStorage.setItem("sponsor-" + ad.id, "seen");
  pop(
    "Sponsored · " + ad.title,
    adStrip() + btn("Continue to home", "close", "", "plain"),
  );
  if (me) api("exposure", { id: ad.id }).catch(error);
}
function voiceSearch() {
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Speech)
    return toast("Voice input unavailable in this browser. Type your search.");
  const mic = new Speech();
  mic.lang = navigator.language || "en-IN";
  mic.onstart = () => toast("Listening…");
  mic.onerror = () =>
    toast("Check microphone permissions or type your search.");
  mic.onresult = (e) => {
    const f = $("#yt-search");
    if (f) {
      f.elements.q.value = e.results[0][0].transcript;
      f.requestSubmit();
    }
  };
  mic.start();
}
function shortView(id) {
  const ids = [
    ...new Set([
      ...(ytMode === "Shorts" && tab === "YouTube"
        ? ytItems.map((x) => x.id)
        : []),
      ...data.posts
        .concat(data.config.videos)
        .filter((x) => x.kind === "Shorts")
        .map((x) => x.video),
    ]),
  ];
  if (!ids.includes(id)) ids.push(id);
  let pos = ids.indexOf(id),
    y = 0,
    last = 0;
  pop(
    "Shorts",
    '<div class="reel"><div id="shortVideo"></div><div class="controls">' +
      btn("↑ Previous", "shortUp") +
      '<span id="shortIndex"></span>' +
      btn("Next ↓", "shortDown") +
      "</div><small>Swipe here or use ↑ ↓ to change clips</small></div>",
    true,
  );
  modal.classList.add("shorts");
  function show() {
    $("#shortVideo").innerHTML = player(ids[pos]);
    $("#shortIndex").textContent = pos + 1 + " / " + ids.length;
  }
  async function move(step) {
    if (Date.now() - last < 350) return;
    last = Date.now();
    if (
      pos + step >= ids.length &&
      ytNext &&
      tab === "YouTube" &&
      ytMode === "Shorts"
    ) {
      await loadYT(true);
      for (const x of ytItems) if (!ids.includes(x.id)) ids.push(x.id);
    }
    if (!$("#shortVideo")) return;
    if (!ids[pos + step])
      return toast(step > 0 ? "End of Shorts" : "First Short");
    pos += step;
    show();
    if (me) api("history", { video: ids[pos] }).catch(error);
  }
  show();
  const el = $(".reel");
  el.querySelector("[data-a=shortUp]").onclick = () => move(-1);
  el.querySelector("[data-a=shortDown]").onclick = () => move(1);
  el.onwheel = (e) => {
    if (Math.abs(e.deltaY) > 8) move(Math.sign(e.deltaY));
  };
  el.ontouchstart = (e) => (y = e.touches[0].clientY);
  el.ontouchend = (e) => {
    let d = y - e.changedTouches[0].clientY;
    if (Math.abs(d) > 35) move(Math.sign(d));
  };
}
document.addEventListener("keydown", (e) => {
  if ($("#shortVideo") && ["ArrowUp", "ArrowDown"].includes(e.key))
    $("[data-a=short" + e.key.slice(5) + "]").click();
});
async function updates(a, k, target) {
  switch (a) {
    case "shortUp":
    case "shortDown":
      break;
    case "copyRef":
      await navigator.clipboard.writeText(me.invite);
      toast("Referral code copied");
      break;
    case "streakInfo":
      pop(
        "Daily streak",
        streakDays() + go("Open rewards", "Rewards", "btn primary"),
      );
      break;
    case "manageChat":
      chatTools(k);
      break;
    case "modList":
      chatTools();
      break;
    case "dismissTools":
      $("#toolsChat")?.remove();
      break;
    case "channelAction": {
      const [target, op] = k.split(":");
      await api("moderate", { id: watch, target, op });
      $("#toolsChat")?.remove();
      refreshChat();
      toast("Channel permissions updated");
      break;
    }
    case "newPost":
      if (!me) auth();
      else
        pop(
          "Share with the community",
          form(
            "post",
            field("Title", "title") +
              field("YouTube URL", "url", "", "url") +
              sel("Format", "kind", ["Video", "Shorts"]),
            "Share video",
          ),
        );
      break;
    case "approveAd":
    case "rejectAd":
      await api("campaignDecision", {
        id: k,
        status: a === "approveAd" ? "Active" : "Rejected",
      });
      done();
      break;
    case "uploadResult":
      roomDialog(room(k));
      $("#modal form[data-act=proof]")?.scrollIntoView({ block: "center" });
      break;
    case "speak":
      voiceSearch();
      break;
    default:
      return false;
  }
  return true;
}
function syncViewport() {
  document.documentElement.style.setProperty(
    "--visibleHeight",
    (window.visualViewport?.height || window.innerHeight) + "px",
  );
}
window.visualViewport?.addEventListener("resize", syncViewport);
syncViewport();
