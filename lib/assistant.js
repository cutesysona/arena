const topics=require("../public/help-topics");
const enabled=()=>Boolean(process.env.OPENAI_API_KEY&&process.env.ARENA_HELP_MODEL);
let day="",used=0;
const counts=new Map();
async function answer(user,body){
 if(!enabled()||!user||user.disabled)return null;
 const question=String(body.question||"").trim();
 if(!question||question.length>450||/\b\d{4,}\b|@|\bsk-\w+/i.test(question))return null;
 const today=new Date().toISOString().slice(0,10);
 if(day!==today){day=today;used=0;counts.clear()}
 const n=counts.get(user.id)||0;
 if(n>=12||used>=100)return null;
 counts.set(user.id,n+1);used++;
 const language=body.language==="en"?"plain English":"simple Hindi in Latin script (Hinglish)";
 const r=await fetch("https://api.openai.com/v1/responses",{
  method:"POST",signal:AbortSignal.timeout(12000),
  headers:{Authorization:"Bearer "+process.env.OPENAI_API_KEY,"Content-Type":"application/json"},
  body:JSON.stringify({model:process.env.ARENA_HELP_MODEL,store:false,max_output_tokens:1200,
   instructions:"Answer ArenaPass product questions only in "+language+". Give concise numbered steps, likely causes, and a way to verify the fix. Answer in up to 200 words and only these documented features. You cannot access accounts or perform actions. Never ask for secrets, credentials or payments. If unsure, refer to Message team. No external links. Use plain text.\n"+Object.values(topics).map(t=>t[0]+" — "+t[2]).join("\n"),
   input:question})
 });
 if(!r.ok)return null;
 const result=await r.json();
 return result.output?.flatMap(x=>x.content||[]).find(x=>x.type==="output_text")?.text?.slice(0,1500)||null;
}
module.exports={enabled,answer};
