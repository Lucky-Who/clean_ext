(() => {
  const runtime = typeof browser !== "undefined" ? browser : chrome;

  async function load() {
    const { STORAGE_KEY, DEFAULT_STATE } = window.ASLConfig;

    try {
      if (runtime?.storage?.local) {
        const data = await runtime.storage.local.get(STORAGE_KEY);
        return { ...DEFAULT_STATE, ...(data[STORAGE_KEY] || {}) };
      }
    } catch (_) {
      // fallback below
    }

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw
        ? { ...DEFAULT_STATE, ...JSON.parse(raw) }
        : { ...DEFAULT_STATE };
    } catch (_) {
      return { ...DEFAULT_STATE };
    }
  }

  async function save(state) {
    const { STORAGE_KEY } = window.ASLConfig;

    try {
      if (runtime?.storage?.local) {
        await runtime.storage.local.set({ [STORAGE_KEY]: state });
        return;
      }
    } catch (_) {
      // fallback below
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // ignore storage failures
    }
  }

  window.ASLStorage = { load, save };
})();
