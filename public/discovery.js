// Public discovery, no Google account sharing.
let ytMode = "Latest",
  ytQuery = "",
  ytItems = [],
  ytNext = "",
  ytMessage = "",
  ytLoaded = false,
  ytBusy = false,
  ytVersion = 0;
const sonaYT="https://www.youtube.com/@CutesySonaFF143", sonaIG="https://www.instagram.com/cutesysonaff/";
let instaItems=[], instaNext="", instaMessage="", instaBusy=false;
function socialLink(href,label,cls="plain"){
 return `<a class="${cls}" href="${E(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}
function youtubePage(){
 return `<div class="sona-cover">
 <div><small>YOUTUBE &nbsp; / &nbsp; @CutesySonaFF143</small><h1>Cutesy Sona FF</h1><p>Videos, Shorts and Instagram Reels</p></div>
 <div class="links61">${socialLink(sonaYT,"YouTube channel","")}${socialLink(sonaIG+"?hl=en","Instagram","")}</div></div>
 <div class="ytbar sona-bar"><div class="row wrap">${["Latest","YouTube","Instagram"].map(m=>btn(m,"ytmode",m,"btn "+(m===ytMode?"primary":""))).join("")}</div>`+
    '<form id="yt-search" class="row" autocomplete="off"><input name="q" aria-label="Search videos" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="ytMatches" placeholder="Search loaded videos and Reels" value="' +
    E(ytQuery) +
    '" maxlength="100"><button class="btn primary" aria-label="Search">' +
    i("search") +
    'Search</button><select id="micLanguage" aria-label="Voice search language"><option value="hi-IN">हिंदी</option><option value="en-IN" '+(localStorage.apMic==="en-IN"?"selected":"")+'>EN</option></select><button type="button" aria-label="Voice search" title="Voice search" data-a="speak" class="circle"> <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/></svg></button><div id="ytMatches" role="listbox" hidden></div></form><div id="voiceState" hidden role="status"></div></div>' +
    '<div id="ytResults">' +
    ytContent() +
    "</div>";
}
function ytCard(v) {
  return (
    '<button class="card ytcard" data-a="video" data-key="' +
    E(v.id) +
    '"><span class="shot"><img alt="" loading="lazy" src="' +
    (v.sample
      ? "/media/yt-" + E(v.id) + ".webp"
      : "https://i.ytimg.com/vi/" + E(v.id) + "/hqdefault.jpg") +
    '"><span class="play">' +
    i("play") +
    "</span>" +
    (v.kind === "Shorts"
      ? tag("Shorts")
      : v.kind === "Live"
        ? '<span class="live">LIVE</span>'
        : "") +
    '</span><div class="pad"><h3>' +
    E(v.title) +
    "</h3><p>" +
    E(v.channel) +
    (seenVideo(v.id) ? " · Seen" : "") +
    "</p></div></button>"
  );
}
function ytContent() {
  if (ytMode === "History")
    return me
      ? panel(
          "Opened on ArenaPass",
          hint(
            "Private to your account. Records videos opened here in the last 30 days; no YouTube account history is accessed.",
          ) +
            "<br>" +
            btn("Clear history", "clearHistory") +
            "<br><br>" +
            grid(
              data.finance.history
                .map((x) =>
                  ytCard({
                    id: x.video,
                    title:
                      data.posts
                        .concat(data.config.videos, data.streams)
                        .find((v) => v.video === x.video)?.title ||
                      ytItems.find((v) => v.id === x.video)?.title ||
                      "Video " + x.video,
                    channel: date(x.time),
                    kind: "Video",
                  }),
                )
                .join("") || empty("No viewing history yet."),
            ),
        )
      : empty("Sign in to keep your private history.");
  const term=ytQuery.toLowerCase();
  const matches=v=>!term || [v.title,v.channel,v.kind].join(" ").toLowerCase().includes(term);
  const yt=ytItems.filter(matches), ig=instaItems.filter(matches);
  const ytBlock=videos=>grid(videos.map(v=>v.external
    ? socialLink("https://www.youtube.com/watch?v="+v.id,'<span class="shot"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/'+E(v.id)+'/hqdefault.jpg"></span><div class="pad"><h3>'+E(v.title)+'</h3>Watch on YouTube</div>',"card ytcard")
    : ytCard(v)).join(""));
  const reels=ig.map(v=>`<a class="sona-reel" href="${E(v.href)}" target="_blank" rel="noopener noreferrer">
   <span class="sona-image">${v.thumb?'<img src="'+E(v.thumb)+'" referrerpolicy="no-referrer" loading="lazy" alt="">':""}
   <span class="play">${i("play")}</span><b>${E(v.kind)} ↗</b></span>
   <strong>${E(v.title)}</strong><small>@cutesysonaff</small></a>`).join("");
  const more=(busy,next,action)=>next?'<div class="sona-more">'+btn(busy?"Loading…":"Load more",action,"","btn soft")+'</div>':"";
  const instagram=`<section class="sona-instagram"><div class="between wrap"><h2>Instagram Reels & videos</h2>${socialLink(sonaIG+"reels/","All Reels")}</div>
  ${reels?'<div class="sona-tiles '+(ytMode==="Latest"?"strip":"")+'">'+reels+'</div>':
    instaBusy?'<p>Loading Instagram…</p>':term?empty("No matching Instagram videos loaded."):
    '<div class="sona-promo"><div><b>@cutesysonaff</b><p>Watch Sona’s latest Reels on Instagram.</p></div>'+socialLink(sonaIG+"reels/","Watch Reels","btn soft")+'</div>'}
  ${instaMessage?hint(E(instaMessage)):""}${more(instaBusy,instaNext,"igmore")}</section>`;
  const mixed=ytMode==="Latest";
  const youtube=`<div class="between wrap sona-title"><h2>Videos & Shorts</h2>${socialLink(sonaYT+"/shorts","YouTube Shorts")}</div>
   ${yt.length?ytBlock(mixed?yt.slice(0,3):yt):ytBusy?empty("Loading Sona’s videos…"):
     term?empty("No matches in the loaded uploads."):empty(socialLink(sonaYT+"/videos","Watch Sona’s videos on YouTube"))}
   ${ytMessage?hint(E(ytMessage)):""}${mixed?instagram:""}
   ${mixed&&yt.length>3?ytBlock(yt.slice(3)):""}${more(ytBusy,ytNext,"ytmore")}`;
  return (term?'<p class="row wrap">Results for “'+E(ytQuery)+'” '+btn("Clear","ytclear","","plain")+'</p>':"")+
    (ytMode==="Instagram"?instagram:youtube);
}
function paintYT(){
  if(tab==="YouTube" && $("#ytResults")){
    $("#ytResults").innerHTML=ytContent();
    icons();
  }
}
function loadYT(more=false){
  if(ytMode==="History")return paintYT();
  if(more)return loadSona("youtube",true,ytVersion);
  const version=++ytVersion;
  ytLoaded=true;
  ytBusy=instaBusy=false;
  ytItems=[];instaItems=[];ytNext=instaNext=ytMessage=instaMessage="";
  return Promise.all(["youtube","instagram"].map(source=>loadSona(source,false,version)));
}
async function loadSona(source,more,version){
  const ig=source==="instagram";
  if(ig?instaBusy:ytBusy)return;
  if(ig)instaBusy=true;else ytBusy=true;
  paintYT();
  try{
    const r=await fetch("/api/app",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({action:"discover",mode:"Sona",source,token:more?(ig?instaNext:ytNext):""})});
    const d=await r.json();
    if(version!==ytVersion)return;
    if(!r.ok || d.error || !Array.isArray(d.items))throw Error();
    const previous=more?(ig?instaItems:ytItems):[];
    const unique=[...new Map([...previous,...d.items].map(v=>[v.id,v])).values()];
    if(ig){instaItems=unique;instaNext=d.next;instaMessage=""}
    else{ytItems=unique;ytNext=d.next;ytMessage="";rememberVideos(ytItems)}
  }catch{
    if(version===ytVersion){
      if(ig)instaMessage="Instagram previews are unavailable. Open All Reels above.";
      else ytMessage="YouTube previews are unavailable. Open the channel above.";
    }
  }finally{
    if(version===ytVersion){
      if(ig)instaBusy=false;else ytBusy=false;
      paintYT();
    }
  }
}
async function openYT(id) {
  if (!/^[\w-]{11}$/.test(id || "")) return toast("Video unavailable");
  if (me)
    try {
      await api("history", { video: id });
    } catch (e) {
      toast(e.message);
    }
  if (tab==="YouTube") return showVideo(id);
  if (
    (ytMode === "Shorts" && tab === "YouTube") ||
    data.posts
      .concat(data.config.videos)
      .some((x) => x.video === id && x.kind === "Shorts")
  )
    return shortView(id);
  showVideo(id);
}
