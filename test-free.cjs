const assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const {spawn} = require("node:child_process"), {once} = require("node:events");
const dir = fs.mkdtempSync(path.join(os.tmpdir(),"ap55-funding-"));
const pg = null;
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
 const app=await boot(),p=app.client(),o=app.client(),a=profile("player");
 let st=await p("app","register",a),user=st.me.id;
 assert.equal(st.finance.points,10);assert(!st.manualPayments&&!st.adReport);assert.equal(st.community.active,1);
 assert.equal((await signon(p,a)).finance.points,10);
 await ownerLogin(o);await o("admin","create",event,400);
 for(const action of ['tip','membership','withdraw','redeem','fundRequest','proof','campaign'])await p('app',action,{},400);
 st=await o("admin","create",{...event,entry:"Free",fee:0});assert(st.adReport);
 const id=st.rooms[0].id;
 await p("app","join",{id,slot:1,mobile:"on",gameId:"Player",uid:"12345"});
 await o('admin','manage',{id,status:'Live'});
 await o('admin','manage',{id,status:'Completed'});
 await o('admin','report',{id,user,file:'abc'},400);
 await o('admin','report',{id,user});
 await o('admin','winner',{id,user});
 await o('admin','winner',{id,user},400);
 assert.equal((await p('app','state')).finance.points,60);
 await stop();const again=await boot('1');assert.equal((await signon(again.client(),a)).finance.points,60);
 const free=require('./lib/free'),u={role:'member',id:'x',ref:'y',days:Array.from({length:29},(_,i)=>i)},s={users:[u,{id:'y'}],rooms:Array.from({length:10},()=>({status:'Completed',winner:'x',verified:true,players:[{user:'x',played:true}]})),finance:{points:[]}};
 const verify=()=>free.qualify(s,u,()=>1);
 verify();assert.equal(s.finance.points.length,0);u.days.push(30);s.rooms[0].verified=false;verify();assert.equal(s.finance.points.length,0);s.rooms[0].verified=true;verify();verify();assert.equal(s.finance.points.length,1);assert.equal(s.finance.points[0].delta,50);
 console.log("Free launch checks passed")
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await stop();fs.rmSync(dir,{recursive:true,force:true})});
