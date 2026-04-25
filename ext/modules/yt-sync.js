(() => {
  /**
   * YouTube Video Synchronization Module
   *
   * Detects the YT video element, polls its currentTime,
   * and fires callbacks when segments change or video pauses/resumes.
   */

  class YTSync {
    constructor() {
      this._video = null;
      this._pollId = null;
      this._segments = [];
      this._currentSegIdx = -1;
      this._wasPaused = true;
      this._lastTime = -1;

      // Callbacks
      this.onSegmentEnter = null;   // (segment, index, speed) => {}
      this.onSegmentExit = null;    // (segment, index) => {}
      this.onVideoPause = null;     // (videoTime) => {}
      this.onVideoPlay = null;      // (videoTime) => {}
      this.onVideoSeek = null;      // (videoTime, segIdx) => {}
      this.onTimeUpdate = null;     // (videoTime, segIdx) => {}
    }

    /** Find the YT <video> element on the page. */
    _findVideo() {
      // Primary: the main player video
      const v =
        document.querySelector("video.html5-main-video") ||
        document.querySelector("#movie_player video") ||
        document.querySelector("ytd-player video") ||
        document.querySelector("video");
      return v || null;
    }

    /** Extract video_id from the current page URL. */
    getVideoId() {
      const url = window.location.href;
      const match = url.match(/[?&]v=([^&#]+)/);
      if (match) return match[1];
      const short = url.match(/youtu\.be\/([^?&#]+)/);
      if (short) return short[1];
      return null;
    }

    /** Set the timed transcript segments from backend. */
    setSegments(segments) {
      this._segments = segments || [];
      this._currentSegIdx = -1;
    }

    /** Get the current video time in seconds. Returns -1 if no video. */
    getCurrentTime() {
      if (!this._video) return -1;
      return this._video.currentTime || 0;
    }

    /** Get total video duration. */
    getDuration() {
      if (!this._video) return 0;
      return this._video.duration || 0;
    }

    /** Check if video is currently paused. */
    isPaused() {
      if (!this._video) return true;
      return this._video.paused;
    }

    /**
     * Find the segment index that contains the given time.
     * Uses binary-ish scan since segments are sorted by start time.
     */
    _findSegmentAt(time) {
      for (let i = 0; i < this._segments.length; i++) {
        const seg = this._segments[i];
        if (time >= seg.start && time < seg.end) return i;
      }
      return -1;
    }

    /**
     * Calculate adaptive speed for a segment.
     * Longer ASL gloss in shorter time window → higher speed.
     */
    _calcSpeed(segment) {
      if (!segment || !segment.asl) return 1.0;

      const cfg = window.ASLConfig;
      const words = segment.asl
        .split(/\s+/)
        .filter(Boolean);
      const tokenCount = words.length;
      if (tokenCount === 0) return 1.0;

      const segDuration = segment.end - segment.start;
      if (segDuration <= 0) return 1.0;

      // Time needed at base speed
      const neededTime = tokenCount * cfg.BASE_TOKEN_DUR;
      // Speed multiplier to fit within segment duration
      let speed = neededTime / segDuration;

      // Clamp
      speed = Math.max(cfg.MIN_SPEED, Math.min(cfg.MAX_SPEED, speed));

      return Math.round(speed * 100) / 100;
    }

    /** Main poll tick – called every SYNC_POLL_MS. */
    _tick() {
      if (!this._video) {
        this._video = this._findVideo();
        if (!this._video) return;
      }

      const time = this._video.currentTime;
      const paused = this._video.paused;

      // Detect pause / play transitions
      if (paused && !this._wasPaused) {
        this._wasPaused = true;
        if (this.onVideoPause) this.onVideoPause(time);
      } else if (!paused && this._wasPaused) {
        this._wasPaused = false;
        if (this.onVideoPlay) this.onVideoPlay(time);
      }

      // Detect seek (large time jump)
      if (
        this._lastTime >= 0 &&
        Math.abs(time - this._lastTime) > 1.5 &&
        !paused
      ) {
        const newIdx = this._findSegmentAt(time);
        if (this.onVideoSeek) this.onVideoSeek(time, newIdx);
      }
      this._lastTime = time;

      // Don't process segments while paused
      if (paused) return;

      // Find current segment
      const segIdx = this._findSegmentAt(time);

      // Time update callback
      if (this.onTimeUpdate) this.onTimeUpdate(time, segIdx);

      // Segment transition
      if (segIdx !== this._currentSegIdx) {
        // Exit previous segment
        if (
          this._currentSegIdx >= 0 &&
          this._currentSegIdx < this._segments.length
        ) {
          if (this.onSegmentExit)
            this.onSegmentExit(
              this._segments[this._currentSegIdx],
              this._currentSegIdx,
            );
        }

        this._currentSegIdx = segIdx;

        // Enter new segment
        if (segIdx >= 0 && segIdx < this._segments.length) {
          const seg = this._segments[segIdx];
          const speed = this._calcSpeed(seg);
          if (this.onSegmentEnter) this.onSegmentEnter(seg, segIdx, speed);
        }
      }
    }

    /** Start syncing with the video. */
    start() {
      this.stop();
      this._video = this._findVideo();
      this._wasPaused = this._video ? this._video.paused : true;
      this._lastTime = this._video ? this._video.currentTime : -1;
      this._currentSegIdx = -1;

      const interval = window.ASLConfig.SYNC_POLL_MS || 120;
      this._pollId = setInterval(() => this._tick(), interval);
    }

    /** Stop syncing. */
    stop() {
      if (this._pollId) {
        clearInterval(this._pollId);
        this._pollId = null;
      }
      this._currentSegIdx = -1;
    }

    /** Seek to a specific segment by index. */
    seekToSegment(idx) {
      if (!this._video || idx < 0 || idx >= this._segments.length) return;
      this._video.currentTime = this._segments[idx].start;
    }

    /** Check if we have a valid video element. */
    hasVideo() {
      if (!this._video) this._video = this._findVideo();
      return !!this._video;
    }

    destroy() {
      this.stop();
      this._video = null;
      this._segments = [];
      this.onSegmentEnter = null;
      this.onSegmentExit = null;
      this.onVideoPause = null;
      this.onVideoPlay = null;
      this.onVideoSeek = null;
      this.onTimeUpdate = null;
    }
  }

  window.ASLYTSync = { YTSync };
})();
