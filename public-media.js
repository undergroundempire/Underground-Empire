// Add containers with these IDs to the matching sections of your existing index.html:
// <div id="public-photos" class="media-grid"></div>
// <div id="public-audio" class="media-grid"></div>
// <div id="public-videos" class="media-grid"></div>
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getFirestore, collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
const app = initializeApp(firebaseConfig, "public-media");
const db = getFirestore(app);
const containers = { photo: "public-photos", audio: "public-audio", video: "public-videos", short: "public-shorts" };

function downloadLink(url, filename, label = "↓ Download") {\n  const link = document.createElement("a");\n  link.className = "ue-download"; link.href = url; link.download = filename || "underground-empire-media"; link.target = "_blank"; link.rel = "noopener"; link.textContent = label;\n  link.setAttribute("aria-label", label); return link;\n}\nfunction safeName(value) { return String(value || "underground-empire").replace(/[^a-z0-9._-]+/gi, "-").replace(/^-+|-+$/g, ""); }\nfunction cardFor(item) {
  const card = document.createElement("article"); card.className = "ue-media-card";
  const title = document.createElement("h3"); title.textContent = item.title || "Untitled"; card.append(title);
  let media;
  if (item.kind === "photo") { media = document.createElement("img"); media.src = item.url; media.alt = item.title || "Empire photo"; media.loading = "lazy"; media.decoding = "async"; }
  if (item.kind === "video" || item.kind === "short") { media = document.createElement("video"); media.controls = true; media.preload = "none"; media.playsInline = true; media.src = item.url; }
  if (media) { media.className = "ue-media-file"; card.append(media); }
  return card;
}
function buildMusicPlayer(root, tracks) {
  root.replaceChildren();
  if (!tracks.length) { root.innerHTML = '<p class="empty">New music coming soon.</p>'; return; }
  const player = document.createElement("section"); player.className = "ue-player";
  const top = document.createElement("div"); top.className = "ue-player-top";
  const cover = document.createElement("div"); cover.className = "ue-player-cover"; cover.textContent = "♫";
  const meta = document.createElement("div"); meta.className = "ue-player-meta";
  const eyebrow = document.createElement("small"); eyebrow.textContent = "UNDERGROUND EMPIRE • NOW PLAYING";
  const title = document.createElement("strong"); title.textContent = tracks[0].title || "Empire Track";
  const artist = document.createElement("span"); artist.textContent = tracks[0].artist || "Bohee • Vexer • Flexer";
  meta.append(eyebrow,title,artist); top.append(cover,meta);
  const audio = document.createElement("audio"); audio.className = "ue-audio"; audio.preload = "none"; audio.controls = true;
  const listTitle = document.createElement("div"); listTitle.className = "ue-playlist-title"; listTitle.textContent = "SONG PLAYLIST  •  SWIPE TO EXPLORE";
  const list = document.createElement("div"); list.className = "ue-track-slider";\n  const currentDownload = downloadLink(tracks[0].url, safeName(tracks[0].title) + ".mp3", "↓ Download song");
  let current = 0;
  function selectTrack(i, autoplay) {
    current = (i + tracks.length) % tracks.length;
    const track = tracks[current];
    title.textContent = track.title || "Empire Track";
    artist.textContent = track.artist || "Bohee • Vexer • Flexer";
    audio.src = track.url;
    [...list.children].forEach((el,n) => el.classList.toggle("active", n === current));
    if (autoplay) audio.play().catch(() => {});
  }
  tracks.forEach((track,i) => {
    const button = document.createElement("button"); button.type = "button"; button.className = "ue-track";
    const number = document.createElement("span"); number.className = "ue-track-number"; number.textContent = String(i+1).padStart(2,"0");
    const label = document.createElement("span"); label.className = "ue-track-name"; label.textContent = track.title || "Empire Track";
    const play = document.createElement("span"); play.className = "ue-track-play"; play.textContent = "▶";
    button.append(number,label,play); button.addEventListener("click",() => selectTrack(i,true)); list.append(button);
  });
  const controls = document.createElement("div"); controls.className = "ue-player-nav";
  const prev = document.createElement("button"); prev.type="button"; prev.textContent="‹ PREVIOUS";
  const next = document.createElement("button"); next.type="button"; next.textContent="NEXT ›";
  prev.addEventListener("click",()=>selectTrack(current-1,true)); next.addEventListener("click",()=>selectTrack(current+1,true));
  audio.addEventListener("ended",()=>selectTrack(current+1,true));
  controls.append(prev,next);
  player.append(top,audio,listTitle,list,controls); root.append(player);
  selectTrack(0,false);
}
async function render() {
  try {
    const snap = await getDocs(query(collection(db, "media"), where("status", "==", "published")));
    const items = snap.docs.map(d => d.data());
    const photoItems = items.filter(x => x.kind === "photo").sort((a,b) => (b.publishedAt?.seconds || 0) - (a.publishedAt?.seconds || 0));\n    renderKashmirSlideshow(photoItems);\n    for (const [kind, id] of Object.entries(containers)) {
      const root = document.getElementById(id); if (!root) continue;
      const subset = items.filter(x => x.kind === kind).sort((a,b) => (b.publishedAt?.seconds || 0) - (a.publishedAt?.seconds || 0));
      if (kind === "audio") { buildMusicPlayer(root, subset); continue; }
      root.replaceChildren();
      if (!subset.length) { root.textContent = "New content coming soon."; continue; }
      subset.forEach(item => root.append(cardFor(item)));
    }
  } catch (e) {
    console.error("Public media failed to load", e);
    for (const id of Object.values(containers)) {
      const root = document.getElementById(id);
      if (root && !root.children.length) root.textContent = "Media is temporarily unavailable. Please try again later.";
    }
  }
}
render();

function renderKashmirSlideshow(photos) {
  const root = document.getElementById("kashmir-slides"), caption = document.getElementById("kashmir-caption");
  if (!root || !caption) return;
  root.replaceChildren();
  if (!photos.length) { root.textContent = "Kashmir photos will appear here after the admin uploads and publishes them."; return; }
  let current = 0;
  const slides = photos.map((item, index) => {
    const img = document.createElement("img"); img.className = "kashmir-slide" + (index === 0 ? " active" : "");
    img.src = item.url; img.alt = item.title || "Kashmir photo"; img.loading = index === 0 ? "eager" : "lazy";
    root.append(img); return img;
  });
  const show = index => {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle("active", i === current));
    const item = photos[current]; caption.textContent = (item.title || "Kashmir") + (item.folder ? " · " + item.folder : " · Kashmir photo collection");
  };
  document.getElementById("kashmir-prev")?.addEventListener("click", () => show(current - 1));
  document.getElementById("kashmir-next")?.addEventListener("click", () => show(current + 1));
  if (slides.length > 1) window.setInterval(() => show(current + 1), 5000);
  show(0);
}
