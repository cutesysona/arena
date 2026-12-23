function launchBanner(feed={},stats={}){
 const yt='https://www.youtube.com/@CutesySonaFF143';
 const n=Number.isFinite(feed.count)?feed.count:null;
 const clean=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const cards=(feed.videos||[]).map(v=>`<a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${v.id}"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg"><span>${clean(v.title)}</span></a>`).join('');
 return `<section class="launch61"><div class="goal61"><div><small>CUTESY SONA FF &nbsp; / &nbsp; YOUTUBE</small><h2>Road to 100K</h2>
 <div class="links61"><a href="${yt}" target="_blank" rel="noopener">Visit channel ↗</a><a href="${yt}/shorts" target="_blank" rel="noopener">Shorts ↗</a><a href="${yt}/videos" target="_blank" rel="noopener">Full videos ↗</a><a href="https://www.instagram.com/cutesysonaff/?hl=en" target="_blank" rel="noopener">Instagram ↗</a></div>
 </div><div><strong>${n===null?'Goal · 1,00,000 subscribers':n.toLocaleString('en-IN')+' / 1,00,000 subscribers'}</strong>
 <progress aria-label="YouTube subscribers" max="100000" ${n===null?'hidden':'value="'+Math.min(n,100000)+'"'}></progress>
 <small>${n===null?'Current count unavailable · Check YouTube':(feed.stale?'Last known':'Public count')+' · '+new Date(feed.asOf).toLocaleDateString('en-IN')}</small>
 <p>At 100K we plan a ₹10,000 community giveaway. Total prize pool. <a style="color:inherit;text-decoration:underline" href="/giveaway">Giveaway details</a>. No subscription or purchase required.</p>
 <button type="button" data-listen61>♫ Listen in Hindi</button><span role="status"></span></div></div>
 <div class="stats61"><b>Free entry</b><span>${stats.total} players</span><span>${stats.online} online now</span><span>${stats.active} active in 30 days</span></div></section>${cards?'<h3>Latest from Cutesy Sona FF</h3><div class="clips61">'+cards+'</div>':''}`
}
if(typeof module!=='undefined')module.exports=launchBanner;
else document.addEventListener('click',e=>{
 const b=e.target.closest('[data-listen61]');if(!b)return;
 const msg=b.nextElementSibling;
 msg.textContent=' Ek lakh par kul das hazaar rupaye ka giveaway plan hai. Rules baad mein aayenge. Subscribe karna zaroori nahi hai.';
 if(!window.speechSynthesis)return;
 speechSynthesis.cancel();
 if(b.dataset.on){delete b.dataset.on;b.textContent='♫ Listen in Hindi';return}
 const say=new SpeechSynthesisUtterance('क्यूटसी सोना एफ एफ का लक्ष्य है एक लाख सब्सक्राइबर। यहाँ शॉर्ट्स और पूरे वीडियो देखें। एक लाख पर कुल दस हज़ार रुपये का गिवअवे प्लान है। नियम बाद में आएँगे। हिस्सा लेने के लिए सब्सक्राइब करना या पैसे देना ज़रूरी नहीं है।');
 say.lang='hi-IN';say.rate=.94;b.dataset.on='1';b.textContent='Stop audio';
 say.onend=say.onerror=()=>{delete b.dataset.on;b.textContent='♫ Listen in Hindi'};speechSynthesis.speak(say)
});
function revenue61(){
 const r=data.adReport;if(!r)return '';
 return panel('Google AdSense · cutesysona.shop',line('Estimated earnings',r.start?E(r.start+' – '+r.date)+(r.stale?' · last available':'')+' · payout may differ':E(r.status),Number.isFinite(r.amount)?tag('₹'+r.amount.toFixed(2)):'')+'<a class="btn soft" href="https://www.google.com/adsense/" target="_blank" rel="noopener">Open AdSense ↗</a>')
}
function upcoming61(){
 const n=data.finance.points;
 return head(tab==='Withdrawals'?'Payments':tab,'Upcoming features · Wait for it')+revenue61()+
 panel('Free community',line(n+' coins','Points only. No cash value or withdrawals.',me&&['creator','member'].includes(me.role)?go('My rewards','Rewards'):'')+meter('Community goal · active in 30 days',data.community.active,10000)+hint('At 10,000 active players the owner will review payouts. Proposed minimum ₹1,000. No automatic activation or guaranteed conversion.'))+
 panel('Coming later',['Add funds','Withdrawals','Coin conversion','Paid tournaments','VIP passes','Memberships & Superchat','Paid promotions'].map(t=>line(t,'Upcoming feature','<button class="btn" disabled>Wait for it</button>')).join(''))
}
