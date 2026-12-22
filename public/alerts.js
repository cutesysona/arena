// Notifications are durable in the server inbox. Keep the audible cue once per live event.
const liveSoundEnabled=()=>localStorage.apTournamentChime!=="off";
const playedMatches=new Set();
let bellContext, chimeData, lastChime, awaitingUnlock=false, bannerTimer;
async function unlockLiveSound(){
 if(!liveSoundEnabled())return;
 try{
  const ctx=bellContext??=new (window.AudioContext||window.webkitAudioContext)();
  if(ctx.state!=="running")await ctx.resume();
  if(!chimeData)chimeData=fetch("/media/tournament-live.mp3").then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).catch(()=>{chimeData=null;return null});
  if(awaitingUnlock&&Date.now()-awaitingUnlock<12000){awaitingUnlock=false;playLiveSound()}
 }catch{}
}
async function playLiveSound(preview=false){
 if(!liveSoundEnabled())return;
 if(!preview&&bellContext?.state!=="running"){awaitingUnlock=Date.now();return}
 try{
  awaitingUnlock=false;
  await unlockLiveSound();
  const clip=await chimeData;
  if(!clip||bellContext?.state!=="running")throw Error();
  if(!liveSoundEnabled())return;
  lastChime?.stop();
  const node=lastChime=bellContext.createBufferSource();
  node.buffer=clip;node.connect(bellContext.destination);node.start();
 }catch{if(preview)toast("Audio unavailable. Check browser sound settings.")}
}
for(const event of ["pointerdown","keydown"])document.addEventListener(event,()=>{
 if(bellContext?.state!=="running"||awaitingUnlock)unlockLiveSound();
},{capture:true,passive:true});
function liveSoundPanel(){
 return '<div class="livePreferences"><div><b>Tournament alerts</b><small>Play a chime when a match goes live.</small></div><div class="controls"><button type="button" class="btn soft" data-live-toggle aria-pressed="'+liveSoundEnabled()+'">Sound '+(liveSoundEnabled()?'on':'off')+'</button><button class="plain" type="button" data-live-preview '+(liveSoundEnabled()?'':'disabled')+'>Preview</button></div></div>';
}
function syncLiveAlerts(state){
 const matches=(state.notices||[]).filter(n=>n.tournamentLive&&n.room&&!playedMatches.has(n.room)&&state.rooms.some(r=>r.id===n.room&&r.status==="Live"));
 if(!matches.length)return;
 const fresh=matches.filter(n=>{
  playedMatches.add(n.room);
  return Date.now()-n.time<120000;
 });
 if(!fresh.length)return;
 const latest=fresh.sort((a,b)=>b.time-a.time)[0];
 const key="apLastLive:"+latest.room;
 if(!localStorage.getItem(key)){
  localStorage.setItem(key,String(latest.time));playLiveSound();
 }
 document.getElementById("matchBanner")?.remove();
 clearTimeout(bannerTimer);
 const el=document.createElement("div");el.id="matchBanner";el.setAttribute("role","status");
 el.innerHTML='<span class="pulseLive">LIVE</span><strong>'+E(fresh.length>1?fresh.length+" tournaments are live":latest.message)+'</strong><button class="btn soft" type="button" data-live-open="'+E(fresh.length>1?"all":latest.room)+'">View</button><button type="button" aria-label="Dismiss live alert" data-live-dismiss>×</button>';
 // Keep a form or an active video undisturbed.
 if(modal.open)modal.append(el);else document.body.append(el);
 bannerTimer=setTimeout(()=>el.remove(),12000);
}
document.addEventListener("click",e=>{
 const toggle=e.target.closest("[data-live-toggle]");
 if(toggle){
  const active=!liveSoundEnabled();
  localStorage.apTournamentChime=active?"on":"off";
  toggle.textContent=active?"Sound on":"Sound off";
  toggle.setAttribute("aria-pressed",String(active));
  document.querySelector("[data-live-preview]").disabled=!active;
  if(active)playLiveSound(true);else {awaitingUnlock=false;lastChime?.stop()}
 }
 if(e.target.closest("[data-live-preview]"))playLiveSound(true);
 if(e.target.closest("[data-live-dismiss]"))document.getElementById("matchBanner")?.remove();
 const open=e.target.closest("[data-live-open]");
 if(open){
   const id=open.dataset.liveOpen;
   document.getElementById("matchBanner")?.remove();
   if(id==="all")document.querySelector('[data-a="bell"]')?.click();
   else roomDialog(room(id));
 }
});
