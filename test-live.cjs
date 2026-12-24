const assert=require('node:assert/strict');
const live=require('./lib/live-check');
const user={id:'A',role:'creator',channel:'https://www.youtube.com/@channel'};
let ends=false;
const video='ABCDEFGHIJK';
process.env.YOUTUBE_API_KEY='mock';
global.fetch=async url=>{
 const q=new URL(url);
 if(q.pathname.endsWith('channels'))return Response.json({items:[{id:'approved'}]});
 return Response.json({items:q.searchParams.get('id').split(',').map(id=>({
  id,status:{privacyStatus:id==='private0000'?'private':'public',embeddable:id!=='noembed0000'},
  snippet:{channelId:'approved',liveBroadcastContent:id==='scheduled00'?'upcoming':'live'},
  liveStreamingDetails:{actualStartTime:id==='upload00000'?undefined:'start',actualEndTime:ends||id==='replay00000'?'end':undefined}
 }))})
};
(async()=>{
 await assert.rejects(live.publish({...user,role:'member'},video));
 for(const id of ['scheduled00','upload00000','replay00000','private0000','noembed0000'])await assert.rejects(live.publish({...user,id},id));
 await assert.rejects(live.publish({...user,id:'B',channel:'https://www.youtube.com/channel/other'},video),/approved YouTube channel/);
 await live.publish(user,video);
 assert(live.current(video));
 ends=true;
 assert.deepEqual(await live.refresh([{liveChecked:true,video}]),[video]);
 assert(!live.current(video));
 console.log('PASS live status, channel, access, embedding and replay checks with mocked YouTube');
})().catch(e=>{console.error(e);process.exitCode=1});
