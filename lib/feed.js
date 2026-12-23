const env=process.env;
async function json(url,opts={}){
 const response=await fetch(url,{...opts,signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('Provider unavailable');
 return response.json()
}
function cached(load){
 let value,until=0,loading=false;
 return ()=>{
  if(!loading&&Date.now()>=until){
   loading=true;
   load().then(v=>{value={...v,asOf:Date.now()};until=Date.now()+900000})
    .catch(()=>{value=value?.asOf?{...value,stale:true}:{status:'Unavailable'};until=Date.now()+60000})
    .finally(()=>{loading=false})
  }
  return value||{status:'Loading'}
 }
}
const channel=cached(async()=>{
 if(!env.YOUTUBE_API_KEY)return {status:'Channel links'};
 const yt=(path,params)=>json('https://www.googleapis.com/youtube/v3/'+path+'?'+new URLSearchParams({...params,key:env.YOUTUBE_API_KEY}));
 const [c]=(await yt('channels',{part:'statistics,contentDetails',forHandle:'CutesySonaFF143'})).items;
 const count=c.statistics.hiddenSubscriberCount?null:Number(c.statistics.subscriberCount);
 const list=await yt('playlistItems',{playlistId:c.contentDetails.relatedPlaylists.uploads,part:'snippet',maxResults:15});
 const videos=list.items.map(x=>({id:x.snippet.resourceId.videoId,title:x.snippet.title})).filter(v=>/^[\w-]{11}$/.test(v.id)).slice(0,6);
 return {count,videos}
});
const report=cached(async()=>{
 const {ADSENSE_OAUTH_ID:client_id,ADSENSE_OAUTH_SECRET:client_secret,ADSENSE_REFRESH_TOKEN:refresh_token,ADSENSE_CLIENT}=env;
 if(!client_id||!client_secret||!refresh_token||!/^ca-pub-\d{16}$/.test(ADSENSE_CLIENT))return {status:'Connect AdSense reporting in Render'};
 const {access_token}=await json('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id,client_secret,refresh_token,grant_type:'refresh_token'})});
 if(!access_token)throw Error();
 const date=new Date().toISOString().slice(0,10),start=env.ADSENSE_REPORT_START||date.slice(0,4)+'-01-01';
 const query=new URLSearchParams({metrics:'ESTIMATED_EARNINGS',dateRange:'CUSTOM',currencyCode:'INR',filters:'OWNED_SITE_DOMAIN_NAME==cutesysona.shop'});
 for(const [k,d] of Object.entries({startDate:start,endDate:date}))['year','month','day'].forEach((v,i)=>query.set(k+'.'+v,String(+d.split('-')[i])));
 const data=await json('https://adsense.googleapis.com/v2/accounts/'+ADSENSE_CLIENT.slice(3)+'/reports:generate?'+query,{headers:{Authorization:'Bearer '+access_token}});
 const result=data.totals?.cells?.[0]?.value??data.rows?.[0]?.cells?.[0]?.value;
 if(!result||!Number.isFinite(+result))return {status:'No report data'};
 return {amount:+result,start,date}
});
module.exports={report,channel};
