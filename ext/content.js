(() => {
  // Only initialize on YouTube pages
  const host = window.location.hostname || "";
  if (!host.includes("youtube.com") && !host.includes("youtu.be")) {
    return;
  }

  function tryInit() {
    if (
      !window.ASLController ||
      typeof window.ASLController.init !== "function"
    ) {
      console.warn("[LuckyVoice] ASLController not found, retrying...");
      return false;
    }
    window.ASLController.init();
    return true;
  }

  // Try immediately
  if (tryInit()) return;

  // Retry after DOM is ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      if (!tryInit()) {
        // Retry with increasing delays
        setTimeout(() => {
          if (!tryInit()) {
            setTimeout(() => {
              if (!tryInit()) {
                console.error("[LuckyVoice] Failed to initialize after retries");
              }
            }, 1000);
          }
        }, 500);
      }
    });
  } else {
    // DOM already loaded, retry with increasing delays
    setTimeout(() => {
      if (!tryInit()) {
        setTimeout(() => {
          if (!tryInit()) {
            setTimeout(() => {
              if (!tryInit()) {
                console.error("[LuckyVoice] Failed to initialize after retries");
              }
            }, 1500);
          }
        }, 800);
      }
    }, 300);
  }
})();
