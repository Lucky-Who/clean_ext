(() => {
  function injectStyles() {
    if (document.getElementById("asl-overlay-styles")) return;

    const style = document.createElement("style");
    style.id = "asl-overlay-styles";
    style.textContent = `
      /* ─── Root overlay container ─── */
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

      /* ─── Subtitle / caption bar ─── */
      #asl-subtitle-bar {
        position: absolute;
        bottom: -8px;
        left: 50%;
        transform: translateX(-50%);
        min-width: 160px;
        max-width: 90%;
        padding: 7px 18px;
        background: rgba(0, 0, 0, 0.72);
        backdrop-filter: blur(12px);
        border-radius: 10px;
        border: 1px solid rgba(96, 165, 250, 0.25);
        text-align: center;
        font-family: Inter, system-ui, -apple-system, sans-serif;
        font-size: 13px;
        font-weight: 600;
        color: #e0eaff;
        letter-spacing: 0.4px;
        line-height: 1.3;
        opacity: 0;
        transition: opacity 0.3s ease, transform 0.25s ease;
        transform: translateX(-50%) translateY(4px);
        pointer-events: none;
        z-index: 10;
      }

      #asl-subtitle-bar.asl-sub-visible {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }

      #asl-subtitle-text {
        display: block;
        color: #93c5fd;
        font-size: 11px;
        margin-top: 2px;
        font-weight: 400;
        opacity: 0.8;
      }

      #asl-subtitle-gloss {
        display: block;
        color: #dbeafe;
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 1.2px;
        text-transform: uppercase;
      }

      /* ─── Progress indicator ─── */
      #asl-progress-wrap {
        position: absolute;
        bottom: -16px;
        left: 50%;
        transform: translateX(-50%);
        width: 120px;
        height: 3px;
        background: rgba(255,255,255,0.08);
        border-radius: 2px;
        overflow: hidden;
        opacity: 0;
        transition: opacity 0.3s ease;
        z-index: 11;
      }

      #asl-progress-wrap.asl-prog-visible {
        opacity: 1;
      }

      #asl-progress-fill {
        height: 100%;
        width: 0%;
        background: linear-gradient(90deg, #3b82f6, #60a5fa);
        border-radius: 2px;
        transition: width 0.15s linear;
      }

      /* ─── Status badge ─── */
      #asl-status-badge {
        position: absolute;
        top: -6px;
        right: -6px;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: #22c55e;
        border: 2px solid rgba(0,0,0,0.5);
        z-index: 12;
        opacity: 0;
        transition: opacity 0.25s ease;
      }

      #asl-status-badge.asl-badge-active {
        opacity: 1;
        animation: asl-pulse 2s ease-in-out infinite;
      }

      #asl-status-badge.asl-badge-paused {
        opacity: 1;
        background: #f59e0b;
        animation: none;
      }

      @keyframes asl-pulse {
        0%, 100% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.5); }
        50% { box-shadow: 0 0 0 6px rgba(34, 197, 94, 0); }
      }

      /* ─── Signing glow effect ─── */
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
