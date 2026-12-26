import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getFirestore, collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

(() => {
  const intro = document.getElementById("intro");
  const audio = document.getElementById("introAudio");
  const enterBtn = document.getElementById("enterBtn");
  const skipBtn = document.getElementById("skipIntro");

  function openWebsite(playMusic = false) {
    intro?.classList.add("hidden");
    if (playMusic && audio) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    }
  }

  enterBtn?.addEventListener("click", () => openWebsite(true));
  skipBtn?.addEventListener("click", () => {
    if (audio) { audio.pause(); audio.currentTime = 0; }
    openWebsite(false);
  });

  // Load only published items. Drafts remain private in the admin panel.
  async function loadPublishedMedia() {
    const targets = {
      audio: document.getElementById("public-audio"),
      video: document.getElementById("public-videos"),
      photo: document.getElementById("public-photos")
    };
    try {
      if (!firebaseConfig.apiKey || firebaseConfig.apiKey.startsWith("PASTE_") ||
          !firebaseConfig.projectId || firebaseConfig.projectId.startsWith("PASTE_")) {
        throw new Error("Firebase config has not been completed.");
      }
      const app = initializeApp(firebaseConfig);
      const db = getFirestore(app);
      const result = await getDocs(query(collection(db, "media"), where("status", "==", "published")));
      Object.values(targets).forEach(el => { if (el) el.replaceChildren(); });
      if (result.empty) {
        Object.values(targets).forEach(el => { if (el) { const p=document.createElement("p"); p.className="empty"; p.textContent="No published media yet."; el.append(p); }});
        return;
      }
      result.forEach(snapshot => {
        const item = snapshot.data();
        const target = targets[item.kind];
        if (!target || !item.url) return;
        const card = document.createElement("article");
        card.className = "public-media-card";
        const heading = document.createElement("h3");
        heading.textContent = item.title || "Untitled";
        let media;
        if (item.kind === "audio") {
          media = document.createElement("audio"); media.controls = true; media.preload = "none";
        } else if (item.kind === "video") {
          media = document.createElement("video"); media.controls = true; media.preload = "metadata"; media.playsInline = true;
        } else {
          media = document.createElement("img"); media.alt = item.title || "Gallery image"; media.loading = "lazy";
        }
        media.src = item.url;
        card.append(heading, media);
        target.append(card);
      });
    } catch (error) {
      console.warn("Public media could not be loaded:", error.message);
      Object.values(targets).forEach(el => {
        if (el) { el.replaceChildren(); const p=document.createElement("p"); p.className="empty"; p.textContent="Media will appear here once Firebase is configured."; el.append(p); }
      });
    }
  }
  loadPublishedMedia();
})();
