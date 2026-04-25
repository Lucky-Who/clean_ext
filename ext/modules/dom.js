(() => {
  function createOverlay(state) {
    const root = document.createElement("section");
    root.id = "asl-overlay-root";
    root.classList.add("asl-hidden");

    root.innerHTML = `
      <div class="asl-canvas-wrap">
        <canvas id="asl-canvas"></canvas>
      </div>
    `;

    document.body.appendChild(root);

    const refs = {
      root,
      canvas: root.querySelector("#asl-canvas"),
    };

    applyVisualState(refs, state);
    return refs;
  }

  function applyVisualState(refs, state) {
    refs.root.style.right = `${state.right}px`;
    refs.root.style.bottom = `${state.bottom}px`;
    refs.canvas.style.opacity = String(state.opacity);

    const baseWidth = 700;
    const baseHeight = 550;
    const scaledWidth = Math.round(baseWidth * state.scale);
    const scaledHeight = Math.round(baseHeight * state.scale);

    refs.root.style.setProperty("--asl-canvas-width", `${scaledWidth}px`);
    refs.root.style.setProperty("--asl-canvas-height", `${scaledHeight}px`);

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

  function showSubtitle(refs, gloss, text) {
    if (!refs.subtitleBar) return;
    refs.subtitleGloss.textContent = gloss || "";
    refs.subtitleText.textContent = text || "";
    refs.subtitleBar.classList.add("asl-sub-visible");
  }

  function hideSubtitle(refs) {
    if (!refs.subtitleBar) return;
    refs.subtitleBar.classList.remove("asl-sub-visible");
  }

  function setProgress(refs, pct) {
    if (!refs.progressFill) return;
    refs.progressFill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  }

  function showProgress(refs, show) {
    if (!refs.progressWrap) return;
    refs.progressWrap.classList.toggle("asl-prog-visible", !!show);
  }

  function setStatusBadge(refs, status) {
    if (!refs.statusBadge) return;
    refs.statusBadge.classList.remove("asl-badge-active", "asl-badge-paused");
    if (status === "active") {
      refs.statusBadge.classList.add("asl-badge-active");
    } else if (status === "paused") {
      refs.statusBadge.classList.add("asl-badge-paused");
    }
  }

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
