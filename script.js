(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const intro = $("#intro");
  const audio = $("#introAudio");
  function closeIntro(sound) {
    if (intro) intro.classList.add("hidden");
    if (sound && audio) audio.play().catch(() => {});
  }
  $("#enterBtn")?.addEventListener("click", () => closeIntro(true));
  $("#skipIntro")?.addEventListener("click", () => closeIntro(false));
  window.setTimeout(() => closeIntro(false), 7000);

  const toggle = $("#photos-toggle");
  const panel = $("#photos-panel");
  toggle?.addEventListener("click", () => {
    const opening = panel.hidden;
    panel.hidden = !opening;
    toggle.setAttribute("aria-expanded", String(opening));
    if (opening) panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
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

  // Safe static fallback: the page stays usable without Firebase configuration.
  const placeholders = [
    ["public-audio", "Music library will appear here when tracks are published."],
    ["public-shorts", "Empire Shorts coming soon."],
    ["public-videos", "Official videos coming soon."],
    ["public-photos", "Photos will appear here when published."]
  ];
  placeholders.forEach(([id, message]) => {
    const node = document.getElementById(id);
    if (node && !node.children.length) node.textContent = message;
  });
})();