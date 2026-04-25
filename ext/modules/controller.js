(() => {
  const runtime = typeof browser !== "undefined" ? browser : chrome;
  let inited = false;
  let state = null;
  let refs = null;
  let renderer = null;
  let ytSync = null;
  let transcriptData = null;
  let isSigning = false;
  let currentSegment = null;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function normalizeState(next) {
    return {
      ...next,
      right: clamp(parseInt(next.right, 10) || 20, 0, 9999),
      bottom: clamp(parseInt(next.bottom, 10) || 20, 0, 9999),
      opacity: clamp(parseFloat(next.opacity) || 1, 0.2, 1),
      scale: clamp(parseFloat(next.scale) || 1, 0.6, 1.0),
      speed: clamp(parseFloat(next.speed) || 1, 0.3, 3.0),
      enabled: !!next.enabled,
      gesture: next.gesture || "HELLO",
    };
  }

  function glossToTokens(gloss) {
    if (!gloss || typeof gloss !== "string") return [];
    const words = gloss
      .toUpperCase()
      .replace(/[^A-Z_\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
    const phraseMap = { "THANK YOU": "THANK_YOU" };
    const tokens = [];
    for (let i = 0; i < words.length; i++) {
      const pair = `${words[i]} ${words[i + 1] || ""}`.trim();
      if (phraseMap[pair]) {
        tokens.push({ type: "word", key: phraseMap[pair], src: pair.toLowerCase() });
        i += 1;
        continue;
      }
      tokens.push({ type: "word", key: words[i], src: words[i].toLowerCase() });
    }
    return tokens;
  }

  function playSegmentTokens(segment, speed) {
    if (!renderer || !segment) return;
    const tokens = glossToTokens(segment.asl);
    if (!tokens.length) return;
    renderer.setSpeed(speed);
    renderer.playTokens(tokens);
    isSigning = true;
    if (refs) {
      window.ASLDom.setSigning(refs, true);
      window.ASLDom.showSubtitle(refs, segment.asl, segment.text);
      window.ASLDom.showProgress(refs, true);
      window.ASLDom.setStatusBadge(refs, "active");
    }
    currentSegment = segment;
    console.log("[LV] ▶ Playing:", segment.asl, "speed:", speed);
  }

  function stopSigning() {
    isSigning = false;
    if (refs) {
      window.ASLDom.setSigning(refs, false);
      window.ASLDom.hideSubtitle(refs);
      window.ASLDom.showProgress(refs, false);
    }
    currentSegment = null;
  }

  function setupYTSync() {
    if (!ytSync) return;

    ytSync.onSegmentEnter = (segment, idx, speed) => {
      if (!state.enabled || !renderer) return;
      playSegmentTokens(segment, speed);
      const vid = ytSync.getVideoId();
      if (vid) window.ASLFootprint.record(vid, "segment", segment.start, idx);
    };

    ytSync.onSegmentExit = () => stopSigning();

    ytSync.onVideoPause = (t) => {
      if (!state.enabled) return;
      if (renderer && renderer.engine) renderer.engine.stop();
      if (refs) window.ASLDom.setStatusBadge(refs, "paused");
      const vid = ytSync.getVideoId();
      if (vid) window.ASLFootprint.record(vid, "pause", t);
      console.log("[LV] ⏸ Paused at", t);
    };

    ytSync.onVideoPlay = (t) => {
      if (!state.enabled) return;
      if (renderer && renderer.engine) {
        renderer.engine.start();
        if (currentSegment) {
          playSegmentTokens(currentSegment, ytSync._calcSpeed(currentSegment));
        }
      }
      if (refs) window.ASLDom.setStatusBadge(refs, "active");
      const vid = ytSync.getVideoId();
      if (vid) window.ASLFootprint.record(vid, "resume", t);
      console.log("[LV] ▶ Resumed at", t);
    };

    ytSync.onVideoSeek = (t, idx) => {
      if (!state.enabled) return;
      stopSigning();
      const vid = ytSync.getVideoId();
      if (vid) window.ASLFootprint.record(vid, "seek", t, idx);
      console.log("[LV] ⏩ Seek to", t);
    };

    ytSync.onTimeUpdate = (t, segIdx) => {
      if (currentSegment && segIdx >= 0 && refs) {
        const elapsed = t - currentSegment.start;
        const duration = currentSegment.end - currentSegment.start;
        const pct = duration > 0 ? (elapsed / duration) * 100 : 0;
        window.ASLDom.setProgress(refs, pct);
      }
    };
  }

  async function applyState({ persist = true } = {}) {
    if (!refs || !state) return;

    window.ASLDom.applyVisualState(refs, state);
    window.ASLDom.setVisible(refs, state.enabled);

    if (state.enabled) {
      if (renderer) {
        try {
          await renderer.start();
          renderer.setHandScale(state.scale);
          renderer.resize();
          console.log("[LV] ✓ Renderer started");
        } catch (err) {
          console.error("[LV] ✗ Renderer error:", err);
        }
      }
      if (ytSync && transcriptData && transcriptData.segments) {
        ytSync.setSegments(transcriptData.segments);
        ytSync.start();
        if (refs) window.ASLDom.setStatusBadge(refs, ytSync.isPaused() ? "paused" : "active");
        console.log("[LV] ✓ Sync started:", transcriptData.segments.length, "segs");
      }
    } else {
      if (ytSync) ytSync.stop();
      if (renderer) renderer.stop();
      stopSigning();
      if (refs) window.ASLDom.setStatusBadge(refs, null);
    }

    if (persist) await window.ASLStorage.save(state);
  }

  function setupMessageApi() {
    if (!runtime?.runtime?.onMessage) {
      console.warn("[LV] No runtime.onMessage");
      return;
    }

    runtime.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (!message || typeof message.type !== "string") return false;

      console.log("[LV] MSG:", message.type);

      if (message.type === "asl:getState") {
        sendResponse({
          ok: true,
          state,
          hasTranscript: !!(transcriptData && transcriptData.segments),
          segmentCount: transcriptData ? transcriptData.segments?.length || 0 : 0,
          isSigning,
          videoId: ytSync ? ytSync.getVideoId() : null,
        });
        return false;
      }

      if (message.type === "asl:getCurrentInfo") {
        sendResponse({
          ok: true,
          videoId: ytSync ? ytSync.getVideoId() : null,
          currentTime: ytSync ? ytSync.getCurrentTime() : 0,
          duration: ytSync ? ytSync.getDuration() : 0,
          isPaused: ytSync ? ytSync.isPaused() : true,
          isSigning,
          currentSegment: currentSegment
            ? { text: currentSegment.text, asl: currentSegment.asl, start: currentSegment.start, end: currentSegment.end }
            : null,
          segmentCount: transcriptData ? transcriptData.segments?.length || 0 : 0,
          hasTranscript: !!(transcriptData && transcriptData.segments),
        });
        return false;
      }

      if (message.type === "asl:updateState") {
        (async () => {
          try {
            state = normalizeState({ ...state, ...(message.patch || {}) });
            await applyState({ persist: true });
            sendResponse({ ok: true, state });
          } catch (err) {
            console.error("[LV] updateState err:", err);
            sendResponse({ ok: false, error: err?.message || "Failed" });
          }
        })();
        return true;
      }

      if (message.type === "asl:loadTranscript") {
        (async () => {
          try {
            const data = message.patch?.data;
            if (!data || !data.segments || !data.segments.length) {
              sendResponse({ ok: false, error: "No transcript data provided" });
              return;
            }
            transcriptData = data;
            console.log("[LV] ✓ Transcript loaded:", data.segments.length, "segments");
            sendResponse({ ok: true, segmentCount: data.segments.length });
          } catch (err) {
            console.error("[LV] loadTranscript err:", err);
            sendResponse({ ok: false, error: err?.message || "Failed" });
          }
        })();
        return true;
      }

      if (message.type === "asl:startPipeline") {
        (async () => {
          try {
            if (!transcriptData || !transcriptData.segments?.length) {
              sendResponse({ ok: false, error: "No transcript loaded yet" });
              return;
            }
            state = normalizeState({ ...state, enabled: true });
            await applyState({ persist: true });
            const vid = ytSync ? ytSync.getVideoId() : null;
            if (vid) window.ASLFootprint.record(vid, "start", 0);
            console.log("[LV] ✓ Pipeline started");
            sendResponse({ ok: true, state, segmentCount: transcriptData.segments.length });
          } catch (err) {
            console.error("[LV] startPipeline err:", err);
            sendResponse({ ok: false, error: err?.message || "Failed" });
          }
        })();
        return true;
      }

      if (message.type === "asl:stopPipeline") {
        (async () => {
          try {
            const vid = ytSync ? ytSync.getVideoId() : null;
            const t = ytSync ? ytSync.getCurrentTime() : 0;
            if (vid) window.ASLFootprint.record(vid, "stop", t);
            state = normalizeState({ ...state, enabled: false });
            await applyState({ persist: true });
            console.log("[LV] ✓ Pipeline stopped");
            sendResponse({ ok: true, state });
          } catch (err) {
            console.error("[LV] stopPipeline err:", err);
            sendResponse({ ok: false, error: err?.message || "Failed" });
          }
        })();
        return true;
      }

      if (message.type === "asl:getFootprint") {
        (async () => {
          try {
            const vid = ytSync ? ytSync.getVideoId() : message.patch?.videoId;
            if (!vid) { sendResponse({ ok: true, footprint: null }); return; }
            const fp = await window.ASLFootprint.get(vid);
            sendResponse({ ok: true, footprint: fp });
          } catch (err) {
            sendResponse({ ok: false, error: err?.message });
          }
        })();
        return true;
      }

      if (message.type === "asl:toggle") {
        (async () => {
          try {
            state = normalizeState({ ...state, enabled: !state.enabled });
            await applyState({ persist: true });
            sendResponse({ ok: true, state });
          } catch (err) {
            sendResponse({ ok: false, error: err?.message || "Failed" });
          }
        })();
        return true;
      }

      if (message.type === "asl:playGloss") {
        (async () => {
          try {
            const tokens = glossToTokens(message?.patch?.gloss || "");
            if (!tokens.length) { sendResponse({ ok: false, error: "No tokens" }); return; }
            state = normalizeState({ ...state, enabled: true });
            await applyState({ persist: true });
            renderer.playTokens(tokens);
            sendResponse({ ok: true, state, tokenCount: tokens.length });
          } catch (err) {
            sendResponse({ ok: false, error: err?.message || "Failed" });
          }
        })();
        return true;
      }

      return false;
    });

    console.log("[LV] ✓ Message API ready");
  }

  async function init() {
    if (inited) return;
    inited = true;

    console.log("[LV] Init on", window.location.href);

    try {
      window.ASLStyles.injectStyles();
      state = normalizeState(await window.ASLStorage.load());
      refs = window.ASLDom.createOverlay(state);

      renderer = new window.ASLRenderer.HandRenderer(refs.canvas, state);
      ytSync = new window.ASLYTSync.YTSync();
      setupYTSync();

      function syncStateFromDom() {
        state.right = parseInt(refs.root.style.right, 10) || 20;
        state.bottom = parseInt(refs.root.style.bottom, 10) || 20;
        state = normalizeState(state);
        window.ASLStorage.save(state);
        if (renderer) renderer.resize();
      }

      window.ASLDragResize.makeDraggable(refs.root, refs.root, syncStateFromDom);

      refs.root.addEventListener("wheel", async (e) => {
        if (!state.enabled) return;
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.06 : -0.06;
        state.scale = clamp((state.scale || 1) + delta, 0.6, 1.0);
        if (renderer) renderer.setHandScale(state.scale);
        await applyState({ persist: true });
      }, { passive: false });

      refs.root.addEventListener("dblclick", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (state.enabled) {
          state.enabled = false;
          applyState({ persist: true });
        }
      });

      setupMessageApi();

      try {
        await applyState({ persist: false });
      } catch (err) {
        console.error("[LV] Initial apply failed:", err);
        state = normalizeState({ ...state, enabled: false });
        window.ASLDom.setVisible(refs, false);
        await window.ASLStorage.save(state);
      }

      window.addEventListener("beforeunload", () => {
        if (ytSync) {
          const vid = ytSync.getVideoId();
          const t = ytSync.getCurrentTime();
          if (vid && t > 0) window.ASLFootprint.record(vid, "unload", t);
          ytSync.destroy();
        }
        if (renderer) renderer.destroy();
      });

      console.log("[LV] ✓ Fully initialized");
    } catch (err) {
      console.error("[LV] ✗ Init failed:", err);
    }
  }

  window.ASLController = { init };
})();
