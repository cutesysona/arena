const assert = require("node:assert/strict");
Object.assign(process.env, {PAYTM_MODE:"staging",PAYTM_MID:"TESTONLY",PAYTM_MERCHANT_KEY:"abcdefghijklmnop",ARENA_LIVE:"1",ARENA_SANDBOX:"1",ARENA_PUBLIC_TEST:"0"});
const pay = require("./lib/paytm"), checksum = require("paytmchecksum");
const key = process.env.PAYTM_MERCHANT_KEY;
const response = data => async (url, settings) => {
  const q = JSON.parse(settings.body);
  assert.equal(checksum.verifySignature(JSON.stringify(q.body),key,q.head.signature),true);
  return {ok:true,json:async()=>data};
};
async function test() {
 const order=pay.order({}, {id:"abc"}, {action:"topup",amount:230}, "app", ()=>"orderid");
 const good = {txnToken:"fake",resultInfo:{resultStatus:"S",resultCode:"0000"}};
 const signed = {body:good,head:{signature:await checksum.generateSignature(JSON.stringify(good),key)}};
 const send = data => (url,body) => pay.request(url,body,response(data));
 assert.equal((await pay.start(order,"https://test.example",send(signed))).fields.txnToken,"fake");
 await assert.rejects(pay.start(order,"https://test.example",send({body:{resultInfo:{resultStatus:"F",resultCode:"2005"}}})),/initiate.*signature missing.*2005/);
 await assert.rejects(pay.start(order,"https://test.example",send({body:good})),/signature missing/);
 await assert.rejects(pay.start(order,"https://test.example",send({body:{...good,txnToken:"forged"},head:signed.head})),/signature invalid/);
 const settled={mid:"TESTONLY",orderId:order.id,txnId:"tx",txnAmount:"230.00",currency:"INR",resultInfo:{resultStatus:"TXN_SUCCESS"}};
 const verified={body:settled,head:{signature:await checksum.generateSignature(JSON.stringify(settled),key)}};
 assert.equal(await pay.verify(order,(url,body)=>{
  assert.equal(url,"https://securegw-stage.paytmpayments.in/v3/order/status");
  return pay.request(url,body,response(verified));
 }),"tx");
 await assert.rejects(pay.verify(order,send({body:settled})),/status.*signature missing/);
 await assert.rejects(pay.verify(order,send({...verified,body:{...settled,txnAmount:"999.00"}})),/signature invalid/);
 console.log("PASS safe Paytm diagnostics, missing/tampered signatures rejected, signed test initiation and staging status URL");
}
test().catch(e=>{console.error(e);process.exitCode=1});
