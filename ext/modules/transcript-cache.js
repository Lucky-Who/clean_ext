(() => {
  const runtime = typeof browser !== "undefined" ? browser : chrome;

  /**
   * Transcript cache – stores backend responses keyed by video_id
   * in chrome.storage.local so we don't hit the backend repeatedly.
   *
   * Shape stored:  { [video_id]: { segments, fetchedAt, url } }
   */

  async function _readAll() {
    const key = window.ASLConfig.TRANSCRIPT_KEY;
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
    const key = window.ASLConfig.TRANSCRIPT_KEY;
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

  /** Get cached transcript for a video_id. Returns null if not cached. */
  async function get(videoId) {
    if (!videoId) return null;
    const store = await _readAll();
    return store[videoId] || null;
  }

  /** Store transcript data for a video_id. */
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
    // Keep cache manageable – keep only last 20 videos
    const keys = Object.keys(store);
    if (keys.length > 20) {
      const sorted = keys.sort(
        (a, b) => (store[a].fetchedAt || 0) - (store[b].fetchedAt || 0),
      );
      sorted.slice(0, keys.length - 20).forEach((k) => delete store[k]);
    }
    await _writeAll(store);
  }

  /** Check if a video_id is cached. */
  async function has(videoId) {
    return !!(await get(videoId));
  }

  /** Remove a specific video from cache. */
  async function remove(videoId) {
    const store = await _readAll();
    delete store[videoId];
    await _writeAll(store);
  }

  /** Clear entire transcript cache. */
  async function clear() {
    await _writeAll({});
  }

  window.ASLTranscriptCache = { get, set, has, remove, clear };
})();
