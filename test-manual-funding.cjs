const assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const {spawn} = require("node:child_process"), {once} = require("node:events");
const dir = fs.mkdtempSync(path.join(os.tmpdir(),"ap55-funding-"));
const pg = process.env.AP55_TEST_PG_URL;
const origin = "https://sandbox.example.test";
const ownerPassword = "TestOwnerPassword55Only!";
let child;
async function stop() {
  if(child && child.exitCode===null && !child.signalCode) { const done=once(child,"exit"); child.kill(); await done; }
}
async function boot(guard="0",production=false) {
  const env={...process.env,PORT:"0",ARENA_URL:origin,ARENA_LIVE:"1",ARENA_SANDBOX:production?"0":"1",ARENA_PUBLIC_TEST:production?"0":"1",ARENA_TEST_FIXTURES:"0",ARENA_STORAGE:pg?"postgres":"sqlite",DATABASE_URL:pg||"",ARENA_DATA_DIR:dir,ARENA_REQUIRE_EXISTING_DB:guard,OWNER_PASSWORD:ownerPassword,PILOT_PASSWORD:production?"":"OldPilotPassword55!",PAYTM_MODE:"production",PAYTM_MID:"unused",PAYTM_MERCHANT_KEY:"unused",RESEND_API_KEY:"",GOOGLE_CLIENT_ID:"",GOOGLE_CLIENT_SECRET:"",YOUTUBE_API_KEY:"",OWNER_RESET_PASSWORD:"",OWNER_RESET_ID:""};
  // Even with old production gateway variables, the sandbox never contacts a payment provider.
  const pre='global.fetch=async()=>{throw Error("Unexpected external fetch")};const http=require("node:http"),listen=http.Server.prototype.listen;http.Server.prototype.listen=function(){this.prependListener("listening",()=>console.log("LOCALPORT "+this.address().port));return listen.call(this,0,"127.0.0.1")};require("./server")';
  child=spawn(process.execPath,["-e",pre],{env,stdio:["ignore","pipe","pipe"]});
  const p=child;
  let out="";
  const base=await new Promise((resolve,reject)=>{
    const collect=b=>{out+=b; if(out.includes("User dashboard:")&&out.match(/LOCALPORT (\d+)/))resolve("http://127.0.0.1:"+out.match(/LOCALPORT (\d+)/)[1]);};
    p.stdout.on("data",collect);p.stderr.on("data",collect);p.once("exit",c=>reject(Error("Server exited "+c+": "+out)));
  });
  return {base, client(){let cookie="";return async(scope,action,fields={},status=200)=>{
    const r=await fetch(base+"/api/"+scope,{method:"POST",headers:{"Content-Type":"application/json",Origin:origin,Cookie:cookie},body:JSON.stringify({action,...fields})});
    if(r.headers.has("set-cookie"))cookie=r.headers.get("set-cookie").split(";")[0];
    const d=await r.json();assert.equal(r.status,status,action+": "+JSON.stringify(d).slice(0,300));return d;
  }}};
}
const profile=(name)=>({name,email:name+"@example.test",mobile:"9000000000",password:"TestPlayerPassword55!",confirm:"TestPlayerPassword55!"});
const signon=(client,who)=>client("app","login",{email:who.email,password:who.password});
const ownerLogin=client=>client("app","login",{email:"owner",password:ownerPassword});
const event={title:"Test Cup",game:"Free Fire",mode:"Battle Royale · Solo",cap:48,startIn:60,entry:"Paid",fee:50,rules:"Mobile"};
async function run(){
 let app=await boot(), p=app.client(), other=app.client(), owner=app.client(), anon=app.client();
 assert.equal((await fetch(app.base+"/app")).status,200);
 await anon("admin","state",{},403); await anon("app","fundRequest",{amount:100},400);
 const a=profile("player"), b=profile("other");
 let st=await p("app","register",a); const uid=st.me.id;
 assert(st.manualPayments && st.tournamentTest);assert.equal(st.paytm,null);assert.equal(st.testFunds,0);
 await other("app","register",b);await ownerLogin(owner);
 for(const amount of [0,-1,"10.5","xyz",10001,{}])await p("app","fundRequest",{amount},400);
 await p("app","topup",{amount:10},400);
 await p("app","checkOrder",{order:"none"},400);
 st=await p("app","fundRequest",{amount:200,note:"Test slot",status:"Approved",user:"host",delta:20000});
 const r=st.testRequests[0];assert.equal(r.user,uid);assert.equal(r.status,"Pending");assert.equal(st.testFunds,0);
 assert.equal(st.finance.wallet.available,0);
 await p("app","fundRequest",{amount:1},400);
 await p("app","fundReview",{id:r.id,status:"Approved"},403);
 await other("admin","fundReview",{id:r.id,status:"Approved"},403);
 assert.equal((await other("app","state")).testRequests.length,0);
 st=await owner("admin","state");assert.equal(st.testRequests[0].id,r.id);
 await owner("admin","fundReview",{id:r.id,status:"Approved",amount:10000});
 await owner("admin","fundReview",{id:r.id,status:"Approved"},400);
 st=await p("app","state");assert.equal(st.testFunds,200);assert.equal(st.finance.wallet.available,0);assert(st.notices.some(x=>x.message.includes("Approved")));
 await p("app","withdraw",{amount:100,destination:"demo"},400);
 st=await p("app","fundRequest",{amount:10});const r2=st.testRequests.find(x=>x.status==="Pending");
 await owner("admin","fundReview",{id:r2.id,status:"Rejected"});assert.equal((await p("app","state")).testFunds,200);
 const created=await owner("admin","create",event);const rid=created.rooms[0].id;
 const join={id:rid,slot:1,mobile:"on",gameId:"Player",uid:"12345",method:"Wallet",verified:true};
 await other("app","join",join,400); assert.equal((await other("app","state")).testFunds,0);
 st=await p("app","join",join);assert.equal(st.testFunds,150);assert(st.rooms.find(x=>x.id===rid).joined);
 await p("app","join",join,400);assert.equal((await p("app","state")).testFunds,150);
 await owner("admin","manage",{id:rid,status:"Cancelled"});
 assert.equal((await p("app","state")).testFunds,200);
 st=await p("app","membership",{id:"host",amount:59});assert.equal(st.testFunds,141);assert.equal(st.memberships.length,1);
 await p("app","membership",{id:"host",amount:59},400);assert.equal((await p("app","state")).testFunds,141);
 const r3=(await p("app","fundRequest",{amount:20})).testRequests.find(x=>x.status==="Pending");
 await stop();app=await boot("1");p=app.client();owner=app.client();await signon(p,a);await ownerLogin(owner);
 st=await p("app","state");assert.equal(st.me.id,uid);assert.equal(st.testFunds,141);assert.equal(st.testRequests.length,3);assert.equal(st.testRequests.find(x=>x.id===r3.id).status,"Pending");
 await owner("admin","fundReview",{id:r3.id,status:"Approved"});
 assert.equal((await p("app","state")).testFunds,161);
 const cup=(await owner("admin","create",{...event,title:"Prize Cup",startIn:30})).rooms[0].id;
 const img="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
 await p("app","join",{...join,id:cup});
 await owner("admin","manage",{id:cup,status:"Completed"});
 await p("app","proof",{id:cup,rank:1,kills:2,file:img});
 assert.equal((await p("app","state")).testFunds,111);
 await owner("admin","report",{id:cup,file:img,message:"Checked"});
 await p("app","settle",{id:cup},403);
 await owner("admin","settle",{id:cup});
 await owner("admin","settle",{id:cup},400);
 await stop();app=await boot("1");p=app.client();await signon(p,a);
 st=await p("app","state");
 assert.equal(st.testFunds,146);assert.equal(st.finance.wallet.available,0);
 assert.equal(st.testFundingLedger.filter(x=>x.prizeRoom===cup).length,1);
 assert.equal(st.rooms.find(x=>x.id===cup).registration.prize.paise,3500);
 assert(st.notices.some(n=>n.prize && n.message.includes("Congratulations")));
 console.log("PASS winner credit, authorization, duplicate prevention, congratulations and restart");
 owner=app.client(); await ownerLogin(owner);
 const podiumEvent={...event,title:"Podium Cup",prizeFormat:"Podium",firstPct:60,secondPct:30,thirdPct:10};
 await owner("admin","create",{...podiumEvent,thirdPct:11},400);
 const podium=(await owner("admin","create",podiumEvent)).rooms[0].id;
 const entrants=[p,app.client(),app.client()];
 for(let i=0;i<3;i++){
   const e=entrants[i];
   if(i){
     await e("app","register",profile("podium"+i));
     const req=(await e("app","fundRequest",{amount:50})).testRequests[0];
     await owner("admin","fundReview",{id:req.id,status:"Approved"});
   }
   await e("app","join",{...join,id:podium,slot:i+1,uid:"podium"+i});
 }
 await owner("admin","manage",{id:podium,status:"Completed"});
 for(let i=0;i<3;i++)await entrants[i]("app","proof",{id:podium,rank:i+1,kills:i,file:img});
 await owner("admin","report",{id:podium,file:img,message:"Checked positions"});
 const settled=(await owner("admin","settle",{id:podium})).rooms.find(r=>r.id===podium);
 assert.equal(settled.prizeSummary.allocatedPaise,10500);
 for(let i=0;i<3;i++){
   const mine=(await entrants[i]("app","state")).testFundingLedger.filter(x=>x.prizeRoom===podium);
   assert.equal(mine.length,1);assert.equal(mine[0].delta,[63,31.5,10.5][i]);
 }
 console.log("PASS 3 verified podium shares and over-allocation rejection");
 await stop();
 // The same PostgreSQL database can store a separate production scope; no credit or booking can be created there.
 app=await boot("0",true);p=app.client();owner=app.client();await p("app","register",a);await ownerLogin(owner);
 st=await p("app","state");assert.equal(st.manualPayments,false);assert.equal(st.testFunds,0);assert.equal(st.testRequests.length,0);
 await p("app","fundRequest",{amount:100},400);await p("app","topup",{amount:100},400);await p("app","membership",{id:"host",amount:59},400);
 const prod=await owner("admin","create",event);assert(prod.rooms[0].announcementOnly);
 await p("app","join",{...join,id:prod.rooms[0].id},400);
 console.log("PASS "+(pg?"real PostgreSQL":"SQLite")+" manual funding: private request history, approval/rejection, replay guards, booking/refund, membership, no withdrawal, restart persistence, production isolation, no gateway");
}
const timer=setTimeout(()=>{child?.kill();process.exitCode=1},45000);
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{clearTimeout(timer);await stop();fs.rmSync(dir,{recursive:true,force:true})});
