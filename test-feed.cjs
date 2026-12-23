const assert=require('node:assert/strict');
Object.assign(process.env,{ADSENSE_CLIENT:'ca-pub-4452420538906749',ADSENSE_OAUTH_ID:'mock',ADSENSE_OAUTH_SECRET:'mock',ADSENSE_REFRESH_TOKEN:'mock',YOUTUBE_API_KEY:'mock'});
const feed=require('./lib/feed');
let calls=0;
global.fetch=async url=>{
 calls++;
 const u=new URL(url);
 if(u.hostname==='oauth2.googleapis.com')return Response.json({access_token:'mock'});
 if(u.hostname==='adsense.googleapis.com'){
  assert.equal(u.searchParams.get('metrics'),'ESTIMATED_EARNINGS');
  assert.equal(u.searchParams.get('filters'),'OWNED_SITE_DOMAIN_NAME==cutesysona.shop');
  return Response.json({totals:{cells:[{value:'45.63'}]}})
 }
 if(u.pathname.endsWith('channels'))return Response.json({items:[{id:'UC1',statistics:{subscriberCount:'8900'},contentDetails:{relatedPlaylists:{uploads:'UU1'}}}]});
 if(u.pathname.endsWith('playlistItems'))return Response.json({items:['abcdefghijk','livevideo11','pastvideo11','otheruser11','futurevid11','privateid11'].map(videoId=>({contentDetails:{videoId}}))});
 if(u.pathname.endsWith('videos'))return Response.json({items:u.searchParams.get('id').split(',').map((id,i)=>({
 id,snippet:{title:'<script>',channelId:i===3?'UC2':'UC1',liveBroadcastContent:i===1?'live':i===4?'upcoming':'none'},
 status:{privacyStatus:i===5?'private':'public'},liveStreamingDetails:i===2?{actualEndTime:'2026'}:undefined
 }))});
 throw Error('unexpected provider');
};
feed.channel();feed.report();
setTimeout(()=>{
 assert.equal(feed.report().amount,45.63);assert.equal(feed.channel().count,8900);
 const html=require('./public/launch')(feed.channel(),{total:2,online:1,active:1});
 assert(!html.includes('<script>'));assert(html.includes('value="8900"'));assert.equal(calls,5);assert.deepEqual(feed.channel().videos.map(v=>v.id),["abcdefghijk"]);
 console.log('Mock AdSense, YouTube, escaping and cache passed');
},60)

async function checkInstagram(){
 const {page}=require("./lib/sona");
 delete process.env.INSTAGRAM_ACCESS_TOKEN;
 assert.equal((await page("instagram")).configured,false);
 process.env.INSTAGRAM_ACCESS_TOKEN="fake-credential";
 global.fetch=async(url,options)=>{
   const u=new URL(url);
   assert.equal(u.hostname,"graph.instagram.com");
   assert.equal(options.headers.Authorization,"Bearer fake-credential");
   if(u.pathname.endsWith("/me"))return Response.json({username:"cutesysonaff",user_id:"123"});
   assert(u.pathname.endsWith("/123/media"));
   if(u.searchParams.has("after")){
     assert.equal(u.searchParams.get("after"),"private-cursor");
     return Response.json({data:[]});
   }
   const reel={username:"cutesysonaff",id:"01",permalink:"https://www.instagram.com/reel/ABC123/",media_type:"VIDEO",thumbnail_url:"https://images.cdninstagram.com/1.jpg"};
   return Response.json({data:[reel,{...reel,id:"02",media_type:"IMAGE"},
     {...reel,id:"03",username:"other"},{...reel,id:"04",permalink:"https://example.com/"},
     {...reel,id:"05",media_type:"CAROUSEL_ALBUM",children:{data:[{media_type:"VIDEO"}]}}],
     paging:{next:"secret-url",cursors:{after:"private-cursor"}}});
 };
 const result=await page("instagram");
 assert.deepEqual(result.items.map(x=>x.id),["01","05"]);
 assert(!/private-cursor|secret-url|fake-credential/.test(JSON.stringify(result)));
 assert.equal((await page("instagram",result.next)).items.length,0);
 await assert.rejects(page("youtube",result.next));
 console.log("PASS Instagram account, video selection, carousel, links and pagination");
}
setTimeout(()=>checkInstagram().catch(e=>{console.error(e);process.exitCode=1}),100);
