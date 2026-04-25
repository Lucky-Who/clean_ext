(() => {
  const runtime = typeof browser !== "undefined" ? browser : chrome;
  const BACKEND_URL = "http://127.0.0.1:8000/process";
  const BACKEND_HEALTH = "http://127.0.0.1:8000/health";
  const START_HINT = "Tap to start";
  const STOP_HINT = "Tap to stop";

  const els = {
    toggleSwitch: document.getElementById("toggleSwitch"),
    opacity: document.getElementById("opacity"),
    opacityVal: document.getElementById("opacityVal"),
    opacityDisplay: document.getElementById("opacityDisplay"),
    tabInfo: document.getElementById("tabInfo"),
    tabInfoText: document.getElementById("tabInfoText"),
    tabInfoDot: document.getElementById("tabInfoDot"),
    tabInfoSpinner: document.getElementById("tabInfoSpinner"),
    toggleIcon: document.getElementById("toggleIcon"),
    actionHint: document.getElementById("actionHint"),
    actionHintText: document.getElementById("actionHintText"),
    actionHintSpinner: document.getElementById("actionHintSpinner"),
    actionCard: document.getElementById("actionCard"),
    notYtBanner: document.getElementById("notYtBanner"),
    backendBanner: document.getElementById("backendBanner"),
    backendBannerText: document.getElementById("backendBannerText"),
    signingCard: document.getElementById("signingCard"),
    signingGloss: document.getElementById("signingGloss"),
    signingText: document.getElementById("signingText"),
    signingProgress: document.getElementById("signingProgress"),
    signingSegCount: document.getElementById("signingSegCount"),
    signingTime: document.getElementById("signingTime"),
    footprintCard: document.getElementById("footprintCard"),
    footprintList: document.getElementById("footprintList"),
  };

  let loading = false;
  let currentState = { enabled: false, opacity: 1 };
  let isYouTube = false;
  let backendOnline = false;
  let pollId = null;

  // ─── Helpers ───

  async function activeTab() {
    const tabs = await runtime.tabs.query({ active: true, currentWindow: true });
    return tabs[0];
  }

  async function send(type, patch) {
    const tab = await activeTab();
    if (!tab?.id) throw new Error("No active tab");

    return new Promise((resolve, reject) => {
      runtime.tabs.sendMessage(tab.id, { type, patch }, (response) => {
        const err = runtime.runtime.lastError;
        if (err) {
          reject(new Error(err.message || "Message to content script failed"));
        } else {
          resolve(response);
        }
      });
    });
  }

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  }

  function isYouTubeUrl(url) {
    return url && (url.includes("youtube.com/watch") || url.includes("youtu.be/"));
  }

  // ─── UI State ───

  function setTabInfo(text) {
    els.tabInfoText.textContent = text;
  }

  function setTabDot(type) {
    els.tabInfoDot.classList.remove("dot-warn", "dot-err");
    if (type === "warn") els.tabInfoDot.classList.add("dot-warn");
    else if (type === "err") els.tabInfoDot.classList.add("dot-err");
  }

  function setTabLoading(v) {
    els.tabInfo.classList.toggle("is-loading", v);
  }

  function setActionHint(text, isLoading = false) {
    els.actionHintText.textContent = text;
    els.actionHint.classList.toggle("is-loading", isLoading);
  }

  function renderAction(enabled) {
    els.toggleSwitch.classList.toggle("is-on", !!enabled);
    els.toggleIcon.textContent = enabled ? "Stop" : "Start";
    els.toggleSwitch.setAttribute("aria-label", enabled ? "Stop overlay" : "Start overlay");
    setActionHint(enabled ? STOP_HINT : START_HINT, false);
  }

  function setLoading(v, label = "Initializing") {
    loading = v;
    els.toggleSwitch.disabled = v;
    els.toggleSwitch.classList.toggle("is-loading", v);
    if (v) {
      setActionHint(`${label}...`, true);
      setTabLoading(true);
      setTabInfo(label);
    } else {
      setTabLoading(false);
      renderAction(currentState.enabled);
    }
  }

  function showBanner(el, show) {
    el.style.display = show ? "flex" : "none";
  }

  function paint(state) {
    currentState = { ...currentState, ...state };
    const pct = Math.round((currentState.opacity || 1) * 100);
    els.opacity.value = String(pct);
    els.opacityVal.textContent = `${pct}%`;
    els.opacityDisplay.style.setProperty("--opacity-percent", `${pct}%`);
    renderAction(currentState.enabled);
    setLoading(false);
  }

  // ─── Backend ───

  async function checkBackend() {
    try {
      const res = await fetch(BACKEND_HEALTH, { method: "GET" });
      backendOnline = res.ok;
    } catch (_) {
      backendOnline = false;
    }
    showBanner(els.backendBanner, !backendOnline);
    if (!backendOnline) {
      els.backendBannerText.textContent = "Backend offline — start server on port 8000";
    }
  }

  async function fetchFromBackend(url) {
    console.log("[LuckyVoice Popup] Fetching transcript for:", url);
    const res = await fetch(BACKEND_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.detail || `Backend error (${res.status})`);
    }
    const data = await res.json();
    if (!data.segments || data.segments.length === 0) {
      throw new Error("No transcript segments returned");
    }
    console.log("[LuckyVoice Popup] Got", data.segments.length, "segments");
    return data;
  }

  // ─── Signing info ───

  function updateSigningCard(info) {
    if (!info || !info.hasTranscript || !currentState.enabled) {
      els.signingCard.style.display = "none";
      return;
    }
    els.signingCard.style.display = "block";
    if (info.currentSegment) {
      els.signingGloss.textContent = info.currentSegment.asl || "—";
      els.signingText.textContent = info.currentSegment.text || "";
    } else {
      els.signingGloss.textContent = info.isPaused ? "⏸ Paused" : "Waiting...";
      els.signingText.textContent = "";
    }
    els.signingSegCount.textContent = `${info.segmentCount} segments`;
    els.signingTime.textContent = formatTime(info.currentTime || 0);
    if (info.currentSegment) {
      const elapsed = (info.currentTime || 0) - info.currentSegment.start;
      const duration = info.currentSegment.end - info.currentSegment.start;
      const pct = duration > 0 ? Math.min(100, (elapsed / duration) * 100) : 0;
      els.signingProgress.style.width = `${pct}%`;
    } else {
      els.signingProgress.style.width = "0%";
    }
  }

  // ─── Footprint ───

  function renderFootprint(footprint) {
    if (!footprint || !footprint.events || footprint.events.length === 0) {
      els.footprintCard.style.display = "none";
      return;
    }
    els.footprintCard.style.display = "block";
    const events = footprint.events.slice(-8).reverse();
    els.footprintList.innerHTML = events.map((ev) => {
      const actionClass = `act-${ev.action}`;
      const time = formatTime(ev.videoTime || 0);
      const when = new Date(ev.wallTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      return `<div class="fp-item">
        <span class="fp-action ${actionClass}">${ev.action}</span>
        <span>at ${time}</span>
        <span class="fp-time">${when}</span>
      </div>`;
    }).join("");
  }

  // ─── Live polling ───

  async function pollInfo() {
    if (!isYouTube || !currentState.enabled) return;
    try {
      const info = await send("asl:getCurrentInfo");
      if (info?.ok) updateSigningCard(info);
    } catch (_) { /* content script may not be ready */ }
    try {
      const fpRes = await send("asl:getFootprint");
      if (fpRes?.ok && fpRes.footprint) renderFootprint(fpRes.footprint);
    } catch (_) { /* ignore */ }
  }

  function startPoll() {
    stopPoll();
    pollId = setInterval(pollInfo, 1000);
  }

  function stopPoll() {
    if (pollId) { clearInterval(pollId); pollId = null; }
  }

  // ─── Pipeline ───

  async function patchState(patch) {
    try {
      const res = await send("asl:updateState", patch);
      if (!res?.ok) throw new Error(res?.error || "Update failed");
      paint(res.state);
    } catch (err) {
      setTabInfo(`Error: ${err.message}`);
      setTabDot("err");
    }
  }

  async function startPipeline() {
    const tab = await activeTab();
    if (!tab?.url) throw new Error("No active tab URL");

    // Step 1: Fetch transcript from backend (done in popup)
    setLoading(true, "Fetching transcript");
    const backendData = await fetchFromBackend(tab.url);

    // Step 2: Send transcript data to content script
    setLoading(true, "Loading hand model");
    const loadRes = await send("asl:loadTranscript", { data: backendData });
    if (!loadRes?.ok) throw new Error(loadRes?.error || "Failed to send transcript to page");

    // Step 3: Tell content script to start the overlay + sync
    setLoading(true, "Starting overlay");
    const startRes = await send("asl:startPipeline");
    if (!startRes?.ok) throw new Error(startRes?.error || "Failed to start overlay");

    paint(startRes.state);

    const segCount = startRes.segmentCount || backendData.segments.length;
    setTabInfo(`${segCount} segments loaded`);
    setTabDot(null);
    startPoll();
  }

  async function stopPipeline() {
    setLoading(true, "Stopping");
    const res = await send("asl:stopPipeline");
    if (!res?.ok) throw new Error(res?.error || "Failed to stop");
    paint(res.state);
    stopPoll();
    els.signingCard.style.display = "none";
  }

  // ─── Events ───

  function bind() {
    els.toggleSwitch.addEventListener("click", async (event) => {
      event.preventDefault();
      if (loading) return;
      try {
        if (currentState.enabled) {
          await stopPipeline();
        } else {
          await startPipeline();
        }
      } catch (err) {
        console.error("[LuckyVoice Popup] Pipeline error:", err);
        setLoading(false);
        renderAction(currentState.enabled);
        setTabInfo(`Error: ${err.message}`);
        setTabDot("err");
      }
    });

    els.opacity.addEventListener("input", () => {
      const opacity = parseInt(els.opacity.value, 10) / 100;
      const pct = Math.round(opacity * 100);
      els.opacityVal.textContent = `${pct}%`;
      els.opacityDisplay.style.setProperty("--opacity-percent", `${pct}%`);
      patchState({ opacity });
    });
  }

  // ─── Init ───

  async function init() {
    bind();

    try {
      const tab = await activeTab();

      if (tab?.title || tab?.url) {
        const label = tab.title || new URL(tab.url).hostname;
        setTabInfo(label.length > 24 ? `${label.slice(0, 21)}…` : label);
      }

      isYouTube = isYouTubeUrl(tab?.url);

      if (!isYouTube) {
        showBanner(els.notYtBanner, true);
        els.actionCard.classList.add("is-disabled");
        setTabDot("warn");
        return;
      }
    } catch (err) {
      setTabInfo(`Error: ${err.message}`);
      setTabDot("err");
    }

    await checkBackend();

    try {
      const res = await send("asl:getState");
      if (!res?.ok) throw new Error(res?.error || "Content script not ready");
      paint(res.state);
      if (res.state?.enabled) startPoll();
    } catch (err) {
      setLoading(false);
      setTabInfo(`Error: ${err.message}`);
      setTabDot("err");
      console.error("[LuckyVoice Popup] Init error:", err);
    }
  }

  init();
})();
