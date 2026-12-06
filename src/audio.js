(function (root) {
  'use strict';

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.windGain = null;
      this.windNode = null;
      this.musicTimer = null;
      this.noteIndex = 0;
      this.sfxEnabled = true;
      this.musicEnabled = true;
      this.volume = 0.75;
      this.stormIntensity = 0; // 0..1
      this.unlocked = false;
    }

    configure(settings) {
      if (!settings) return;
      this.sfxEnabled = settings.sfxEnabled !== false;
      this.musicEnabled = settings.musicEnabled !== false;
      this.volume = typeof settings.volume === 'number' ? settings.volume : 0.75;
      this._syncGains();
      if (!this.musicEnabled) {
        this._stopMusicLoop();
      } else if (this.unlocked) {
        this._startMusicLoop();
      }
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        try {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.sfxGain = this.ctx.createGain();
          this.musicGain = this.ctx.createGain();
          this.windGain = this.ctx.createGain();

          this.sfxGain.connect(this.masterGain);
          this.musicGain.connect(this.masterGain);
          this.windGain.connect(this.masterGain);
          this.masterGain.connect(this.ctx.destination);

          this._setupWindNoise();
          this._syncGains();
        } catch (err) {
          this.ctx = null;
          return;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      this.unlocked = true;
      if (this.musicEnabled) {
        this._startMusicLoop();
      }
    }

    _syncGains() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.volume, now, 0.04);
      this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? 0.9 : 0, now, 0.03);
      this.musicGain.gain.setTargetAtTime(this.musicEnabled ? 0.24 : 0, now, 0.08);
      const windLevel = this.musicEnabled ? (0.04 + this.stormIntensity * 0.16) : 0;
      this.windGain.gain.setTargetAtTime(windLevel, now, 0.25);
    }

    setStormIntensity(level) {
      this.stormIntensity = Math.max(0, Math.min(1, level));
      this._syncGains();
    }

    _setupWindNoise() {
      if (!this.ctx) return;
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
        data[i] *= 2.8;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 420;
      filter.Q.value = 1.4;

      noise.connect(filter);
      filter.connect(this.windGain);
      noise.start(0);
      this.windNode = { noise, filter };
    }

    _startMusicLoop() {
      if (!this.ctx || this.musicTimer) return;
      // Sparse atmospheric winter motif (D minor / Dorian ambient chords)
      const scale = [293.66, 349.23, 440.0, 523.25, 392.0, 329.63, 293.66, 261.63];
      const playStep = () => {
        if (!this.ctx || !this.musicEnabled || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const freq = scale[this.noteIndex % scale.length];
        this.noteIndex++;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.16, now + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);

        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 1.6);
      };

      this.musicTimer = window.setInterval(playStep, 1150);
    }

    _stopMusicLoop() {
      if (this.musicTimer) {
        window.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    _tone(freq, duration, type, volume, endFreq) {
      if (!this.sfxEnabled) return;
      this.unlock();
      if (!this.ctx || this.ctx.state !== 'running') return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(Math.max(0.001, volume || 0.2), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    _snowCrunch() {
      if (!this.sfxEnabled) return;
      this.unlock();
      if (!this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * 0.09);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1100;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
    }

    play(name) {
      switch (name) {
        case 'click':
          this._tone(640, 0.06, 'sine', 0.14, 480);
          break;
        case 'select':
          this._tone(520, 0.07, 'triangle', 0.12, 620);
          break;
        case 'move':
          this._snowCrunch();
          this._tone(240, 0.08, 'sine', 0.1, 310);
          break;
        case 'scan':
          this._tone(540, 0.25, 'sine', 0.22, 1080);
          setTimeout(() => this._tone(880, 0.28, 'sine', 0.14, 1320), 90);
          break;
        case 'warning':
          this._tone(190, 0.22, 'sawtooth', 0.16, 130);
          break;
        case 'collision':
          this._tone(130, 0.28, 'sawtooth', 0.3, 48);
          this._snowCrunch();
          break;
        case 'pickup':
          this._tone(587, 0.1, 'triangle', 0.2, 784);
          setTimeout(() => this._tone(880, 0.18, 'triangle', 0.18, 1046), 80);
          break;
        case 'checkpoint':
          this._tone(440, 0.14, 'triangle', 0.2, 554);
          setTimeout(() => this._tone(659, 0.24, 'triangle', 0.2, 880), 110);
          break;
        case 'levelComplete':
          [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
            setTimeout(() => this._tone(f, 0.26, 'triangle', 0.22), idx * 105);
          });
          break;
        case 'gameOver':
          [329.63, 277.18, 220, 146.83].forEach((f, idx) => {
            setTimeout(() => this._tone(f, 0.3, 'sawtooth', 0.18), idx * 130);
          });
          break;
        case 'victory':
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
            setTimeout(() => this._tone(f, 0.36, 'triangle', 0.24), idx * 115);
          });
          break;
        default:
          break;
      }
    }
  }

  root.Audio = new AudioEngine();
})((window.AvalancheRoute = window.AvalancheRoute || {}));
