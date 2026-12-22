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
 if(u.pathname.endsWith('channels'))return Response.json({items:[{statistics:{subscriberCount:'8900'},contentDetails:{relatedPlaylists:{uploads:'UU1'}}}]});
 return Response.json({items:[{snippet:{title:'<script>',resourceId:{videoId:'abcdefghijk'}}}]});
};
feed.channel();feed.report();
setTimeout(()=>{
 assert.equal(feed.report().amount,45.63);assert.equal(feed.channel().count,8900);
 const html=require('./public/launch')(feed.channel(),{total:2,online:1,active:1});
 assert(!html.includes('<script>'));assert(html.includes('value="8900"'));assert.equal(calls,4);
 console.log('Mock AdSense, YouTube, escaping and cache passed');
},60)
