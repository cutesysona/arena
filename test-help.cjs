const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const ctx=vm.createContext({localStorage:{},document:{addEventListener(){}},data:{posts:[],config:{videos:[]},streams:[]}});
for(const script of ["help-topics","watch","assist"])vm.runInContext(fs.readFileSync("public/"+script+".js","utf8"),ctx);
assert.equal(ctx.correctedSearch("fre fire"),"Free Fire");
assert.equal(ctx.correctedSearch("minecraf"),"Minecraft");
assert.equal(ctx.correctedSearch("arbitrary new title"),"arbitrary new title");
assert.equal(ctx.matchHelp("मुझे टूर्नामेंट स्लॉट बुक करना है"),"booking");
assert.equal(ctx.matchHelp("payment pending"),"funds");
assert.equal(ctx.matchHelp("OTP nahi aaya"),"otp");
assert.equal(ctx.matchHelp("room id password"),"room");
assert.equal(ctx.matchHelp("copy code"),"copy");
assert.equal(ctx.matchHelp("daily streak reminders"),"streak");
for(const k of ["intro","invite","code","link","whatsapp","streak","preview","email","earn","daily","ten"])
 assert(fs.statSync("public/media/hi-"+k+".mp3").size>10000);
(async()=>{
 const ai=require("./lib/assistant");
 delete process.env.OPENAI_API_KEY;
 assert.equal(await ai.answer({id:"1"},{question:"hello"}),null);
 process.env.OPENAI_API_KEY="local-mock";process.env.ARENA_HELP_MODEL="mock";
 let calls=0;
 global.fetch=async(url,opts)=>{
  calls++;const b=JSON.parse(opts.body);assert.equal(b.store,false);assert.equal(b.input,"Help with booking");
  assert(!opts.body.includes("privateName"));return {ok:true,json:async()=>({output:[{content:[{type:"output_text",text:"Open Tournaments"}]}]})}
 };
 const user={id:"one",name:"privateName"};
 assert.equal(await ai.answer(null,{question:"test"}),null);
 assert.equal(await ai.answer(user,{question:"123456"}),null);
 for(let j=0;j<12;j++)assert.equal(await ai.answer(user,{question:"Help with booking"}),"Open Tournaments");
 assert.equal(await ai.answer(user,{question:"Help with booking"}),null);
 assert.equal(calls,12);
 console.log("PASS Hindi and English matching, search corrections, audio assets, optional AI mock and limits");
})().catch(e=>{console.error(e);process.exitCode=1});
for(const clip of "en-check en-daily en-earn en-games en-guide en-lessonCoins en-once en-start en-ten en-tutorial en-weekly en-youtubeRule hi-copy tournament-live".split(" "))assert(fs.statSync("public/media/"+clip+".mp3").size>1000);
