const assert = require("node:assert/strict"), fs=require("node:fs"), os=require("node:os"), path=require("node:path");
const {spawn,spawnSync}=require("node:child_process"),{once}=require("node:events");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"ap-beta-")),origin="https://beta.example.test";
const env={...process.env,PORT:"0",ARENA_LIVE:"1",ARENA_SANDBOX:"1",ARENA_PUBLIC_TEST:"1",PAYTM_MODE:"off",ARENA_TEST_FIXTURES:"0",ARENA_DATA_DIR:dir,ARENA_REQUIRE_EXISTING_DB:"0",ARENA_URL:origin,OWNER_PASSWORD:"PrivateOwnerTest53!",PILOT_PASSWORD:"OldPrivatePreview53!",RESEND_API_KEY:"",YOUTUBE_API_KEY:"",GOOGLE_CLIENT_ID:"",GOOGLE_CLIENT_SECRET:""};
let child;
async function run(){
 const fail=spawnSync(process.execPath,["server.js"],{env:{...env,ARENA_SANDBOX:"0"},timeout:4000});
 assert.match(fail.stderr.toString(),/Public beta needs/);
 child=spawn(process.execPath,["-e",'const http=require("node:http"),listen=http.Server.prototype.listen;http.Server.prototype.listen=function(){this.prependListener("listening",()=>console.log("LOCALPORT "+this.address().port));return listen.call(this,0,"127.0.0.1")};require("./server")'],{env,stdio:["ignore","pipe","inherit"]});
 let txt="";
 for await(const chunk of child.stdout){txt+=chunk;if(txt.includes("User dashboard:"))break}
 const base="http://127.0.0.1:"+txt.match(/LOCALPORT (\d+)/)[1];
 let cookie="";
 const api=async(scope,action,fields={},status=200)=>{
  const r=await fetch(base+"/api/"+scope,{method:"POST",headers:{"Content-Type":"application/json",Origin:origin,Cookie:cookie},body:JSON.stringify({action,...fields})});
  if(r.headers.has("set-cookie"))cookie=r.headers.get("set-cookie").split(";")[0];
  const d=await r.json();assert.equal(r.status,status,d.error);return d;
 };
 const page=await fetch(base+"/app");assert.equal(page.status,200);assert.equal(page.headers.get("www-authenticate"),null);
 await api("admin","state",{},403);
 let s=await api("app","state");
 assert.equal(s.publicTest,true);assert.equal(s.paytm,null);assert.equal(s.tournamentTest,true);assert.equal(s.manualPayments,true);
 await api("app","register",{email:"beta@example.test",name:"Beta Test",password:"BetaTestPass53",confirm:"BetaTestPass53",mobile:"9000000000"});
 await api("app","topup",{amount:230},400);
 assert.equal((await api("app","state")).supportFunds,0);
 await api("admin","state",{},403);
 assert(fs.existsSync(path.join(dir,"sandbox","arena.sqlite")));
 assert(!fs.existsSync(path.join(dir,"arena.sqlite")));
 console.log("PASS public beta no popup even with retained PILOT_PASSWORD, protected owner API, registration, blocked checkout, isolated database");
}
const timer=setTimeout(()=>{child?.kill();process.exitCode=1},15000);
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{clearTimeout(timer);if(child&&child.exitCode===null&&!child.signalCode){child.kill();await once(child,"exit")}fs.rmSync(dir,{recursive:true,force:true})});
