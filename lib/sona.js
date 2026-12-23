"use strict";
// Provider credentials and pagination URLs never go to the browser.
const { randomUUID } = require("node:crypto");
const cache = new Map();
const cursors = new Map();
const ttl = 15 * 60 * 1000;
function cached(key, load) {
  const now = Date.now(), old = cache.get(key);
  if (old && old.until > now) return old.value;
  if (cache.size >= 256) cache.delete(cache.keys().next().value);
  const entry = {until:now + ttl};
  entry.value = load().catch(error => {
    entry.until = Date.now() + 60000;
    throw error;
  });
  cache.set(key, entry);
  return entry.value;
}
async function request(url, headers={}) {
  const r = await fetch(url, {headers, redirect:"error", signal:AbortSignal.timeout(8000)});
  if (!r.ok) throw Error("Feed unavailable");
  return r.json();
}
function yt(path, params) {
  return request("https://www.googleapis.com/youtube/v3/" + path + "?" +
    new URLSearchParams({...params,key:process.env.YOUTUBE_API_KEY}));
}
function ig(path, params) {
  return request("https://graph.instagram.com/v27.0/" + path + "?" +
    new URLSearchParams(params), {Authorization:"Bearer " + process.env.INSTAGRAM_ACCESS_TOKEN});
}
async function youtube(after) {
  const c = await cached("channel",async()=>{
    const {items} = await yt("channels",{forHandle:"CutesySonaFF143",part:"statistics,contentDetails"});
    if (!items?.[0]?.id || !items[0].contentDetails?.relatedPlaylists?.uploads) throw Error("Channel unavailable");
    return items[0];
  });
  const count = c.statistics?.hiddenSubscriberCount ? null : Number(c.statistics?.subscriberCount);
  const playlist = await yt("playlistItems",{
    playlistId:c.contentDetails.relatedPlaylists.uploads,part:"contentDetails",maxResults:50,
    ...(after ? {pageToken:after} : {})
  });
  const ids = [...new Set(playlist.items.map(x=>x.contentDetails?.videoId).filter(id=>/^[\w-]{11}$/.test(id)))];
  const details = ids.length ? (await yt("videos",{
    id:ids.join(","),part:"snippet,status,liveStreamingDetails"
  })).items : [];
  const videos = new Map(details.map(v=>[v.id,v]));
  const items = [];
  for (const id of ids) {
    const v = videos.get(id), s = v?.snippet;
    if (!s || s.channelId !== c.id || v.status?.privacyStatus !== "public" ||
        v.liveStreamingDetails != null || s.liveBroadcastContent !== "none") continue;
    items.push({id,title:s.title,channel:"Cutesy Sona FF",kind:"Video",
      external:v.status.embeddable===false, date:s.publishedAt});
  }
  return {count,items,after:playlist.nextPageToken};
}
function thumbnail(src) {
  try {
    const url = new URL(src);
    if (url.protocol==="https:" && /\.(cdninstagram\.com|fbcdn\.net)$/.test(url.hostname)) return url.href;
  } catch {}
  return "";
}
async function instagram(after) {
  const owner = await cached("instagram-user",async()=>{
    const u=await ig("me",{fields:"user_id,username"});
    if (u.username?.toLowerCase()!=="cutesysonaff" || !/^\d+$/.test(u.user_id||u.id)) throw Error("Wrong profile");
    return String(u.user_id||u.id);
  });
  const response = await ig(owner+"/media",{
    fields:"id,username,media_type,media_product_type,caption,permalink,thumbnail_url,timestamp,children{media_type,thumbnail_url}",
    limit:50,...(after?{after}:{})
  });
  const items=[];
  for (const post of response.data) {
    if (post.username?.toLowerCase()!=="cutesysonaff") continue;
    const video=post.media_type==="VIDEO"?post:post.media_type==="CAROUSEL_ALBUM"?
      post.children?.data?.find(child=>child.media_type==="VIDEO"):null;
    if (!video || !/^https:\/\/www\.instagram\.com\/(?:cutesysonaff\/)?(?:reel|p|tv)\/[\w-]+\/?$/.test(post.permalink)) continue;
    items.push({id:post.id,href:post.permalink,thumb:thumbnail(video.thumbnail_url),
      title:(post.caption||"Cutesy Sona FF").slice(0,180),date:post.timestamp,
      kind:post.media_product_type==="REELS"?"Reel":"Video"});
  }
  return {items,after:response.paging?.next?response.paging.cursors?.after:null};
}
async function page(source, token="") {
  if (!["youtube","instagram"].includes(source)) throw Error("Unknown feed");
  const social = source==="instagram";
  if (!(social?process.env.INSTAGRAM_ACCESS_TOKEN:process.env.YOUTUBE_API_KEY))
    return {items:[],configured:false,next:""};
  const cursor = token && cursors.get(token);
  if (token && (!cursor || cursor.source!==source || cursor.until<Date.now()))
    throw Error("Refresh the feed to continue");
  const after = cursor?.after || "";
  return cached(source+":"+after,async()=>{
    const result=await (social?instagram:youtube)(after);
    let next="";
    if (result.after && result.after!==after) {
      if (cursors.size>=512) cursors.delete(cursors.keys().next().value);
      next=randomUUID();
      cursors.set(next,{source,after:result.after,until:Date.now()+4*ttl});
    }
    return {items:result.items,count:result.count,configured:true,next};
  });
}
module.exports={page};
