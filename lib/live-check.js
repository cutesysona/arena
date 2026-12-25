// Only positive, recent YouTube responses authorize a listing. Batch active IDs.
const verified=new Map(), attempts=new Map();
async function lookup(ids){
 const key=process.env.YOUTUBE_API_KEY;
 if(!key)throw Error("Live verification needs YOUTUBE_API_KEY in Render.");
 try{
  const q=new URLSearchParams({part:"snippet,status,liveStreamingDetails",id:ids.join(","),key});
  const res=await fetch("https://www.googleapis.com/youtube/v3/videos?"+q,{signal:AbortSignal.timeout(4500)});
  if(!res.ok)throw Error();
  const {items}=await res.json();
  const active=new Set(items.filter(v=>v.status?.privacyStatus==="public"&&v.status.embeddable===true&&
   v.snippet?.liveBroadcastContent==="live"&&v.liveStreamingDetails?.actualStartTime&&!v.liveStreamingDetails.actualEndTime).map(v=>v.id));
  for(const id of ids)if(active.has(id))verified.set(id,Date.now());else verified.delete(id);
  return items;
 }catch{throw Error("YouTube could not verify this stream. Check API access or try later.")}
}
async function publish(user,id){
 if(!user||user.disabled||!["creator","owner"].includes(user.role))throw Error("Approved creators only.");
 if(Date.now()-attempts.get(user.id)<15000)throw Error("Wait 15 seconds before trying again.");
 attempts.set(user.id,Date.now());
 const [video]=await lookup([id]);
 if(!current(id))throw Error("Start a public, embeddable YouTube Live first. Replays, uploads and scheduled links are not accepted.");
 if(user.role==="creator"){
  const channel=String(user.channel||"").match(/^https:\/\/(?:www\.)?youtube\.com\/(?:channel\/([^/?#]+)|@([^/?#]+))/);
  if(!channel)throw Error("Ask the owner to check your approved channel link.");
  let expected=channel[1];
  if(!expected){
   try{
    const q=new URLSearchParams({part:"id",forHandle:decodeURIComponent(channel[2]),key:process.env.YOUTUBE_API_KEY});
    const r=await fetch("https://www.googleapis.com/youtube/v3/channels?"+q,{signal:AbortSignal.timeout(4500)});
    if(!r.ok)throw Error();
    expected=(await r.json()).items[0].id;
   }catch{throw Error("Could not verify the approved YouTube channel. Please check the handle.")}
  }
  if(!expected||expected!==video.snippet.channelId)throw Error("Use the live link from your approved YouTube channel.");
 }
}
function current(id){return Date.now()-verified.get(id)<75000}
async function refresh(streams){
 const ids=[...new Set(streams.filter(x=>x.liveChecked).map(x=>x.video))];
 for(const id of verified.keys())if(!ids.includes(id))verified.delete(id);
 for(let i=0;i<ids.length;i+=50)await lookup(ids.slice(i,i+50));
 return ids.filter(id=>!current(id));
}
module.exports={publish,current,refresh};
