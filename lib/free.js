const F=require('./finance');
const enabled=true;
const blocked=new Set('fundRequest fundReview depositReview topup checkOrder tip membership promo campaign exposure impression campaignDecision plan withdraw payout decision bonus demoCredit revenue redeem settle receipt cashback proof pass monetization'.split(' '));
const player=u=>u&&!u.disabled&&['member','creator'].includes(u.role);
const day=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
const due=u=>player(u)&&!u.days?.includes(day());
function guard(s,b,check){
 check(!blocked.has(b.action)&&!(b.action==='create'&&(b.entry==='Paid'||Number(b.fee)>0))&&!s.rooms.some(r=>r.fee&&r.id===b.id),'Upcoming features · Free tournaments and coins only');
 if(b.action==='report')check(!b.file,'Free results use attendance and winning slot only');
}
function matches(s,u){return s.rooms.filter(r=>!r.fee&&r.verified&&r.status==='Completed'&&r.winner&&r.players.some(p=>p.user===u.id&&p.played&&!p.dq)).length}
function qualify(s,u,id){
 if(player(u)&&u.ref&&u.ref!==u.id&&new Set(u.days).size>=30&&matches(s,u)>=10&&s.users.some(v=>v.id===u.ref&&!v.disabled))
 F.reward(s,u.ref,50,'Referral · 30 active days and 10 matches','ref:'+u.id,id)
}
function visit(s,u,id){
 if(!due(u))return;
 (u.days??=[]).push(day());
 F.after({action:'checkin'},s,u,id);
 qualify(s,u,id)
}
function stats(s,online){
 const all=s.users.filter(player),cut=Date.parse(day())-29*86400000;
 return {total:all.length,online:all.filter(online).length,active:all.filter(u=>u.days?.some(d=>Date.parse(d)>=cut)).length}
}
module.exports={enabled,guard,due,visit,stats,matches,qualify};
