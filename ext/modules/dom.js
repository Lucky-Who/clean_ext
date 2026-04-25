(() => {
  function createOverlay(state) {
    const root = document.createElement("section");
    root.id = "asl-overlay-root";
    root.classList.add("asl-hidden");

    root.innerHTML = `
      <div id="asl-status-badge"></div>
      <div class="asl-canvas-wrap">
        <canvas id="asl-canvas"></canvas>
      </div>
      <div id="asl-subtitle-bar">
        <span id="asl-subtitle-gloss"></span>
        <span id="asl-subtitle-text"></span>
      </div>
      <div id="asl-progress-wrap">
        <div id="asl-progress-fill"></div>
      </div>
    `;

    document.body.appendChild(root);

    const refs = {
      root,
      canvas: root.querySelector("#asl-canvas"),
      subtitleBar: root.querySelector("#asl-subtitle-bar"),
      subtitleGloss: root.querySelector("#asl-subtitle-gloss"),
      subtitleText: root.querySelector("#asl-subtitle-text"),
      progressWrap: root.querySelector("#asl-progress-wrap"),
      progressFill: root.querySelector("#asl-progress-fill"),
      statusBadge: root.querySelector("#asl-status-badge"),
    };

    applyVisualState(refs, state);
    return refs;
  }

  function applyVisualState(refs, state) {
    refs.root.style.right = `${state.right}px`;
    refs.root.style.bottom = `${state.bottom}px`;
    refs.canvas.style.opacity = String(state.opacity);

    // Calculate scaled canvas dimensions based on hand scale
    const baseWidth = 700;
    const baseHeight = 550;
    const scaledWidth = Math.round(baseWidth * state.scale);
    const scaledHeight = Math.round(baseHeight * state.scale);

    refs.root.style.setProperty("--asl-canvas-width", `${scaledWidth}px`);
    refs.root.style.setProperty("--asl-canvas-height", `${scaledHeight}px`);

    // Set canvas HTML attributes to match the scaled size
    refs.canvas.width = scaledWidth;
    refs.canvas.height = scaledHeight;
  }

  function setVisible(refs, visible) {
    if (visible) {
      refs.root.classList.remove("asl-hidden");
      refs.root.classList.add("asl-visible");
    } else {
      refs.root.classList.remove("asl-visible");
      refs.root.classList.add("asl-hidden");
    }
  }

  /** Show a subtitle caption with gloss + original text. */
  function showSubtitle(refs, gloss, text) {
    if (!refs.subtitleBar) return;
    refs.subtitleGloss.textContent = gloss || "";
    refs.subtitleText.textContent = text || "";
    refs.subtitleBar.classList.add("asl-sub-visible");
  }

  /** Hide the subtitle. */
  function hideSubtitle(refs) {
    if (!refs.subtitleBar) return;
    refs.subtitleBar.classList.remove("asl-sub-visible");
  }

  /** Set progress bar value (0-100). */
  function setProgress(refs, pct) {
    if (!refs.progressFill) return;
    refs.progressFill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  }

  /** Show/hide progress bar. */
  function showProgress(refs, show) {
    if (!refs.progressWrap) return;
    refs.progressWrap.classList.toggle("asl-prog-visible", !!show);
  }

  /** Set status badge state: "active", "paused", or null to hide. */
  function setStatusBadge(refs, status) {
    if (!refs.statusBadge) return;
    refs.statusBadge.classList.remove("asl-badge-active", "asl-badge-paused");
    if (status === "active") {
      refs.statusBadge.classList.add("asl-badge-active");
    } else if (status === "paused") {
      refs.statusBadge.classList.add("asl-badge-paused");
    }
  }

  /** Toggle signing glow on the overlay. */
  function setSigning(refs, isSigning) {
    refs.root.classList.toggle("asl-signing", !!isSigning);
  }

  window.ASLDom = {
    createOverlay,
    applyVisualState,
    setVisible,
    showSubtitle,
    hideSubtitle,
    setProgress,
    showProgress,
    setStatusBadge,
    setSigning,
  };
})();
