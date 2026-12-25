const hindiClips=new Set("intro invite code copy link whatsapp streak preview email earn daily ten".split(" "));
const englishClips=new Set("earn daily ten once weekly check guide lessonCoins tutorial start youtubeRule games".split(" "));
function voiceLocale(key){
 const pref=localStorage.apVoice||"auto";
 if(pref==="auto")return hindiClips.has(key)||!englishClips.has(key)?"hi":"en";
 return pref==="en"?"en":"hi";
}
function audioLanguagePicker(){
 return '<label class="audioPref">'+soundGlyph+'Voice guide<select id="voiceLang" aria-label="Voice guide language">'+[["auto","Original audio"],["hi","Hindi"],["en","English"]].map(([k,title])=>'<option value="'+k+'" '+((localStorage.apVoice||"auto")===k?"selected":"")+'>'+title+'</option>').join("")+'</select></label>';
}
document.addEventListener("change",e=>{
 if(e.target.id!=="voiceLang")return;
 stopExplanation();localStorage.apVoice=e.target.value;language=e.target.value==="en"?"en":"hi";body();
});
const soundGlyph='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4 5 9H2v6h3l6 5zM15 9q3 3 0 6M18 5q7 7 0 14"/></svg>';
function explain(key,compact=false){
 const name=E("Explain in "+(voiceLocale(key)==="hi"?"Hindi":"English")+" · "+helpTopics[key][0]);
 return '<button type="button" class="sayHelp '+(compact?'tiny':'')+'" data-say="'+key+'" aria-label="'+name+'" title="'+name+'" aria-pressed="false">'+soundGlyph+(compact?'':'<span>AI Explain</span>')+'</button>';
}
function paired(button,key){return '<span class="helpPair">'+button+explain(key,true)+'</span>'}
function helpLauncher(){
 return '<button class="helpLaunch" data-helper="open" aria-label="AI Help and contact support">'+i("headphones")+'<span>AI Help</span></button>';
}
let playingHelp=null;
function stopExplanation(){
 const old=playingHelp;playingHelp=null;
 document.querySelectorAll(".voiceCaption").forEach(x=>x.remove());if(!old)return;
 old.audio?.pause();
 if(old.speech)window.speechSynthesis?.cancel();
 old.button.setAttribute("aria-pressed","false");old.bar.remove();
}
function speakTopic(key,button){
 const same=playingHelp?.key===key;
 stopExplanation();if(same)return;
 stopSearchMic();
 const [name,hiText,enText,,voice]=helpTopics[key], bar=document.createElement("div");
 const locale=voiceLocale(key),isHindi=locale==="hi",text=isHindi?hiText:enText;
 const recorded=(isHindi?hindiClips:englishClips).has(key);
 bar.className="voiceCaption";bar.setAttribute("role","status");
 bar.innerHTML='<button aria-label="Close explanation" type="button">×</button><b>'+E(name)+'</b><p>'+E(text)+'</p><small>'+(isHindi?'Hindi':'English')+' · '+(recorded?'Recorded guide':'Device voice')+'</small>';
 bar.querySelector("button").onclick=stopExplanation;
 (modal.open?modal:document.body).append(bar);
 button.setAttribute("aria-pressed","true");
 const state=playingHelp={key,button,bar};
 const status=msg=>{if(playingHelp===state){bar.querySelector("small").textContent=msg;button.setAttribute("aria-pressed","false");playingHelp=null;bar.querySelector("button").onclick=()=>bar.remove();setTimeout(()=>bar.remove(),4500)}};
 const done=()=>{if(playingHelp===state)stopExplanation()};
 const fallback=()=>{
  if(playingHelp!==state)return;
  if(!window.speechSynthesis)return status("Audio unavailable · Read the explanation above");
  const speech=state.speech=new SpeechSynthesisUtterance(isHindi?(voice||text):text);
  speech.lang=locale+"-IN";speech.rate=.95;
  const hindi=speechSynthesis.getVoices().find(v=>v.lang.startsWith(locale));
  if(hindi)speech.voice=hindi;
  else if(speechSynthesis.getVoices().length)return status("Voice unavailable · Read the explanation above");
  speech.onend=done;speech.onerror=()=>status("Audio unavailable · Read the explanation above");speechSynthesis.speak(speech);
 };
 if(!recorded)return fallback();
 const audio=state.audio=new Audio("/media/"+locale+"-"+key+".mp3");
 audio.onended=done;audio.play().catch(fallback);
}
// In-browser TF-IDF retrieval for English, Hindi and Roman Hindi.
const wordsForHelp=s=>[...new Set(s.toLowerCase().normalize("NFKC").match(/[\p{L}\p{M}\d]+/gu)||[])];
const supportIndex=Object.entries(helpTopics).map(([key,v])=>[key,wordsForHelp(v[0]+" "+v[3])]);
function matchHelp(question){
 const tokens=wordsForHelp(question);
 let best="",score=0;
 for(const [key,words] of supportIndex){
  let rank=0;
  for(const token of tokens){
    if(token.length<2)continue;
    const count=supportIndex.filter(([,list])=>list.includes(token)).length;
    if(words.includes(token))rank+=Math.log(1+supportIndex.length/count);
    else if(token.length>4&&words.some(w=>w.length>4&&Math.abs(w.length-token.length)<=1&&editCount(w,token)<=1))rank+=1;
  }
  rank/=Math.sqrt(words.length);
  if(rank>score){best=key;score=rank}
 }
 return best;
}
let supportUser, chatLog=[],language=localStorage.apVoice==="en"?"en":"hi";
function botLine(v){
 return '<div class="chatBubble '+(v.user?'fromMe':'')+'">'+E(v.text)+(v.key?explain(v.key,true):"")+'</div>';
}
function openHelp(){
 const account=me?.id||"guest";
 if(account!==supportUser){supportUser=account;chatLog=[]}
 const hi=language==="hi";
 pop("ArenaPass AI Help",'<div class="helper"><div class="between"><select id="helpLang" aria-label="Reply language"><option value="hi">Hindi / Hinglish</option><option value="en" '+(!hi?'selected':'')+'>English</option></select>'+explain("intro")+'</div><div class="chatLog" role="log">'+botLine({text:hi?"Namaste! Aapko kis cheez mein help chahiye? Hindi, Hinglish ya English mein poochhein.":"How can I help you with ArenaPass?"})+chatLog.map(botLine).join("")+'</div><div class="controls">'+["booking","funds","otp","refRule","results","forgot","video"].map(k=>'<button type="button" class="btn soft" data-topic="'+k+'">'+E(helpTopics[k][0])+'</button>').join("")+'</div><div class="controls"><button class="plain" data-helper="prizes">My prizes</button><button class="plain" data-helper="wallet">My balance</button><button class="plain" data-helper="clear">Clear chat</button></div><form id="askHelp" class="row"><input name="question" aria-label="Question" placeholder="'+(hi?"Apna sawaal likhein…":"Ask a question…")+'" required maxlength="450" autocomplete="off"><button class="btn primary">Send</button></form><small>'+(data.cloudHelp&&me?'Optional AI answers use OpenAI when selected. ':'On-device help. ')+'Never share passwords, OTPs or bank details.</small>'+(data.cloudHelp&&me?'<label class="row"><input type="checkbox" id="cloudChoice"> Send this question to OpenAI for a detailed reply</label>':'')+'<div class="between"><button class="btn" data-helper="team">Message team</button><button class="plain" data-helper="inbox">Support inbox</button></div></div>');
 const log=$(".chatLog");log.scrollTop=log.scrollHeight;
}
function personalHelp(question,hi){
 const q=question.toLowerCase();
 if(data.freeLaunch){
   const say=k=>helpTopics[k][hi?1:2];
   if(/refer|रेफर/.test(q)&&!/copy|link|code/.test(q))return say("refRule")+" "+(data.referrals||[]).slice(0,4).map(v=>v.name+" · "+v.days+"/30 days · "+v.matches+"/10 matches"+(v.credited?" ✓":"")).join(" / ");
   if(/payment|paisa|paise|withdraw|wallet|balance|paytm|cash|पैसे|पेमेंट/.test(q))return (me?data.finance.points+" coins. ":"")+say("funds");
   if(me?.role!=="creator" && /coin|reward|कॉइन/.test(q))return hi?"Sirf eligible creators ko coins milte hain. Free match ke liye screenshot nahi chahiye.":"Only eligible creators earn coins. Free matches need no screenshot.";
   if(/daily|login coin|coin|कॉइन/.test(q)&&!/winner|prize|ref|jeet/.test(q))return (me?data.finance.points+" coins · "+(me.days?.includes(data.today)?"✓ ":""):"")+(hi?"Har din pehle login par 10 coins milte hain. Rewards → Activity mein check karein. Din midnight IST par badalta hai.":"First login each day earns 10 coins. Check Rewards → Activity. Days reset at midnight IST.");
   if(/room id|room password|room pass|रूम/.test(q))return say("room")+" "+data.rooms.filter(r=>r.joined&&!closed(r)).slice(0,3).map(r=>r.title+" · "+(r.roomReleased?(hi?"Ready hai":"Ready"):(hi?"Host release baaki hai":"Awaiting release"))).join(" / ");
   if(/forgot|reset|bhul|भूल/.test(q))return say("forgot");
 }
 const topic=/prize|reward status|jeet|inaam|inam|इनाम|जीत|पुरस्कार|result status/.test(q)?"prize":
 /my (wallet|balance)|kitn.*(paise|balance)|mera balance|बैलेंस|my payment|deposit status/.test(q)?"wallet":
 /my ticket|ticket status|टिकट की/.test(q)?"ticket":
 /my (match|registration|slot|tournament)|mera (slot|match)|मेरे मैच/.test(q)?"slot":
 /can't join|cannot join|join nahi|join nhi|बुक नहीं/.test(q)?"join":null;
 if(!topic)return;
 if(!me)return hi?"Apna status dekhne ke liye sign in karein.":"Sign in to check your status.";
 if(topic==="wallet"){
   if(!data.manualPayments)return hi?"Test wallet band hai.":"Test wallet is off.";
   const last=data.testRequests.find(x=>x.user===me.id);
   return (hi?"Aapke test credits ":"Your test credits ")+money(data.testFunds)+(last?" · "+last.status+" "+money(last.amount):"")+(hi?". Real withdrawal band hai.":". Cash withdrawals are disabled.");
 }
 if(topic==="ticket"){
   const t=data.tickets.filter(x=>x.user===me.id);
   return t.slice(0,4).map(x=>"#"+x.id.slice(0,8)+" · "+x.status).join(" / ")||(hi?"Koi ticket nahi mila.":"No support tickets found.");
 }
 const candidates=data.rooms.filter(r=>topic==="join"?!closed(r):r.joined&&r.registration&&(topic!=="prize"||r.status==="Completed"));
 const named=candidates.filter(r=>q.includes(r.title.toLowerCase()));
 const list=named.length?named:candidates;
 if(!list.length&&topic==="prize")return helpTopics.results[hi?1:2];
 if(!list.length)return hi?"Is category mein koi match nahi mila. My tournaments mein All dekhein.":"No matching events. Check My tournaments → All.";
 return list.slice(0,4).map(r=>{
   const p=r.registration;
   let msg=r.status;
   if(topic==="join"){
     msg=bookingState(r).text;
     if(!p&&bookingState(r).open&&r.fee&&data.testFunds<r.fee*r.size)msg=hi?"Test credits kam hain. Payments dekhein.":"Insufficient test credits. Open Payments.";
   }else if(topic==="slot")msg+=" · Slot #"+p.slot;
   else if(p.dq)msg=hi?"Entry disqualify hui. Contact se review maangein.":"Disqualified. Contact support to appeal.";
   else if(p.prize?.coins)msg=p.prize.coins+" coins · Rewards";
   else if(p.prize?.paise)msg=money(p.prize.paise/100)+(hi?" simulated credit mila. Real cash nahi.":" simulated credit. No real cash payout.");
   else if(r.verified)msg=r.winner===me.id?"Winner · Result verified":(hi?"Aapka slot winner nahi hai. Galti ho toh Message team chunein.":"Another slot won. Contact the team if this looks wrong.");
   else if(r.needsProof)msg=hi?"Screenshot bhejein. Deadline ":"Upload your screenshot by ",msg+=date(r.finished+1800000);
   else if(r.fee&&!p.proof)msg=hi?"Screenshot nahi mila. Contact se help lein.":"No evidence on file. Contact support.";
   else msg=hi?"Result verification baaki hai.":"Awaiting result verification.";
   return r.title+" · "+msg;
 }).join(" / ");
}
async function askHelp(input,topic){
 const question=input.trim();if(!question)return;
 const form=$("#askHelp"), log=$(".chatLog");
 if(!form||form.querySelector("button").disabled)return;
 const add=v=>{if(!log.isConnected)return;chatLog.push(v);chatLog=chatLog.slice(-20);log.insertAdjacentHTML("beforeend",botLine(v));log.scrollTop=log.scrollHeight};
 form.reset();add({text:question,user:true});
 const previous=chatLog.slice(0,-1).reverse().find(v=>v.key);
 const key=topic||matchHelp(question)||previous?.key, hi=language==="hi";
 const personal=!topic&&personalHelp(question,hi);
 if(personal){add({text:personal});return}
 let answer=key?helpTopics[key][hi?1:2]:hi?"Thoda detail mein batayein. Aap Message team se bhi madad le sakte hain.":"Can you describe the issue in more detail? You can also message our team.";
 if(!topic&&previous?.key===key&&key)answer+=(hi?" Agar abhi bhi dikkat hai toh Message team mein page ka naam aur exact error likhein.":" Still stuck? Use Message team and include the screen name and error wording.");
 if($("#cloudChoice")?.checked&&!topic){
   $("#cloudChoice").checked=false;
   const send=form.querySelector("button");send.disabled=true;send.textContent="…";
   try{
    const r=await fetch("/api/help",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question,language})});
    const out=await r.json();if(!r.ok||!out.answer)throw Error();
    add({text:out.answer});return;
   }catch{answer=(hi?"Online AI unavailable. ":"Online AI unavailable. ")+answer}
   finally{send.disabled=false;send.textContent="Send"}
 }
 add({key,text:answer});
}
document.addEventListener("submit",e=>{
 if(e.target.id!=="askHelp")return;
 e.preventDefault();e.stopImmediatePropagation();askHelp(e.target.elements.question.value);
},true);
document.addEventListener("change",e=>{if(e.target.id==="helpLang"){language=e.target.value;localStorage.apVoice=language;if(tab==="Rewards")body();openHelp()}});
document.addEventListener("click",e=>{
 const button=e.target.closest("[data-say],[data-topic],[data-helper]");if(!button)return;
 if(button.dataset.say)return speakTopic(button.dataset.say,button);
 if(button.dataset.topic)return askHelp(helpTopics[button.dataset.topic][0],button.dataset.topic);
 if(button.dataset.helper==="open")return openHelp();
 if(button.dataset.helper==="clear"){chatLog=[];return openHelp()}
 if(button.dataset.helper==="prizes")return askHelp("My prize status");
 if(button.dataset.helper==="wallet")return askHelp("My balance");
 if(!me){close();return auth()}
 navigate(view==="creator"?"Tickets":"Contact");
 if(button.dataset.helper==="team"){
  const question=chatLog.slice().reverse().find(x=>x.user)?.text||"";
  compose("","ArenaPass help");$("#modal [name=message]").value=question;
 }
});
Object.entries({
 booking:"टूर्नामेंट्स में ओपन मैच चुनें। गेम का नाम और यू आई डी लिखें और जॉइन फ्री दबाएँ।",
 funds:"अभी सभी मैच फ्री हैं। कॉइन की नकद कीमत नहीं है। पैसे मत भेजें।",
 room:"माय टूर्नामेंट्स में अपना मैच खोलें। होस्ट के रिलीज़ करने के बाद रूम आई डी और पासवर्ड अलग अलग कॉपी करें।",
 video:"यूट्यूब में वीडियो या चैनल का नाम लिखें। माइक के लिए हिंदी या इंग्लिश चुनें और माइक्रोफ़ोन की अनुमति दें।",
 team:"मैसेज टीम दबाएँ। अपनी समस्या लिखकर सेंड मैसेज दबाएँ। कॉन्टैक्ट में जवाब देखें। पासवर्ड या ओ टी पी न भेजें।",
 login:"साइन इन में ईमेल और पासवर्ड डालें। पहली बार आए हैं तो क्रिएट अकाउंट चुनें। अपना पासवर्ड किसी से शेयर न करें।",
 otp:"इनबॉक्स और स्पैम फ़ोल्डर देखें। सही ईमेल पर नया कोड मँगाएँ। सबसे नया कोड ही इस्तेमाल करें। इसे किसी से शेयर न करें।"
}).forEach(([id,voice])=>helpTopics[id][4]=voice);
