(() => {
  const runtime = typeof browser !== "undefined" ? browser : chrome;

  /**
   * User footprint tracker.
   * Records play / pause / resume / stop / seek events with timestamps
   * so the extension can restore context after popup close / page reload.
   *
   * Stored shape per video_id:
   * {
   *   videoId,
   *   events: [ { action, videoTime, wallTime } ],
   *   lastVideoTime: <number>,     // last known video currentTime
   *   lastSegmentIdx: <number>,    // last segment being signed
   *   lastAction: <string>,        // "play" | "pause" | "stop"
   * }
   */

  async function _readAll() {
    const key = window.ASLConfig.FOOTPRINT_KEY;
    try {
      if (runtime?.storage?.local) {
        const data = await runtime.storage.local.get(key);
        return data[key] || {};
      }
    } catch (_) {
      /* fallback */
    }
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  async function _writeAll(store) {
    const key = window.ASLConfig.FOOTPRINT_KEY;
    try {
      if (runtime?.storage?.local) {
        await runtime.storage.local.set({ [key]: store });
        return;
      }
    } catch (_) {
      /* fallback */
    }
    try {
      localStorage.setItem(key, JSON.stringify(store));
    } catch (_) {
      /* ignore */
    }
  }

  /**
   * Record a footprint event.
   * @param {string} videoId
   * @param {string} action   – "start" | "pause" | "resume" | "stop" | "seek"
   * @param {number} videoTime – current video playback time in seconds
   * @param {number} [segmentIdx] – current segment index
   */
  async function record(videoId, action, videoTime, segmentIdx) {
    if (!videoId) return;
    const store = await _readAll();
    if (!store[videoId]) {
      store[videoId] = {
        videoId,
        events: [],
        lastVideoTime: 0,
        lastSegmentIdx: 0,
        lastAction: "stop",
      };
    }
    const entry = store[videoId];

    // Cap events at 200 per video to avoid storage bloat
    if (entry.events.length > 200) {
      entry.events = entry.events.slice(-100);
    }

    entry.events.push({
      action,
      videoTime: Math.round(videoTime * 100) / 100,
      wallTime: Date.now(),
    });

    entry.lastVideoTime = videoTime;
    entry.lastAction = action;
    if (segmentIdx != null) entry.lastSegmentIdx = segmentIdx;

    await _writeAll(store);
  }

  /** Get footprint for a video. Returns null if none. */
  async function get(videoId) {
    if (!videoId) return null;
    const store = await _readAll();
    return store[videoId] || null;
  }

  /** Get the last video time the user was at for this video. */
  async function getLastTime(videoId) {
    const fp = await get(videoId);
    return fp ? fp.lastVideoTime : 0;
  }

  /** Get the last segment index the user was at. */
  async function getLastSegmentIdx(videoId) {
    const fp = await get(videoId);
    return fp ? fp.lastSegmentIdx || 0 : 0;
  }

  /** Clear footprint for a video. */
  async function clear(videoId) {
    const store = await _readAll();
    delete store[videoId];
    await _writeAll(store);
  }

  window.ASLFootprint = { record, get, getLastTime, getLastSegmentIdx, clear };
})();
