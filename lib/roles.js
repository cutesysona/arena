const common = new Set([
  "sendCode",
  "verifyCode",
  "checkOrder",
  "roomChat",
  "reply",
  "proof",
  "pin",
  "chatMode",
  "stream",
  "end",
  "visit",
  "impression",
  "state",
  "login",
  "register",
  "logout",
  "support",
  "profile",
  "password",
  "history",
  "clearHistory",
  "discover",
  "follow",
  "join",
  "complain",
  "chat",
  "tip",
  "claim",
  "checkin",
  "streakMail",
  "verifyStreak",
  "redeem",
  "withdraw",
  "lessonStart",
  "mediaTick",
  "lessonTick",
  "membership",
]);
const creator = new Set([
  "campaign",
  "report",
  "disqualify",
  "create",
  "manage",
  "winner",
  "place",
  "pass",
  "stream",
  "end",
  "plan",
  "promo",
  "payout",
]);
const owner = new Set([
  "pass",
  "bonus",
  "report",
  "disqualify",
  "ban",
  "cashback",
  "staffAccount",
  "assign",
  "work",
  "suspend",
  "receipt",
  "settle",
  "requestInfo",
  "create",
  "manage",
  "winner",
  "place",
  "stream",
  "end",
  "settings",
  "publish",
  "unpublish",
  "review",
  "remove",
  "resolve",
  "notice",
  "revenue",
  "decision",
  "demoCredit",
]);
function allows(scope, action, user) {
  if (scope === "staff")
    return (
      user?.role === "staff" &&
      [
        "disqualify",
        "state",
        "logout",
        "password",
        "support",
        "resolve",
        "roomChat",
        "reply",
        "receipt",
        "settle",
        "winner",
        "requestInfo",
        "work",
      ].includes(action)
    );
  if (scope === "app") return common.has(action) || action === "apply";
  if (scope === "creator")
    return (
      user?.role === "creator" && (common.has(action) || creator.has(action))
    );
  if (scope === "admin")
    return user?.role === "owner" && (common.has(action) || owner.has(action));
  return false;
}
module.exports = { allows };
