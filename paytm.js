const env = process.env;
const production = env.PAYTM_MODE === "production";
const endpoint = production
  ? "https://secure.paytmpayments.com"
  : "https://securestage.paytmpayments.com";
const gateway = endpoint + "/theia/api/v1/";
// Paytm documents a separate staging host for the v3 status API.
const statusEndpoint = production ? endpoint : "https://securegw-stage.paytmpayments.in";
const hostedTest = env.ARENA_LIVE === "1" && env.ARENA_SANDBOX === "1";
const publicTest = hostedTest && env.ARENA_PUBLIC_TEST === "1";
function issue() {
  if (publicTest) return "Public beta · checkout paused (test data only)";
  if (!["staging", "production"].includes(env.PAYTM_MODE))
    return "Checkout off · set PAYTM_MODE";
  if (hostedTest && production) return "Production is blocked on a test server";
  if (production && (env.ARENA_LIVE !== "1" || env.ARENA_TEST_FIXTURES === "1"))
    return "Production requires a live server without fixtures";
  if (production && env.PAYTM_WEBSITE?.trim().toUpperCase() === "WEBSTAGING")
    return "Replace WEBSTAGING with your production website name";
  if (!production && env.ARENA_LIVE === "1" && !hostedTest)
    return "Use a separate sandbox service for test keys";
  if (!env.PAYTM_MID?.trim() || env.PAYTM_MID.trim() !== env.PAYTM_MID)
    return "Check PAYTM_MID";
  if (Buffer.byteLength(env.PAYTM_MERCHANT_KEY || "") !== 16)
    return "Check PAYTM_MERCHANT_KEY length";
  return "";
}
const enabled = () =>
  !issue() &&
  !!(
    env.PAYTM_MID &&
    env.PAYTM_MERCHANT_KEY &&
    (production
      ? env.ARENA_LIVE === "1" && env.ARENA_TEST_FIXTURES !== "1"
      : env.PAYTM_MODE === "staging" && (hostedTest || env.ARENA_LIVE !== "1"))
  );
function payable(s, b) {
  switch (b.action) {
    case "topup":
      return Number.isInteger(b.amount) && b.amount >= 1 && b.amount <= 10000
        ? b.amount
        : 0;
    case "membership":
      return [59, 100, 500, 5000].includes(+b.amount) ? +b.amount : 0;
    case "tip":
      return [10, 20, 50, 100, 200, 1000].includes(+b.amount) ? +b.amount : 0;
    case "campaign":
      return 500;
    case "join": {
      const r = s.rooms.find((r) => r.id === b.id);
      return r ? r.fee * r.size : 0;
    }
    default:
      return 0;
  }
}
function order(s, u, b, scope, id) {
  const amount = payable(s, b);
  if (!amount || !Number.isSafeInteger(amount) || amount < 1)
    throw Error("Invalid order");
  return {
    id: "AP" + id().slice(0, 26),
    amount,
    user: u.id,
    mode: env.PAYTM_MODE,
    request: { ...b, method: production ? "Paytm" : "Paytm staging" },
    scope,
    time: Date.now(),
    status: "Pending",
  };
}
async function request(
  url,
  body,
  transport = fetch,
  checksum = require("paytmchecksum"),
) {
  const key = process.env.PAYTM_MERCHANT_KEY;
  if (!key || !body.mid)
    throw Error("Set Paytm test credentials on the server");
  const signature = await checksum.generateSignature(JSON.stringify(body), key);
  const step = url.includes("initiateTransaction") ? "initiate" : "status";
  const failure = (reason, resultCode = "") => {
    // A code from an unsigned response is a diagnostic only, never proof of payment.
    const code = /^\d{1,10}$/.test(String(resultCode)) ? " · reported code " + resultCode : "";
    const message = "Paytm " + step + " · " + reason + code;
    console.warn("[Paytm] " + env.PAYTM_MODE + " · " + message);
    return Error(message + ". No balance credited.");
  };
  let response;
  try {
    response = await transport(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ body, head: { signature } }),
    signal: AbortSignal.timeout(12000),
    redirect: "error",
    });
  } catch { throw failure("connection failed or timed out"); }
  if (!response.ok) throw failure("HTTP " + Number(response.status));
  let d;
  try { d = await response.json(); } catch { throw failure("invalid JSON response"); }
  if (!d?.body || typeof d.body !== "object" || Array.isArray(d.body))
    throw failure("missing response body");
  const code = d.body.resultInfo?.resultCode;
  if (typeof d.head?.signature !== "string" || !d.head.signature)
    throw failure("response signature missing", code);
  let valid = false;
  try { valid = (await checksum.verifySignature(JSON.stringify(d.body), key, d.head.signature)) === true; } catch {}
  if (!valid) throw failure("response signature invalid", code);
  return d.body;
}
async function start(o, root, send = request) {
  const mid = process.env.PAYTM_MID,
    orderId = o.id;
  const query = "?" + new URLSearchParams({ mid, orderId });
  const b = await send(gateway + "initiateTransaction" + query, {
    requestType: "Payment",
    mid,
    websiteName: production ? env.PAYTM_WEBSITE || "DEFAULT" : "WEBSTAGING",
    orderId,
    callbackUrl: root + "/paytm-return",
    txnAmount: { value: o.amount.toFixed(2), currency: "INR" },
    userInfo: { custId: o.user },
  });
  if (!b.txnToken || b.resultInfo?.resultStatus !== "S")
    throw Error(
      "Paytm declined checkout initialization · " +
        (/^[A-Za-z0-9]{1,10}$/.test(b.resultInfo?.resultCode || "")
          ? b.resultInfo.resultCode
          : "check merchant settings"),
    );
  return {
    url: gateway + "showPaymentPage" + query,
    fields: { mid, orderId, txnToken: b.txnToken },
  };
}
async function verify(o, send = request) {
  const mid = process.env.PAYTM_MID;
  const d = await send(statusEndpoint + "/v3/order/status", { mid, orderId: o.id });
  if (d.resultInfo?.resultStatus !== "TXN_SUCCESS")
    throw Error("Payment has not been confirmed. Check the order again later.");
  if (
    !mid ||
    d.mid !== mid ||
    d.orderId !== o.id ||
    !d.txnId ||
    !/^\d+(\.\d{1,2})?$/.test(String(d.txnAmount)) ||
    Number(d.txnAmount) !== o.amount ||
    (d.currency && d.currency !== "INR")
  )
    throw Error("Paytm transaction details do not match");
  return String(d.txnId);
}
module.exports = {
  issue,
  hostedTest,
  publicTest,
  production,
  enabled,
  payable,
  order,
  start,
  verify,
  request,
};
