import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getFirestore, collection, getDocs, query, where, doc, setDoc, increment, onSnapshot } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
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


  // Count one visit per browser tab session and display the shared total.
  function setupVisitorCounter() {
    const target = document.getElementById("visitor-count");
    if (!target) return;
    const counterRef = doc(db, "siteStats", "visitors");
    try {
      if (!sessionStorage.getItem("ue-visit-counted")) {
        sessionStorage.setItem("ue-visit-counted", "yes");
        setDoc(counterRef, { total: increment(1) }, { merge: true })
          .catch(error => console.warn("Visitor counter update failed:", error));
      }
    } catch (error) {
      console.warn("Visitor session unavailable:", error);
    }
    onSnapshot(counterRef, snap => {
      const total = snap.exists() ? Number(snap.data().total || 0) : 0;
      target.textContent = total.toLocaleString("en-IN");
    }, error => {
      console.warn("Visitor counter read failed:", error);
      target.textContent = "—";
    });
  }
  setupVisitorCounter();

  function openPhotoViewer(url, title) {
    let viewer = document.getElementById("photo-viewer");
    if (!viewer) {
      viewer = document.createElement("div");
      viewer.id = "photo-viewer";
      viewer.className = "photo-viewer";
      viewer.innerHTML = '<div class="photo-viewer-box"><button class="photo-close" type="button" aria-label="Close">×</button><img class="photo-large" alt=""><p class="photo-title"></p><a class="photo-download" download>DOWNLOAD PHOTO</a></div>';
      document.body.append(viewer);
      viewer.addEventListener("click", e => { if (e.target === viewer || e.target.closest(".photo-close")) viewer.classList.remove("open"); });
    }
    viewer.querySelector(".photo-large").src = url;
    viewer.querySelector(".photo-large").alt = title;
    viewer.querySelector(".photo-title").textContent = title;
    const link = viewer.querySelector(".photo-download");
    link.href = url;
    link.setAttribute("download", (title || "photo").replace(/[^a-z0-9-_]/gi, "_") + ".jpg");
    viewer.classList.add("open");
  }

  let allSearchableCards = [];
  const search = document.getElementById("site-search");
  function registerSearch(el, text) { allSearchableCards.push({el, text:(text || "").toLowerCase()}); }
  search?.addEventListener("input", () => {
    const term = search.value.trim().toLowerCase();
    allSearchableCards.forEach(item => { item.el.hidden = !!term && !item.text.includes(term); });
  });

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
      allSearchableCards=[];
      const items=snap.docs.map(d=>({id:d.id,...d.data()}));
      const songs=items.filter(x=>x.kind==="audio");
      if (!songs.length && audioTarget) audioTarget.textContent="No songs published yet.";
      if (songs.length && audioTarget) {
        const player=document.createElement("audio"); player.controls=true; player.preload="none"; player.className="main-music-player";
        const now=document.createElement("p"); now.className="now-playing"; now.textContent="Select a song to play";
        const list=document.createElement("div"); list.className="song-list";
        let current=-1;
        function playSong(i){if(i<0||i>=songs.length)return;current=i;player.src=songs[i].url;now.textContent="NOW PLAYING: "+(songs[i].title||"Untitled");player.play().catch(()=>{});list.querySelectorAll("button").forEach((b,n)=>b.classList.toggle("active",n===i));}
        player.addEventListener("ended",()=>{if(current<songs.length-1)playSong(current+1);});
        songs.forEach((song,i)=>{const row=document.createElement("div");row.className="song-row";const b=document.createElement("button");b.type="button";b.className="song-play";b.textContent="▶";b.addEventListener("click",()=>playSong(i));const name=document.createElement("span");name.textContent=song.title||"Untitled";row.append(b,name);list.append(row);registerSearch(row,song.title);});
        audioTarget.append(player,now,list);
      }
      const videos=items.filter(x=>x.kind==="video");
      videos.forEach(item=>{
        const isShort=item.videoCategory==="short";
        const target=isShort?shortsTarget:videoTarget;if(!target)return;
        const card=document.createElement("article");card.className="public-media-card";
        const h=document.createElement("h3");h.textContent=item.title||"Untitled";
        const v=document.createElement("video");v.controls=true;v.preload="metadata";v.playsInline=true;v.src=item.url;
        card.append(h,v);target.append(card);registerSearch(card,item.title);
      });
      if(videoTarget&&!videos.some(x=>x.videoCategory!=="short"))videoTarget.textContent="No official videos published yet.";
      if(shortsTarget&&!videos.some(x=>x.videoCategory==="short"))shortsTarget.textContent="No short videos published yet.";

      const photos=items.filter(x=>x.kind==="photo");
      if(photoTarget){
        if(!photos.length){photoTarget.textContent="No photos published yet.";}
        else {
          const groups=new Map();
          photos.forEach(p=>{const folder=(p.folder||"Gallery").trim()||"Gallery";if(!groups.has(folder))groups.set(folder,[]);groups.get(folder).push(p);});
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
              if(opening&&!rendered){folderItems.forEach(p=>{const card=document.createElement("article");card.className="photo-card";const img=document.createElement("img");img.className="gallery-thumb";img.alt=p.title||"Gallery photo";img.loading="lazy";img.src=p.url;img.addEventListener("click",()=>openPhotoViewer(p.url,p.title||"Gallery photo"));const caption=document.createElement("p");caption.textContent=p.title||"Photo";card.append(img,caption);grid.append(card);registerSearch(card,(folder+" "+p.title));});rendered=true;}
            });
            section.append(toggle,grid);photoTarget.append(section);registerSearch(section,folder+" "+folderItems.map(p=>p.title).join(" "));
          });
        }
      }
      if(search?.value){search.dispatchEvent(new Event("input"));}
    } catch(error) {
      console.warn("Media loading error:",error);
      targets.forEach(el=>{if(el)el.textContent="Media is temporarily unavailable. Please try again later.";});
    }
  }
  loadPublishedMedia();
})();