import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getFirestore, collection, getDocs, query, where, doc, getDoc } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

(() => {
  const intro = document.getElementById("intro");
  const audioIntro = document.getElementById("introAudio");
  document.getElementById("enterBtn")?.addEventListener("click", () => {
    intro?.classList.add("hidden");
    audioIntro?.play().catch(() => {});
  });

  const photosToggle = document.getElementById("photos-toggle");
  const photosPanel = document.getElementById("photos-panel");
  photosToggle?.addEventListener("click", () => {
    if (!photosPanel) return;
    const opening = photosPanel.hidden;
    photosPanel.hidden = !opening;
    photosToggle.setAttribute("aria-expanded", String(opening));
    const arrow = photosToggle.querySelector("strong");
    if (arrow) arrow.textContent = opening ? "⌄" : "›";
    if (opening) photosPanel.scrollIntoView({behavior:"smooth", block:"nearest"});
  });

  let viewerPhotos = [];
  let viewerIndex = 0;
  function showViewerPhoto(index) {
    if (!viewerPhotos.length) return;
    viewerIndex = (index + viewerPhotos.length) % viewerPhotos.length;
    const p = viewerPhotos[viewerIndex];
    const viewer = document.getElementById("photo-viewer");
    if (!viewer) return;
    viewer.querySelector(".photo-large").src = p.url;
    viewer.querySelector(".photo-large").alt = p.title || "Photo";
    viewer.querySelector(".photo-title").textContent = (p.title || "Photo") + "  •  " + (viewerIndex + 1) + " / " + viewerPhotos.length;
    const link = viewer.querySelector(".photo-download");
    link.href = p.url;
    link.setAttribute("download", (p.title || "photo").replace(/[^a-z0-9-_]/gi, "_") + ".jpg");
  }

  function openPhotoViewer(url, title) {
    let viewer = document.getElementById("photo-viewer");
    if (!viewer) {
      viewer = document.createElement("div");
      viewer.id = "photo-viewer";
      viewer.className = "photo-viewer";
      viewer.innerHTML = '<div class="photo-viewer-box"><button class="photo-close" type="button" aria-label="Close">×</button><button class="photo-prev" type="button" aria-label="Previous photo">‹</button><img class="photo-large" alt=""><button class="photo-next" type="button" aria-label="Next photo">›</button><p class="photo-title"></p><a class="photo-download" download>DOWNLOAD PHOTO</a></div>';
      document.body.append(viewer);
      viewer.addEventListener("click", e => { if (e.target === viewer || e.target.closest(".photo-close")) viewer.classList.remove("open"); });
      viewer.querySelector(".photo-prev").addEventListener("click", () => showViewerPhoto(viewerIndex - 1));
      viewer.querySelector(".photo-next").addEventListener("click", () => showViewerPhoto(viewerIndex + 1));
    }
    const existing = viewerPhotos.findIndex(p => p.url === url);
    if (existing >= 0) viewerIndex = existing;
    else { viewerPhotos = [{url,title}]; viewerIndex = 0; }
    showViewerPhoto(viewerIndex);
    viewer.classList.add("open");
  }


  async function loadPublishedMedia() {
    const audioTarget = document.getElementById("public-audio");
    const videoTarget = document.getElementById("public-videos");
    const shortsTarget = document.getElementById("public-shorts");
    const photoTarget = document.getElementById("public-photos");
    const targets=[audioTarget,videoTarget,shortsTarget,photoTarget];
    try {
      if (!firebaseConfig.apiKey || !firebaseConfig.projectId) throw new Error("Firebase config missing");
      const snap = await getDocs(query(collection(db,"media"),where("status","==","published")));
      targets.forEach(el=>el?.replaceChildren());
      const items=snap.docs.map(d=>({id:d.id,...d.data()}));
      const songs=items.filter(x=>x.kind==="audio");
      if (!songs.length && audioTarget) audioTarget.textContent="No songs published yet.";
      if (songs.length && audioTarget) {
        const player=document.createElement("audio"); player.preload="metadata"; player.className="main-music-player";
        const shell=document.createElement("div"); shell.className="premium-player";
        const cover=document.createElement("div"); cover.className="player-cover"; cover.innerHTML='<span>♬</span><small>UNDERGROUND EMPIRE</small>';
        const meta=document.createElement("div"); meta.className="player-meta";
        const eyebrow=document.createElement("small"); eyebrow.textContent="NOW PLAYING";
        const now=document.createElement("strong"); now.textContent="Choose a track";
        meta.append(eyebrow,now);
        const seek=document.createElement("input"); seek.type="range";seek.min="0";seek.max="1000";seek.value="0";seek.className="player-seek";seek.setAttribute("aria-label","Song progress");
        const times=document.createElement("div");times.className="player-times";
        const elapsed=document.createElement("span");elapsed.textContent="0:00";
        const duration=document.createElement("span");duration.textContent="0:00";times.append(elapsed,duration);
        const controls=document.createElement("div");controls.className="player-controls";
        const prev=document.createElement("button");prev.type="button";prev.textContent="|◀";prev.setAttribute("aria-label","Previous song");
        const play=document.createElement("button");play.type="button";play.className="player-main-play";play.textContent="▶";play.setAttribute("aria-label","Play");
        const next=document.createElement("button");next.type="button";next.textContent="▶|";next.setAttribute("aria-label","Next song");
        controls.append(prev,play,next);
        const playlistWrap=document.createElement("div");playlistWrap.className="empire-playlist";
        const listTitle=document.createElement("button");listTitle.type="button";listTitle.className="playlist-heading";listTitle.setAttribute("aria-expanded","false");
        const listLabel=document.createElement("span");listLabel.textContent="♛  EMPIRE PLAYLIST";
        const listCount=document.createElement("small");listCount.textContent=songs.length+" TRACKS";
        const listArrow=document.createElement("b");listArrow.textContent="＋";
        listTitle.append(listLabel,listCount,listArrow);
        const list=document.createElement("div");list.className="song-list";list.hidden=true;
        listTitle.addEventListener("click",()=>{const open=list.hidden;list.hidden=!open;listTitle.setAttribute("aria-expanded",String(open));listArrow.textContent=open?"−":"＋";});
        let current=-1;
        const fmt=t=>Number.isFinite(t)?Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0"):"0:00";
        function syncRows(){list.querySelectorAll(".song-row").forEach((row,n)=>{row.classList.toggle("active",n===current);const b=row.querySelector("button");if(b)b.textContent=n===current&& !player.paused?"Ⅱ":"▶";});}
        function playSong(i){if(!songs.length)return;current=(i+songs.length)%songs.length;player.src=songs[current].url;now.textContent=songs[current].title||"Untitled";player.play().then(()=>{play.textContent="Ⅱ";play.setAttribute("aria-label","Pause");syncRows();}).catch(()=>{play.textContent="▶";});syncRows();}
        play.addEventListener("click",()=>{if(current<0){playSong(0);return;}if(player.paused){player.play().then(()=>{play.textContent="Ⅱ";syncRows();}).catch(()=>{});}else{player.pause();play.textContent="▶";syncRows();}});
        prev.addEventListener("click",()=>playSong(current<=0?songs.length-1:current-1));
        next.addEventListener("click",()=>playSong(current<0?0:(current+1)%songs.length));
        player.addEventListener("ended",()=>playSong((current+1)%songs.length));
        player.addEventListener("play",()=>{play.textContent="Ⅱ";play.setAttribute("aria-label","Pause");syncRows();});
        player.addEventListener("pause",()=>{play.textContent="▶";play.setAttribute("aria-label","Play");syncRows();});
        player.addEventListener("loadedmetadata",()=>{duration.textContent=fmt(player.duration);});
        player.addEventListener("timeupdate",()=>{elapsed.textContent=fmt(player.currentTime);if(Number.isFinite(player.duration)&&player.duration>0)seek.value=String(Math.round(player.currentTime/player.duration*1000));});
        seek.addEventListener("input",()=>{if(Number.isFinite(player.duration)&&player.duration>0)player.currentTime=Number(seek.value)/1000*player.duration;});
        songs.forEach((song,i)=>{const row=document.createElement("div");row.className="song-row";const b=document.createElement("button");b.type="button";b.className="song-play";b.textContent="▶";b.setAttribute("aria-label","Play "+(song.title||"song"));b.addEventListener("click",()=>playSong(i));const name=document.createElement("span");name.textContent=song.title||"Untitled";row.append(b,name);list.append(row);});
        playlistWrap.append(listTitle,list);\n        shell.append(cover,meta,seek,times,controls,playlistWrap,player);
        audioTarget.append(shell);
      }
      const shorts=items.filter(x=>x.kind==="short");
      shorts.forEach(item=>{
        const target=shortsTarget;if(!target)return;
        const card=document.createElement("article");card.className="public-media-card";
        const h=document.createElement("h3");h.textContent=item.title||"Untitled";
        const v=document.createElement("video");v.controls=true;v.preload="metadata";v.playsInline=true;v.src=item.url;
        card.append(h,v);target.append(card);
      });
      if(shortsTarget&&!shorts.length)shortsTarget.textContent="No shorts published yet.";
      const videos=items.filter(x=>x.kind==="video");
      videos.forEach(item=>{
        const target=videoTarget;if(!target)return;
        const card=document.createElement("article");card.className="public-media-card";
        const h=document.createElement("h3");h.textContent=item.title||"Untitled";
        const v=document.createElement("video");v.controls=true;v.preload="metadata";v.playsInline=true;v.src=item.url;
        card.append(h,v);target.append(card);
      });
      if(videoTarget&&!videos.length)videoTarget.textContent="No official videos published yet.";

      const photos=items.filter(x=>x.kind==="photo");
      if(photoTarget){
        if(!photos.length){photoTarget.textContent="No photos published yet.";}
        else {
          const groups=new Map();
          photos.forEach(p=>{const rawFolder=(p.folder||"Photos").trim()||"Photos";const folder=rawFolder==="Gallery"?"Photos":rawFolder;if(!groups.has(folder))groups.set(folder,[]);groups.get(folder).push(p);});
          [...groups.entries()].sort((a,b)=>a[0].localeCompare(b[0])).forEach(([folder,folderItems])=>{
            const section=document.createElement("section");section.className="photo-folder";
            const toggle=document.createElement("button");toggle.type="button";toggle.className="folder-toggle";toggle.setAttribute("aria-expanded","false");
            const label=document.createElement("span");label.textContent="📁 "+folder;
            const count=document.createElement("small");count.textContent=folderItems.length+" photo"+(folderItems.length===1?"":"s");
            const arrow=document.createElement("b");arrow.textContent="＋";toggle.append(label,count,arrow);
            const grid=document.createElement("div");grid.className="photo-folder-grid";grid.hidden=true;
            let rendered=false;
            toggle.addEventListener("click",()=>{
              const opening=grid.hidden;grid.hidden=!opening;toggle.setAttribute("aria-expanded",String(opening));arrow.textContent=opening?"−":"＋";
              if(opening&&!rendered){folderItems.forEach(p=>{const card=document.createElement("article");card.className="photo-card";const img=document.createElement("img");img.className="gallery-thumb";img.alt=p.title||"Photo";img.loading="lazy";img.src=p.url;img.addEventListener("click",()=>{viewerPhotos=folderItems.map(x=>({url:x.url,title:x.title||"Photo"}));openPhotoViewer(p.url,p.title||"Photo");});const caption=document.createElement("p");caption.textContent=p.title||"Photo";card.append(img,caption);grid.append(card);});rendered=true;}
            });
            section.append(toggle,grid);photoTarget.append(section);
          });
        }
      }
    } catch(error) {
      console.warn("Media loading error:",error);
      targets.forEach(el=>{if(el)el.textContent="Media is temporarily unavailable. Please try again later.";});
    }
  }
  // Daily Empire Signal: a rotating set of original messages with copy support.
  let empireMessages = [
    "REAL MUSIC. REAL VIBES. NO LIMITS.",
    "BUILT FROM THE UNDERGROUND. MADE TO BE HEARD.",
    "NO SHORTCUTS. JUST SOUND, VISION AND CULTURE.",
    "THE EMPIRE DOES NOT FOLLOW THE NOISE. IT MAKES ITS OWN.",
    "EVERY TRACK HAS A STORY. EVERY FRAME HAS A MOMENT.",
    "STAY ORIGINAL. KEEP THE FREQUENCY ALIVE.",
    "FROM THE SHADOWS TO THE SPOTLIGHT — THE SOUND GOES ON."
  ];
  const quoteNode = document.getElementById("empire-quote");
  const nextSignal = document.getElementById("signal-next");
  const copySignal = document.getElementById("signal-copy");
  const signalFeedback = document.getElementById("signal-feedback");
  let signalIndex = Math.floor(Date.now() / 86400000) % empireMessages.length;
  function showEmpireSignal() {
    if (quoteNode) quoteNode.textContent = empireMessages[signalIndex];
  }
  nextSignal?.addEventListener("click", () => {
    signalIndex = (signalIndex + 1) % empireMessages.length;
    showEmpireSignal();
    if (signalFeedback) signalFeedback.textContent = "Signal changed.";
  });
  copySignal?.addEventListener("click", async () => {
    const message = quoteNode?.textContent || "";
    try {
      await navigator.clipboard.writeText(message);
      if (signalFeedback) signalFeedback.textContent = "Message copied.";
    } catch {
      if (signalFeedback) signalFeedback.textContent = "Select and copy the message above.";
    }
  });
  showEmpireSignal();
  async function loadHomepageContent(){
    try{
      const snap=await getDoc(doc(db,"siteContent","homepage"));
      if(!snap.exists())return;
      const data=snap.data();
      if(Array.isArray(data.signalMessages)&&data.signalMessages.length){
        empireMessages=data.signalMessages;
        signalIndex=Math.floor(Date.now()/86400000)%empireMessages.length;
        showEmpireSignal();
      }
      const coming=document.querySelector("#upcoming p");
      const about=document.querySelector("#about p");
      if(coming&&typeof data.comingSoonText==="string")coming.textContent=data.comingSoonText;
      if(about&&typeof data.aboutText==="string")about.textContent=data.aboutText;
    }catch(error){console.warn("Homepage content unavailable:",error);}
  }
  loadHomepageContent();

  loadPublishedMedia();
})();