(() => {

  class YTSync {
    constructor() {
      this._video = null;
      this._pollId = null;
      this._segments = [];
      this._currentSegIdx = -1;
      this._wasPaused = true;
      this._lastTime = -1;

      this.onSegmentEnter = null;
      this.onSegmentExit = null;
      this.onVideoPause = null;
      this.onVideoPlay = null;
      this.onVideoSeek = null;
      this.onTimeUpdate = null;
    }

    _findVideo() {
      const v =
        document.querySelector("video.html5-main-video") ||
        document.querySelector("#movie_player video") ||
        document.querySelector("ytd-player video") ||
        document.querySelector("video");
      return v || null;
    }

    getVideoId() {
      const url = window.location.href;
      const match = url.match(/[?&]v=([^&#]+)/);
      if (match) return match[1];
      const short = url.match(/youtu\.be\/([^?&#]+)/);
      if (short) return short[1];
      return null;
    }

    setSegments(segments) {
      this._segments = segments || [];
      this._currentSegIdx = -1;
    }

    getCurrentTime() {
      if (!this._video) return -1;
      return this._video.currentTime || 0;
    }

    getDuration() {
      if (!this._video) return 0;
      return this._video.duration || 0;
    }

    isPaused() {
      if (!this._video) return true;
      return this._video.paused;
    }

    _findSegmentAt(time) {
      for (let i = 0; i < this._segments.length; i++) {
        const seg = this._segments[i];
        if (time >= seg.start && time < seg.end) return i;
      }
      return -1;
    }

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

      const neededTime = tokenCount * cfg.BASE_TOKEN_DUR;
      let speed = neededTime / segDuration;

      speed = Math.max(cfg.MIN_SPEED, Math.min(cfg.MAX_SPEED, speed));

      return Math.round(speed * 100) / 100;
    }

    _tick() {
      if (!this._video) {
        this._video = this._findVideo();
        if (!this._video) return;
      }

      const time = this._video.currentTime;
      const paused = this._video.paused;

      if (paused && !this._wasPaused) {
        this._wasPaused = true;
        if (this.onVideoPause) this.onVideoPause(time);
      } else if (!paused && this._wasPaused) {
        this._wasPaused = false;
        if (this.onVideoPlay) this.onVideoPlay(time);
      }

      if (
        this._lastTime >= 0 &&
        Math.abs(time - this._lastTime) > 1.5 &&
        !paused
      ) {
        const newIdx = this._findSegmentAt(time);
        if (this.onVideoSeek) this.onVideoSeek(time, newIdx);
      }
      this._lastTime = time;

      if (paused) return;

      const segIdx = this._findSegmentAt(time);

      if (this.onTimeUpdate) this.onTimeUpdate(time, segIdx);

      if (segIdx !== this._currentSegIdx) {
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

        if (segIdx >= 0 && segIdx < this._segments.length) {
          const seg = this._segments[segIdx];
          const speed = this._calcSpeed(seg);
          if (this.onSegmentEnter) this.onSegmentEnter(seg, segIdx, speed);
        }
      }
    }

    start() {
      this.stop();
      this._video = this._findVideo();
      this._wasPaused = this._video ? this._video.paused : true;
      this._lastTime = this._video ? this._video.currentTime : -1;
      this._currentSegIdx = -1;

      const interval = window.ASLConfig.SYNC_POLL_MS || 120;
      this._pollId = setInterval(() => this._tick(), interval);
    }

    stop() {
      if (this._pollId) {
        clearInterval(this._pollId);
        this._pollId = null;
      }
      this._currentSegIdx = -1;
    }

    seekToSegment(idx) {
      if (!this._video || idx < 0 || idx >= this._segments.length) return;
      this._video.currentTime = this._segments[idx].start;
    }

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
