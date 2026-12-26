(() => {
  "use strict";
  const $ = (s, root=document) => root.querySelector(s);
  const intro = $("#intro");
  const introAudio = $("#introAudio");
  function leaveIntro(playSound) {
    intro?.classList.add("hidden");
    if (playSound && introAudio) introAudio.play().catch(()=>{});
  }
  $("#enterBtn")?.addEventListener("click",()=>leaveIntro(true));
  $("#skipIntro")?.addEventListener("click",()=>leaveIntro(false));
  // Never trap visitors behind the intro if scripts or media fail.
  window.setTimeout(()=>{if(intro && !intro.classList.contains("hidden")) leaveIntro(false);},12000);

  const photoToggle=$("#photos-toggle"), photoPanel=$("#photos-panel");
  photoToggle?.addEventListener("click",()=>{
    const open=photoPanel.hidden; photoPanel.hidden=!open;
    photoToggle.setAttribute("aria-expanded",String(open));
    if(open) photoPanel.scrollIntoView({behavior:"smooth",block:"nearest"});
  });

  const messages=[
    "REAL MUSIC. REAL VIBES. NO LIMITS.",
    "BUILT FROM THE UNDERGROUND. MADE TO BE HEARD.",
    "NO SHORTCUTS. JUST SOUND, VISION AND CULTURE.",
    "THE EMPIRE DOES NOT FOLLOW THE NOISE. IT MAKES ITS OWN.",
    "EVERY TRACK HAS A STORY. EVERY FRAME HAS A MOMENT.",
    "STAY ORIGINAL. KEEP THE FREQUENCY ALIVE.",
    "FROM THE SHADOWS TO THE SPOTLIGHT — THE SOUND GOES ON."
  ];
  let signalIndex=Math.floor(Date.now()/86400000)%messages.length;
  const quote=$("#empire-quote"), feedback=$("#signal-feedback");
  function showSignal(){if(quote)quote.textContent=messages[signalIndex];}
  $("#signal-next")?.addEventListener("click",()=>{signalIndex=(signalIndex+1)%messages.length;showSignal();if(feedback)feedback.textContent="Signal changed.";});
  $("#signal-copy")?.addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(quote?.textContent||"");if(feedback)feedback.textContent="Message copied.";}
    catch(e){if(feedback)feedback.textContent="Copy is unavailable in this browser.";}
  });
  showSignal();

  function showEmpty(id,msg){const el=document.getElementById(id);if(el)el.textContent=msg;}
  function create(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
  let photoItems=[],photoIndex=0;
  function openPhoto(index){
    if(!photoItems.length)return;photoIndex=(index+photoItems.length)%photoItems.length;
    let viewer=$("#photo-viewer");
    if(!viewer){
      viewer=create("div","photo-viewer");viewer.id="photo-viewer";
      const box=create("div","photo-viewer-box");
      const close=create("button","photo-close","×");close.type="button";
      const img=create("img","photo-large");img.alt="Empire photo";
      const title=create("p","photo-title");
      const prev=create("button","photo-prev","‹");prev.type="button";
      const next=create("button","photo-next","›");next.type="button";
      const download=create("a","photo-download","DOWNLOAD PHOTO");download.download="photo.jpg";
      box.append(close,img,prev,next,title,download);viewer.append(box);document.body.append(viewer);
      close.addEventListener("click",()=>viewer.classList.remove("open"));
      prev.addEventListener("click",()=>openPhoto(photoIndex-1));next.addEventListener("click",()=>openPhoto(photoIndex+1));
      viewer.addEventListener("click",e=>{if(e.target===viewer)viewer.classList.remove("open");});
    }
    const p=photoItems[photoIndex];$(".photo-large",viewer).src=p.url;
    $(".photo-title",viewer).textContent=(p.title||"Photo")+" · "+(photoIndex+1)+" / "+photoItems.length;
    const dl=$(".photo-download",viewer);dl.href=p.url;dl.download=(p.title||"photo").replace(/[^a-z0-9-_]/gi,"_")+".jpg";
    viewer.classList.add("open");
  }
  function renderPhotos(items){
    const root=$("#public-photos");if(!root)return;root.replaceChildren();
    if(!items.length){root.textContent="Photos will appear here when published.";return;}
    const groups=new Map();
    items.forEach(p=>{let folder=(p.folder||"Photos").trim()||"Photos";if(folder==="Gallery")folder="Photos";if(!groups.has(folder))groups.set(folder,[]);groups.get(folder).push(p);});
    [...groups.entries()].sort((a,b)=>a[0].localeCompare(b[0])).forEach(([folder,photos])=>{
      const section=create("section","photo-folder"),toggle=create("button","folder-toggle"),label=create("span",null,"📁 "+folder),count=create("small",null,photos.length+" PHOTOS"),arrow=create("b",null,"＋"),grid=create("div","photo-folder-grid");
      toggle.type="button";toggle.setAttribute("aria-expanded","false");toggle.append(label,count,arrow);grid.hidden=true;
      toggle.addEventListener("click",()=>{const open=grid.hidden;grid.hidden=!open;toggle.setAttribute("aria-expanded",String(open));arrow.textContent=open?"−":"＋";});
      photos.forEach(p=>{const card=create("article","photo-card"),img=create("img");img.src=p.url;img.alt=p.title||"Photo";img.loading="lazy";img.addEventListener("click",()=>{photoItems=photos;openPhoto(photos.indexOf(p));});card.append(img,create("p",null,p.title||"Photo"));grid.append(card);});
      section.append(toggle,grid);root.append(section);
    });
  }
  function renderVideos(id,items,emptyText){
    const root=$("#"+id);if(!root)return;root.replaceChildren();
    if(!items.length){root.textContent=emptyText;return;}
    items.forEach(item=>{const card=create("article","public-media-card"),title=create("h3",null,item.title||"Untitled"),video=create("video");video.controls=true;video.preload="metadata";video.playsInline=true;video.src=item.url;card.append(title,video);root.append(card);});
  }
  function renderSongs(items){
    const root=$("#public-audio");if(!root)return;root.replaceChildren();
    if(!items.length){root.textContent="New music coming soon.";return;}
    const shell=create("div","premium-player"),cover=create("div","player-cover"),meta=create("div","player-meta"),eyebrow=create("small",null,"NOW PLAYING"),now=create("strong",null,"Choose a track"),player=create("audio");cover.innerHTML="<span>♬</span><small>UNDERGROUND EMPIRE</small>";meta.append(eyebrow,now);
    const seek=create("input","player-seek");seek.type="range";seek.min="0";seek.max="1000";seek.value="0";seek.setAttribute("aria-label","Song progress");
    const times=create("div","player-times"),elapsed=create("span",null,"0:00"),duration=create("span",null,"0:00");times.append(elapsed,duration);
    const controls=create("div","player-controls"),prev=create("button",null,"|◀"),play=create("button","player-main-play","▶"),next=create("button",null,"▶|");[prev,play,next].forEach(b=>b.type="button");controls.append(prev,play,next);
    const playlist=create("div","empire-playlist"),heading=create("button","playlist-heading"),label=create("span",null,"♛ EMPIRE PLAYLIST"),count=create("small",null,items.length+" TRACKS"),arrow=create("b",null,"＋"),list=create("div","song-list");heading.type="button";heading.setAttribute("aria-expanded","false");heading.append(label,count,arrow);list.hidden=true;heading.addEventListener("click",()=>{list.hidden=!list.hidden;heading.setAttribute("aria-expanded",String(!list.hidden));arrow.textContent=list.hidden?"＋":"−";});
    let current=-1;const fmt=t=>Number.isFinite(t)?Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0"):"0:00";
    function sync(){list.querySelectorAll(".song-row").forEach((r,i)=>{r.classList.toggle("active",i===current);$(".song-play",r).textContent=i===current&&!player.paused?"Ⅱ":"▶";});}
    function playSong(i){current=(i+items.length)%items.length;player.src=items[current].url;now.textContent=items[current].title||"Untitled";player.play().catch(()=>{});sync();}
    items.forEach((item,i)=>{const row=create("div","song-row"),b=create("button","song-play","▶");b.type="button";b.addEventListener("click",()=>playSong(i));row.append(b,create("span",null,item.title||"Untitled"));list.append(row);});
    play.addEventListener("click",()=>{if(current<0){playSong(0);return;}if(player.paused)player.play().catch(()=>{});else player.pause();});
    prev.addEventListener("click",()=>playSong(current<=0?items.length-1:current-1));next.addEventListener("click",()=>playSong(current<0?0:(current+1)%items.length));
    player.addEventListener("ended",()=>playSong((current+1)%items.length));player.addEventListener("play",()=>{play.textContent="Ⅱ";sync();});player.addEventListener("pause",()=>{play.textContent="▶";sync();});
    player.addEventListener("loadedmetadata",()=>duration.textContent=fmt(player.duration));player.addEventListener("timeupdate",()=>{elapsed.textContent=fmt(player.currentTime);if(player.duration>0)seek.value=String(Math.round(player.currentTime/player.duration*1000));});
    seek.addEventListener("input",()=>{if(player.duration>0)player.currentTime=Number(seek.value)/1000*player.duration;});
    playlist.append(heading,list);shell.append(cover,meta,seek,times,controls,playlist,player);root.append(shell);
  }

  // Core page is plain HTML/CSS and remains visible even if Firebase is unavailable.
  async function loadFirebaseMedia(){
    try{
      const [{initializeApp,getApps},{getFirestore,collection,getDocs,query,where,doc,getDoc},{firebaseConfig}]=await Promise.all([
        import("https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js"),
        import("./firebase-config.js")
      ]);
      const app=getApps().find(a=>a.name==="[DEFAULT]")||initializeApp(firebaseConfig);
      const db=getFirestore(app);
      const snap=await getDocs(query(collection(db,"media"),where("status","==","published")));
      const items=snap.docs.map(d=>({id:d.id,...d.data()}));
      renderSongs(items.filter(x=>x.kind==="audio"));
      renderVideos("public-shorts",items.filter(x=>x.kind==="short"),"New shorts coming soon.");
      renderVideos("public-videos",items.filter(x=>x.kind==="video"),"Official videos coming soon.");
      renderPhotos(items.filter(x=>x.kind==="photo"));
      try{
        const home=await getDoc(doc(db,"siteContent","homepage"));
        if(home.exists()){
          const data=home.data();
          if(Array.isArray(data.signalMessages)&&data.signalMessages.length){messages.splice(0,messages.length,...data.signalMessages);signalIndex=Math.floor(Date.now()/86400000)%messages.length;showSignal();}
          const coming=$("#upcoming p:not(.eyebrow)"),about=$("#about p:not(.eyebrow)");
          if(coming&&typeof data.comingSoonText==="string")coming.textContent=data.comingSoonText;
          if(about&&typeof data.aboutText==="string")about.textContent=data.aboutText;
        }
      }catch(e){console.warn("Homepage settings unavailable",e);}
    }catch(error){
      console.warn("Published media could not load; static homepage remains available.",error);
      showEmpty("public-audio","Music library is temporarily unavailable.");
      showEmpty("public-shorts","Shorts library is temporarily unavailable.");
      showEmpty("public-videos","Video library is temporarily unavailable.");
      showEmpty("public-photos","Photo library is temporarily unavailable.");
    }
  }
  loadFirebaseMedia();
})();