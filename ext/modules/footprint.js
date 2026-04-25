(() => {
  const runtime = typeof browser !== "undefined" ? browser : chrome;


  async function _readAll() {
    const key = window.ASLConfig.FOOTPRINT_KEY;
    try {
      if (runtime?.storage?.local) {
        const data = await runtime.storage.local.get(key);
        return data[key] || {};
      }
    } catch (_) {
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
    }
    try {
      localStorage.setItem(key, JSON.stringify(store));
    } catch (_) {
    }
  }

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

  async function get(videoId) {
    if (!videoId) return null;
    const store = await _readAll();
    return store[videoId] || null;
  }

  async function getLastTime(videoId) {
    const fp = await get(videoId);
    return fp ? fp.lastVideoTime : 0;
  }

  async function getLastSegmentIdx(videoId) {
    const fp = await get(videoId);
    return fp ? fp.lastSegmentIdx || 0 : 0;
  }

  async function clear(videoId) {
    const store = await _readAll();
    delete store[videoId];
    await _writeAll(store);
  }

  window.ASLFootprint = { record, get, getLastTime, getLastSegmentIdx, clear };
})();
