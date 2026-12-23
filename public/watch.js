// Suggestions use public titles and channel names already received by the page.
const videoPool=new Map();
let originalSearch="", useLiteral=false, recognition=null, toneContext, selectedMatch=-1;
function rememberVideos(items) {
  for(const v of items) if(/^[\w-]{11}$/.test(v.id)){
    videoPool.set(v.id,v);
    if(videoPool.size>150) videoPool.delete(videoPool.keys().next().value);
  }
}
function catalog(){
  const all=new Map(videoPool);
  for(const v of [...(data.posts||[]),...data.config.videos,...data.streams]){
    if(/^[\w-]{11}$/.test(v.video)&&!all.has(v.video))
      all.set(v.video,{id:v.video,title:v.title||"Video",channel:v.channel||"ArenaPass",kind:v.kind});
  }
  return [...all.values()];
}
function showVideo(id){
  const list=tab==="YouTube"?ytItems.filter(x=>!x.external):catalog(), current=list.find(v=>v.id===id);
  const words=new Set((current?.title||"").toLowerCase().split(/[^\p{L}\p{M}\d]+/u).filter(w=>w.length>2));
  function rank(v){
    return (v.channel && v.channel===current?.channel?8:0)+(ytItems.some(x=>x.id===v.id)?2:0)+
      v.title.toLowerCase().split(/[^\p{L}\p{M}\d]+/u).filter(w=>words.has(w)).length;
  }
  const next=list.filter(v=>v.id!==id).sort((a,b)=>rank(b)-rank(a)).slice(0,10);
  const title=current?.title||"YouTube video";
  const frame=player(id).replace("playsinline=1","playsinline=1&autoplay=1").replace('allow="encrypted','allow="autoplay; encrypted');
  pop("Now playing",'<div class="watchGrid"><div class="watchStage">'+frame+'<h2>'+E(title)+'</h2><p>'+E(current?.channel||"")+'</p></div><section class="upNext"><h3>Up next</h3><div id="nextClips">'+next.map(ytCard).join("")+'</div></section></div>',true);
  modal.classList.add("topWatch");
  modal.querySelector('[data-a="close"]').setAttribute("aria-label","Close video");
  if(next.length<3 && tab!=="YouTube"){
    const box=$("#nextClips");
    fetch("/api/app",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"discover",mode:"Trending"})})
      .then(r=>r.json()).then(d=>{
        if(!box.isConnected)return;
        rememberVideos(d.items||[]);
        box.insertAdjacentHTML("beforeend",(d.items||[]).filter(v=>v.id!==id&&!next.some(x=>x.id===v.id)).slice(0,7).map(ytCard).join(""));
        icons();
      }).catch(()=>{}).finally(()=>{if(!box.children.length)box.innerHTML=go("Explore videos","YouTube")});
  }
}
const ytTopics=["Free Fire","Free Fire live","Free Fire custom room","Free Fire MAX","Cutesy Sona FF","Cutesy Sona","BGMI","PUBG","Valorant","Minecraft","GTA 5","GTA 6","Hindi songs","Hindi music","Bollywood songs","Cricket highlights","Gaming live","फ्री फायर","हिंदी गाने"];
const cleanYT=x=>x.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{M}\d]+/gu," ").trim();
function editCount(a,b){
 let row=Array.from({length:b.length+1},(_,k)=>k);
 for(let j=0;j<a.length;j++){
  let prev=row; row=[j+1];
  for(let k=0;k<b.length;k++)row.push(Math.min(row[k]+1,prev[k+1]+1,prev[k]+Number(a[j]!==b[k])));
 }
 return row[b.length];
}
function suggestYT(term){
 if(typeof tab!=="undefined" && tab==="YouTube"){
   const items=ytMode==="Instagram"?instaItems:ytMode==="YouTube"?ytItems:ytItems.concat(instaItems);
   return [...new Set(items.map(v=>v.title).filter(t=>cleanYT(t).includes(cleanYT(term))))].slice(0,6);
 }
 const needle=cleanYT(term), options=[...new Set([...ytTopics,...catalog().flatMap(v=>[v.channel,v.title])].filter(Boolean))];
 if(!needle)return options.slice(0,6);
 return options.map(label=>{
  const v=cleanYT(label);
  let score=v===needle?0:v.startsWith(needle)?1:v.includes(needle)?2:99;
  if(score===99&&needle.length>=3){
   const d=editCount(needle,v.slice(0,needle.length));
   if(d<=(needle.length>=6?2:1))score=3+d;
  }
  return {label,score};
 }).filter(x=>x.score<99).sort((a,b)=>a.score-b.score).slice(0,6).map(x=>x.label);
}
function correctedSearch(term){
 originalSearch="";
 if(useLiteral){useLiteral=false;return term}
 const needle=cleanYT(term);
 if(needle.length<4||needle.length>70)return term;
 const pool=[...new Set([...ytTopics,...catalog().flatMap(v=>[v.channel,v.title])].filter(Boolean))];
 if(pool.some(x=>(" "+cleanYT(x)+" ").includes(" "+needle+" ")))return term;
 const pairs=pool.map(x=>[x,cleanYT(x)]).filter(([,x])=>Math.abs(x.length-needle.length)<=2)
 .map(([x,n])=>[x,editCount(needle,n)]).sort((a,b)=>a[1]-b[1]);
 if(pairs.length&&pairs[0][1]<=(needle.length>=6?2:1)){originalSearch=term;return pairs[0][0]}
 const words=new Set(pool.flatMap(v=>cleanYT(v).split(" ")));
 const fixed=needle.split(" ").map(w=>{
   if(w.length<4||words.has(w))return w;
   return [...words].filter(t=>t.length>=4&&Math.abs(t.length-w.length)<=1&&editCount(w,t)===1)[0]||w;
 }).join(" ");
 if(fixed!==needle){originalSearch=term;return fixed}
 return term;
}
function dropMatches(){
 const matches=$("#ytMatches"), q=$("#yt-search input");
 if(matches)matches.hidden=true;
 q?.setAttribute("aria-expanded","false");q?.removeAttribute("aria-activedescendant");selectedMatch=-1;
}
function showMatches(e){
 if(!e.target.matches('#yt-search input'))return;
 const matches=$("#ytMatches"), items=suggestYT(e.target.value);
 selectedMatch=-1;
 matches.innerHTML=items.map((x,j)=>'<button type="button" role="option" id="match'+j+'" data-match="'+E(x)+'">'+i("search")+E(x)+'</button>').join("");
 matches.hidden=!items.length;e.target.setAttribute("aria-expanded",String(!!items.length));icons();
}
document.addEventListener("focusin",e=>{if(!e.target.closest("#yt-search"))dropMatches();else showMatches(e)});
document.addEventListener("input",showMatches);
document.addEventListener("keydown",e=>{
 if(!e.target.matches("#yt-search input")||$("#ytMatches").hidden)return;
 const buttons=[...$("#ytMatches").children];
 if(e.key==="Escape")return dropMatches();
 if(e.key==="Enter"&&selectedMatch>=0){e.preventDefault();buttons[selectedMatch].click();return}
 if(!["ArrowDown","ArrowUp"].includes(e.key))return;
 e.preventDefault();selectedMatch=(selectedMatch+(e.key==="ArrowDown"?1:-1)+buttons.length)%buttons.length;
 buttons.forEach((b,j)=>b.setAttribute("aria-selected",String(j===selectedMatch)));
 e.target.setAttribute("aria-activedescendant",buttons[selectedMatch].id);
 buttons[selectedMatch].scrollIntoView({block:"nearest"});
});
document.addEventListener("click",e=>{
 const match=e.target.closest("[data-match]"), original=e.target.closest("[data-original]");
 if(match||original){
  const form=$("#yt-search");form.elements.q.value=original?originalSearch:match.dataset.match;
  useLiteral=true;dropMatches();form.requestSubmit();
 } else if(!e.target.closest("#yt-search input"))dropMatches();
});
function soundCue(note){
 try{
  const ctx=toneContext??=new (window.AudioContext||window.webkitAudioContext)();
  ctx.resume().catch(()=>{});
  const tone=ctx.createOscillator(),gain=ctx.createGain(), t=ctx.currentTime;
  tone.frequency.value=note;tone.frequency.linearRampToValueAtTime(note*1.35,t+.11);
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.075,t+.02);
  gain.gain.exponentialRampToValueAtTime(.0001,t+.16);
  tone.connect(gain).connect(ctx.destination);tone.start(t);tone.stop(t+.17);
 }catch{}
}
function stopSearchMic(){
 const old=recognition;recognition=null;
 try{old?.abort()}catch{}
 if($("#voiceState"))$("#voiceState").hidden=true;
 $("#yt-search [data-a=speak]")?.classList.remove("listening");
}
function voiceSearch(){
 if(recognition)return stopSearchMic();
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Speech)return toast("Voice search unavailable. Please type your search.");
 stopExplanation();dropMatches();
 const f=$("#yt-search"), state=$("#voiceState"),button=f.querySelector("[data-a=speak]");
 const rec=recognition=new Speech();
 rec.lang=$("#micLanguage").value;rec.interimResults=true;
 soundCue(630);state.hidden=false;state.textContent="Starting microphone…";
 rec.onstart=()=>{if(rec===recognition){button.classList.add("listening");state.textContent="Listening… Tap the mic to stop."}};
 rec.onerror=e=>{if(rec===recognition){stopSearchMic();toast(e.error==="not-allowed"?"Allow microphone access or type your search.":"Couldn't hear you. Try again or type your search.")}};
 rec.onend=()=>{if(rec===recognition)stopSearchMic()};
 rec.onresult=e=>{
  if(rec!==recognition||!f.isConnected)return;
  const result=e.results[e.resultIndex];state.textContent=result[0].transcript;
  if(result.isFinal){f.elements.q.value=result[0].transcript.slice(0,100);stopSearchMic();soundCue(390);f.requestSubmit()}
 };
 try{rec.start()}catch{stopSearchMic();toast("Microphone unavailable. Try typing instead.")}
}
document.addEventListener("change",e=>{if(e.target.id==="micLanguage"){stopSearchMic();localStorage.apMic=e.target.value}});
document.addEventListener("submit",e=>{if(e.target.id==="yt-search")stopSearchMic()},true);
