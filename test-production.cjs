const assert = require("node:assert/strict");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "arenapass-prod-test-"));
for (const f of ["server.js","games.json","lib","public"]) fs.cpSync(f,path.join(dir,f),{recursive:true});
const origin="https://approved.example.test";
const dataDir=path.join(dir,"data");
fs.mkdirSync(dataDir);
const oldPassword="LocalOwnerTestOnly50!";
const newPassword="RecoveredTestOnly50!";
fs.writeFileSync(path.join(dir,"mock.cjs"),`
const checksum=require("paytmchecksum"), http=require("node:http"), key=process.env.PAYTM_MERCHANT_KEY;
const start=http.Server.prototype.listen;
http.Server.prototype.listen=function(){this.prependListener("listening",()=>console.log("TESTPORT "+this.address().port));return start.call(this,0,"127.0.0.1")};
const orders={};
global.fetch=async (url,opts)=>{
 const q=JSON.parse(opts.body);
 if(!checksum.verifySignature(JSON.stringify(q.body),key,q.head.signature)) throw Error("Request signature invalid");
 const {orderId,mid}=q.body;
 let body;
 if(url.includes("initiateTransaction")){
  if(!url.startsWith("https://secure.paytmpayments.com/")) throw Error("Wrong host");
  orders[orderId]=q.body.txnAmount.value;
  body={txnToken:"stub",resultInfo:{resultStatus:"S"}};
 }else{body={orderId,mid,txnId:"tx"+orderId,txnAmount:require("fs").existsSync("wrong")?"0.01":orders[orderId],resultInfo:{resultStatus:"TXN_SUCCESS"}}}
 const signature=await checksum.generateSignature(JSON.stringify(body),key);
 return {ok:true,json:async()=>({body,head:{signature}})};
};
`);
let child;
async function boot(reset=false) {
 child=spawn(process.execPath,["-r","./mock.cjs","server.js"], {cwd:dir,env:{...process.env,NODE_PATH:path.resolve("node_modules"),ARENA_LIVE:"1",ARENA_TEST_FIXTURES:"0",ARENA_SANDBOX:"0",ARENA_DATA_DIR:dataDir,ARENA_REQUIRE_EXISTING_DB:reset?"1":"0",ARENA_URL:origin,OWNER_PASSWORD:oldPassword,OWNER_RESET_ID:reset?"owner-reset-test-50":"",OWNER_RESET_PASSWORD:reset?newPassword:"",PAYTM_MODE:"production",PAYTM_MID:"TESTMERCHANT",PAYTM_MERCHANT_KEY:"abcdefghijklmnop",PAYTM_WEBSITE:"DEFAULT",RESEND_API_KEY:"",PORT:"0"}});
 child.stderr.pipe(process.stderr);
 let txt="";
 for await(const chunk of child.stdout){txt+=chunk;if(txt.includes("User dashboard:")) break;}
 const port=txt.match(/TESTPORT (\d+)/)?.[1];
 assert(port,txt);
 let cookies={};
 return async (actor,scope,action,fields={},status=200)=>{
  const r=await fetch("http://127.0.0.1:"+port+"/api/"+scope,{method:"POST",headers:{"Content-Type":"application/json",Origin:origin,Cookie:cookies[actor]||""},body:JSON.stringify({action,...fields})});
  if(r.headers.has("set-cookie")) cookies[actor]=r.headers.get("set-cookie").split(";")[0];
  const d=await r.json();
  assert.equal(r.status,status,action+" "+JSON.stringify(d).slice(0,300));
  return d;
 };
}
async function stop(){if(child&&child.exitCode===null&&!child.signalCode){let done=once(child,"exit");child.kill();await done;}}
async function run(){
 let api=await boot();
 await api("o","app","login",{email:"owner",password:oldPassword});
 let state=await api("o","admin","state");
 assert.equal(state.release,"5.4.0");
 assert.equal(state.paytm,"production");
 const profile={email:"member@example.test",name:"Saved member",password:"MemberTestPass50",confirm:"MemberTestPass50",mobile:"9000000000"};
 const m=await api("m","app","register",profile);
 const uid=m.me.id;
 let order=(await api("m","app","membership",{id:"host",amount:59,payWith:"Paytm"})).checkout.fields.orderId;
 assert.equal((await api("m","app","state")).memberships.length,0);
 fs.writeFileSync(path.join(dir,"wrong"),"1");
 await api("m","app","checkOrder",{order},400);
 fs.unlinkSync(path.join(dir,"wrong"));
 assert.equal((await api("m","app","checkOrder",{order})).memberships.length,1);
 await api("m","app","checkOrder",{order},400);
 assert.equal((await api("m","app","state")).supportFunds,0);
 state=await api("o","admin","state");
 assert.equal(state.ledger.find(x=>x.type==="Membership").share,41.3);
 await api("o","admin","stream",{title:"Production test stream",game:"Free Fire",url:"https://www.youtube.com/watch?v=abcdefghijk"});
 state=await api("m","app","state");
 const stream=state.streams.find(v=>v.host==="host");
 order=(await api("m","app","tip",{id:stream.id,amount:100,message:"Test verified payment",payWith:"Paytm"})).checkout.fields.orderId;
 await api("m","app","checkOrder",{order});
 state=await api("o","admin","state");
 assert.equal(state.ledger.find(x=>x.type==="Superchat").share,70);
 await api("o","admin","create",{title:"Public paid announcement",game:"Free Fire",mode:"Battle Royale · Solo",cap:48,date:new Date(Date.now()+3600000).toISOString(),entry:"Paid",fee:20,rules:"Fair play"});
 state=await api("m","app","state");
 const r=state.rooms[0]; assert(r.announcementOnly);
 await api("m","app","join",{id:r.id,slot:1,mobile:"on",gameId:"Example",uid:"1",method:"Paytm"},400);
 await stop();
 api=await boot(true);
 await api("o","app","login",{email:"owner",password:oldPassword},400);
 await api("o","app","login",{email:"owner",password:newPassword});
 await api("m","app","login",profile);
 state=await api("o","admin","state");
 assert(state.users.some(x=>x.id===uid));
 assert(state.rooms.find(x=>x.id===r.id));
 assert(state.ledger.find(x=>x.type==="Superchat"));
 assert.equal(state.logs.filter(x=>x.what==="Owner password recovered").length,1);
 await stop();
 api=await boot(true);
 await api("o","app","login",{email:"owner",password:newPassword});
 assert.equal((await api("o","admin","state")).logs.filter(x=>x.what==="Owner password recovered").length,1);
 console.log("PASS mocked production direct membership, Superchat, exact signed 70/30, replay and amount guards, public announcement, persistent users and one-time owner reset");
}
const watchdog=setTimeout(()=>{console.error("Production test timeout");child?.kill();process.exitCode=1},20000);
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{clearTimeout(watchdog);await stop();fs.rmSync(dir,{recursive:true,force:true});});
