(() => {
  function injectStyles() {
    if (document.getElementById("asl-overlay-styles")) return;

    const style = document.createElement("style");
    style.id = "asl-overlay-styles";
    style.textContent = `
      #asl-overlay-root {
        position: fixed;
        width: var(--asl-canvas-width, 700px);
        height: var(--asl-canvas-height, 550px);
        right: 20px;
        bottom: 20px;
        z-index: 2147483647;
        background: transparent;
        border: none;
        border-radius: 0;
        box-shadow: none;
        backdrop-filter: none;
        overflow: visible;
        user-select: none;
        transition: opacity 0.35s ease, transform 0.35s ease;
      }

      #asl-overlay-root.asl-hidden {
        opacity: 0 !important;
        transform: translateY(20px) scale(0.95);
        pointer-events: none;
      }

      #asl-overlay-root.asl-visible {
        opacity: 1;
        transform: translateY(0) scale(1);
        pointer-events: auto;
      }

      .asl-canvas-wrap {
        position: relative;
        width: 100%;
        height: 100%;
        background: transparent;
        overflow: visible;
      }

      #asl-canvas {
        width: 100%;
        height: 100%;
        display: block;
      }



      #asl-overlay-root.asl-signing .asl-canvas-wrap {
        filter: drop-shadow(0 0 8px rgba(59, 130, 246, 0.15));
        transition: filter 0.3s ease;
      }

      #asl-overlay-root:not(.asl-signing) .asl-canvas-wrap {
        filter: none;
        transition: filter 0.5s ease;
      }
    `;

    document.documentElement.appendChild(style);
  }

  window.ASLStyles = { injectStyles };
})();
