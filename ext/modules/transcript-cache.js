(() => {
  const runtime = typeof browser !== "undefined" ? browser : chrome;

  async function _readAll() {
    const key = window.ASLConfig.TRANSCRIPT_KEY;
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
    const key = window.ASLConfig.TRANSCRIPT_KEY;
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

  async function get(videoId) {
    if (!videoId) return null;
    const store = await _readAll();
    return store[videoId] || null;
  }

  async function set(videoId, data) {
    if (!videoId || !data) return;
    const store = await _readAll();
    store[videoId] = {
      segments: data.segments || [],
      url: data.url || "",
      count: data.count || 0,
      video_id: videoId,
      fetchedAt: Date.now(),
    };
    const keys = Object.keys(store);
    if (keys.length > 20) {
      const sorted = keys.sort(
        (a, b) => (store[a].fetchedAt || 0) - (store[b].fetchedAt || 0),
      );
      sorted.slice(0, keys.length - 20).forEach((k) => delete store[k]);
    }
    await _writeAll(store);
  }

  async function has(videoId) {
    return !!(await get(videoId));
  }

  async function remove(videoId) {
    const store = await _readAll();
    delete store[videoId];
    await _writeAll(store);
  }

  async function clear() {
    await _writeAll({});
  }

  window.ASLTranscriptCache = { get, set, has, remove, clear };
})();
