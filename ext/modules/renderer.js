(() => {
  const runtime = typeof browser !== "undefined" ? browser : chrome;

  function getBootstrapUrl() {
    return runtime.runtime.getURL("hand-model/bootstrap.js");
  }

  function getThreeUrl() {
    return runtime.runtime.getURL("lib/three.module.js");
  }

  async function ensureThree() {
    if (window.THREE) return window.THREE;

    console.log("[LuckyVoice] Loading Three.js...");

    // Try loading from extension bundle
    try {
      const url = getThreeUrl();
      console.log("[LuckyVoice] Three.js URL:", url);
      const threeMod = await import(url);
      window.THREE = threeMod;
      console.log("[LuckyVoice] ✓ Three.js loaded from extension");
      return window.THREE;
    } catch (err) {
      console.warn("[LuckyVoice] Extension Three.js failed:", err.message);
    }

    // Fallback: CDN
    try {
      const threeMod =
        await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
      window.THREE = threeMod;
      console.log("[LuckyVoice] ✓ Three.js loaded from CDN");
      return window.THREE;
    } catch (err) {
      console.error("[LuckyVoice] ✗ Three.js CDN also failed:", err.message);
    }

    return null;
  }

  class HandRenderer {
    constructor(canvas, state) {
      this.canvas = canvas;
      this.state = state;
      this.engine = null;
      this.bootstrap = null;
      this.started = false;
    }

    async start() {
      if (this.started && this.engine) return;

      const three = await ensureThree();
      if (!three) {
        throw new Error("Failed to load Three.js — hand model cannot render");
      }

      if (!this.bootstrap) {
        console.log("[LuckyVoice] Loading hand model bootstrap...");
        try {
          const mod = await import(getBootstrapUrl());
          this.bootstrap = mod;
          console.log("[LuckyVoice] ✓ Bootstrap loaded, exports:", Object.keys(mod));
        } catch (err) {
          console.error("[LuckyVoice] ✗ Bootstrap import failed:", err);
          throw err;
        }
      }

      if (!this.engine) {
        const { createHandModelEngine } = this.bootstrap;
        if (!createHandModelEngine) {
          throw new Error("Bootstrap module missing createHandModelEngine export");
        }
        this.engine = createHandModelEngine({
          canvas: this.canvas,
          getUserSigns: () => ({}),
        });
      }

      this.engine.setSpeed(this.state.speed || 1.0);
      this.engine.start();
      this.started = true;
      console.log("[LuckyVoice] ✓ Hand renderer started");
    }

    stop() {
      if (!this.started || !this.engine) return;
      this.engine.stop();
      this.started = false;
    }

    destroy() {
      if (this.engine) {
        this.engine.destroy();
        this.engine = null;
      }
      this.started = false;
    }

    setSpeed(speed) {
      this.state.speed = speed;
      if (this.engine) this.engine.setSpeed(speed);
    }

    setHandScale(scale) {
      this.state.scale = scale;
      if (this.engine) this.engine.setHandScale(scale);
    }

    playGesture(word) {
      this.state.gesture = word;
      if (this.engine && this.started) this.engine.playWord(word);
    }

    playTokens(tokens) {
      if (this.engine && this.started && Array.isArray(tokens)) {
        this.engine.playTokens(tokens);
      }
    }

    resize() {
      if (this.engine) this.engine.resize();
    }
  }

  window.ASLRenderer = { HandRenderer };
})();
