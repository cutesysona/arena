const assert = require("node:assert/strict");
Object.assign(process.env, {
  PAYTM_MODE: "production",
  ARENA_LIVE: "1",
  PAYTM_MID: "TESTONLY",
  PAYTM_MERCHANT_KEY: "abcdefghijklmnop",
  ARENA_TEST_FIXTURES: "0",
  PAYTM_WEBSITE: "DEFAULT",
});
const pay = require("./lib/paytm");
async function run() {
  assert(pay.enabled());
  const o = pay.order(
    {},
    { id: "account" },
    { action: "topup", amount: 200 },
    "app",
    () => "1234",
  );
  const checkout = await pay.start(
    o,
    "https://example.test",
    async (url, b) => {
      assert.equal(new URL(url).origin, "https://secure.paytmpayments.com");
      assert.equal(b.websiteName, "DEFAULT");
      assert.equal(b.callbackUrl, "https://example.test/paytm-return");
      assert.equal(b.txnAmount.value, "200.00");
      return { resultInfo: { resultStatus: "S" }, txnToken: "token" };
    },
  );
  assert(checkout.url.includes("showPaymentPage"));
  const response = {
    mid: "TESTONLY",
    orderId: o.id,
    txnId: "TESTTX",
    txnAmount: "200.00",
    currency: "INR",
    resultInfo: { resultStatus: "TXN_SUCCESS" },
  };
  assert.equal(
    await pay.verify(o, async (url) => {
      assert.equal(url, "https://secure.paytmpayments.com/v3/order/status");
      return response;
    }),
    "TESTTX",
  );
  for (const bad of [
    { mid: "other" },
    { currency: "USD" },
    { orderId: "bad" },
    { resultInfo: { resultStatus: "PENDING" } },
  ])
    await assert.rejects(pay.verify(o, async () => ({ ...response, ...bad })));
  console.log("PASS mocked production checkout routing and status validation");
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
