(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const intro = $("#intro");
  const audio = $("#introAudio");
  function closeIntro(sound) {
    if (intro) intro.classList.add("hidden");\n    window.setTimeout(() => document.querySelector(".hero-artists")?.classList.add("type-start"), 650);
    if (sound && audio) audio.play().catch(() => {});
  }
  $("#enterBtn")?.addEventListener("click", () => closeIntro(true));
  $("#skipIntro")?.addEventListener("click", () => closeIntro(false));
  window.setTimeout(() => closeIntro(false), 7000);

  // Media stays completely hidden until its matching category is tapped.
  let publicMediaStarted = false;
  function startPublicMedia() {
    if (publicMediaStarted) return;
    publicMediaStarted = true;
    import("./public-media.js?v=4").catch((error) => {
      console.error("Public media module could not start", error);
    });
  }
  function openCategory(buttonId, sectionId) {
    const button = document.getElementById(buttonId);
    const section = document.getElementById(sectionId);
    if (!button || !section) return;
    const opening = section.hidden;
    section.hidden = !opening;
    button.setAttribute("aria-expanded", String(opening));
    if (opening) {
      startPublicMedia();
      section.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }
  $("#music-toggle")?.addEventListener("click", () => openCategory("music-toggle", "music"));
  $("#shorts-toggle")?.addEventListener("click", () => openCategory("shorts-toggle", "shorts"));
  $("#videos-toggle")?.addEventListener("click", () => openCategory("videos-toggle", "videos"));
  $("#photos-toggle")?.addEventListener("click", () => {
    const panel = $("#photos-panel");
    const button = $("#photos-toggle");
    if (!panel || !button) return;
    const opening = panel.hidden;
    panel.hidden = !opening;
    button.setAttribute("aria-expanded", String(opening));
    if (opening) {
      startPublicMedia();
      panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });

  const messages = [
    "REAL MUSIC. REAL VIBES. NO LIMITS.",
    "BUILT FROM THE UNDERGROUND. MADE TO BE HEARD.",
    "NO SHORTCUTS. JUST SOUND, VISION AND CULTURE.",
    "THE EMPIRE MAKES ITS OWN NOISE.",
    "STAY ORIGINAL. KEEP THE FREQUENCY ALIVE."
  ];
  let signal = Math.floor(Date.now() / 86400000) % messages.length;
  const quote = $("#empire-quote");
  const feedback = $("#signal-feedback");
  function showSignal() { if (quote) quote.textContent = messages[signal]; }
  $("#signal-next")?.addEventListener("click", () => {
    signal = (signal + 1) % messages.length;
    showSignal();
    if (feedback) feedback.textContent = "Signal changed.";
  });
  $("#signal-copy")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(quote?.textContent || "");
      if (feedback) feedback.textContent = "Message copied.";
    } catch (_) {
      if (feedback) feedback.textContent = "Copy is unavailable in this browser.";
    }
  });
  showSignal();
})();