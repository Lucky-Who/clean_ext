(() => {
  const DEFAULT_STATE = {
    enabled: false,
    right: 20,
    bottom: 20,
    opacity: 1,
    scale: 1,
    gesture: "HELLO",
    speed: 1.0,
  };

  window.ASLConfig = {
    STORAGE_KEY: "asl_overlay_settings_v1",
    TRANSCRIPT_KEY: "asl_transcript_cache_v1",
    FOOTPRINT_KEY: "asl_footprint_v1",
    BACKEND_URL: "http://127.0.0.1:8000/process",
    HEALTH_URL: "http://127.0.0.1:8000/health",
    DEFAULT_STATE,
    /** Base duration per token in seconds (used for speed calc) */
    BASE_TOKEN_DUR: 0.6,
    /** How often (ms) we poll the YT video time */
    SYNC_POLL_MS: 120,
    /** Max speed multiplier for long sentences */
    MAX_SPEED: 3.0,
    /** Min speed multiplier */
    MIN_SPEED: 0.4,
  };
})();
