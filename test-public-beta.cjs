const assert = require("node:assert/strict"), fs=require("node:fs"), os=require("node:os"), path=require("node:path");
const {spawn,spawnSync}=require("node:child_process"),{once}=require("node:events");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"ap-beta-")),origin="https://beta.example.test";
const env={...process.env,ADSENSE_CLIENT:"ca-pub-4452420538906749",ADSENSE_ENABLED:"1",ADSENSE_SLOT:"",ADSENSE_APP_SLOT:"1234567890",ADSENSE_APP_EXCLUDED:"1",PORT:"0",ARENA_LIVE:"1",ARENA_SANDBOX:"1",ARENA_PUBLIC_TEST:"1",PAYTM_MODE:"off",ARENA_TEST_FIXTURES:"0",ARENA_DATA_DIR:dir,ARENA_REQUIRE_EXISTING_DB:"0",ARENA_URL:origin,OWNER_PASSWORD:"PrivateOwnerTest53!",PILOT_PASSWORD:"OldPrivatePreview53!",RESEND_API_KEY:"",YOUTUBE_API_KEY:"",GOOGLE_CLIENT_ID:"",GOOGLE_CLIENT_SECRET:""};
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
 const homeHTML=await (await fetch(base+"/")).text();
 assert.equal(homeHTML.match(/<title>/g).length,1);
 assert(homeHTML.includes("<title>Cutesy Sona FF | ArenaPass Free Fire Tournaments</title>"));
 assert(homeHTML.includes('sizes="96x96" href="/arena.png"'));
 const schema=JSON.parse(homeHTML.match(/application\/ld\+json"[^>]*>(.*?)<\/script>/)[1])["@graph"];
 assert.equal(schema[0].name,"ArenaPass");
 assert.equal(schema[1].logo,"https://cutesysona.shop/arenapass-logo.png");
 for(const [url,size] of [["/favicon.ico",96],["/arenapass-logo.png",512]]){
   const logo=await fetch(base+url);
   assert.equal(logo.headers.get("content-type"),"image/png");
   const bytes=Buffer.from(await logo.arrayBuffer());
   assert.equal(bytes.readUInt32BE(16),size);
   assert.equal(bytes.readUInt32BE(20),size);
 }
 console.log("PASS search title, site name, logo and favicon");
 for(const path of ["/","/play-guide"]){
   const r=await fetch(base+path);
   const html=await r.text();
   assert.equal(r.status,200);
   assert.equal((html.match(/adsbygoogle\.js/g)||[]).length,1);
   assert.match(html.split("</head>")[0],/client=ca-pub-4452420538906749/);
   assert(r.headers.get("content-security-policy").includes("'nonce-"+html.match(/nonce="([^"]+)"/)[1]+"'"));
   assert(!html.includes("data-ad-slot"));
 }
 const appSource=await page.text();
 assert.equal((appSource.match(/adsbygoogle\.js/g)||[]).length,1);
 assert(appSource.split("</head>")[0].includes('name="arena-home-slot" content="1234567890"'));
 for(const path of ["/index.html","/staff","/admin","/creator","/owner","/?ref=testing","/app?browse=support","/app?verified=1"]){
   assert(!(await (await fetch(base+path)).text()).includes("adsbygoogle"));
 }
 assert.equal((await (await fetch(base+"/ads.txt")).text()).trim(),"google.com, pub-4452420538906749, DIRECT, f08c47fec0942fa0");
 const paths=require("./lib/pages").paths;
 const sitemap=await (await fetch(base+"/sitemap.xml")).text();
 for(const path of paths){
   assert(sitemap.includes("https://cutesysona.shop"+path+"</loc>"));
   const response=await fetch(base+path);
   assert.equal(response.status,200,path);
   const body=await response.text();
   assert(body.includes("<h1>") && body.includes('href="/privacy#choices"'));
   assert.equal((body.split("</head>")[0].match(/adsbygoogle\.js/g)||[]).length,path==="/results"?0:1,path);
   assert(body.includes('name="google-adsense-account"'));
   if(path==="/privacy")assert(body.includes("preferences.js"));
 }
 for(const path of ["/","/play-guide","/app",...paths]){
   const html=await (await fetch(base+path,{headers:{Cookie:"other=1; ap_ads=off"}})).text();
   assert(!html.includes("adsbygoogle"));
 }
 const pages=require("./lib/pages");
 const sample={title:"<img onerror=alert()>",game:"Free Fire",mode:"Solo",verified:true,status:"Completed",winner:"u1",finished:Date.now(),password:"neverShare",players:[{slot:4,user:"u1",uid:"neverShare"}]};
 pages.serve("/results",{setHeader(){},end(body){
   assert(body.includes("Slot 4") && body.includes("A &amp; B") && body.includes("&lt;img"));
   assert(!body.includes("neverShare") && !body.includes("<img onerror"));
 }},{users:[{id:"u1",name:"A & B"}],rooms:[sample,{...sample,verified:false,title:"neverShare"},{...sample,fee:1,title:"neverShare"}]});
 console.log("PASS public pages, sitemap, opt-out, results filtering, escaping and privacy");
 const seller=await fetch(base+"/ads.txt",{method:"HEAD"});
 assert.equal(seller.status,200);
 assert.match(seller.headers.get("content-type"),/^text\/plain/);
 assert.equal(await seller.text(),"");
 console.log("PASS AdSense client, head, nonce, private route isolation, ads.txt and blank slot");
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
