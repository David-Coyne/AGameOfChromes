/**
 * Procedural score for A Game of Chromes — winter wind, keep drums, rites, horns.
 * No external audio files.
 */
(function () {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.initialized = false;
      this._master = null;
      this._ambientNodes = [];
      this._drumTimer = null;
      this._mood = null;
    }

    init() {
      if (this.initialized) return;
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContext();
        this._master = this.ctx.createGain();
        this._master.gain.value = 0.85;
        this._master.connect(this.ctx.destination);
        this.initialized = true;
      } catch (e) {
        console.warn('Web Audio API not supported:', e);
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this._master) {
        this._master.gain.value = this.muted ? 0 : 0.85;
      }
      if (this.muted) this.stopScore();
      else if (this._mood) this.startScore(this._mood);
      return this.muted;
    }

    ensureContext() {
      if (!this.initialized) this.init();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    _out() {
      return this._master || this.ctx.destination;
    }

    _jitter(baseFreq) {
      return baseFreq * (1 + (Math.random() * 0.16 - 0.08));
    }

    startScore(mood) {
      this._mood = mood;
      if (this.muted) return;
      this.ensureContext();
      if (!this.ctx) return;
      this.stopScore(true);
      this._mood = mood;

      if (mood === 'title' || mood === 'briefing') {
        this._drone(46, 0.07, 'sine');
        this._wind(0.04, 900);
      } else if (mood === 'battle') {
        this._drone(55, 0.06, 'sine');
        this._drone(82.5, 0.03, 'triangle');
        this._wind(0.05, 700);
        this._startDrums(1400);
      } else if (mood === 'winter' || mood === 'boss') {
        this._drone(38, 0.09, 'sine');
        this._wind(0.08, 500);
        this._startDrums(900);
      } else if (mood === 'victory') {
        this._drone(65, 0.05, 'sine');
      } else if (mood === 'defeat') {
        this._drone(32, 0.1, 'sine');
        this._wind(0.1, 400);
      }
    }

    stopScore(keepMood) {
      this._ambientNodes.forEach((n) => {
        try {
          if (n.stop) n.stop();
          n.disconnect();
        } catch (_) { /* ignore */ }
      });
      this._ambientNodes = [];
      if (this._drumTimer) {
        clearInterval(this._drumTimer);
        this._drumTimer = null;
      }
      if (!keepMood) this._mood = null;
    }

    _drone(freq, vol, type) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      filter.type = 'lowpass';
      filter.frequency.value = 220;
      gain.gain.value = vol;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this._out());
      osc.start();
      this._ambientNodes.push(osc, gain, filter);
    }

    _wind(vol, hp) {
      const bufferSize = this.ctx.sampleRate * 4;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = hp;
      filter.Q.value = 0.6;
      const gain = this.ctx.createGain();
      gain.gain.value = vol;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this._out());
      src.start();
      this._ambientNodes.push(src, filter, gain);
    }

    _startDrums(intervalMs) {
      const beat = () => {
        if (this.muted || !this.ctx) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(90, t);
        osc.frequency.exponentialRampToValueAtTime(28, t + 0.18);
        gain.gain.setValueAtTime(0.22, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.connect(gain);
        gain.connect(this._out());
        osc.start(t);
        osc.stop(t + 0.22);
      };
      beat();
      this._drumTimer = setInterval(beat, intervalMs);
    }

    playSwordClash() {
      if (this.muted) return;
      this.ensureContext();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(this._jitter(1400), t);
      osc.frequency.exponentialRampToValueAtTime(this._jitter(320), t + 0.15);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, t);
      filter.Q.setValueAtTime(6, t);
      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this._out());
      osc.start(t);
      osc.stop(t + 0.25);
      this._playNoise(0.08, 0.18, 1800);
    }

    playComboStrike(comboLevel) {
      if (this.muted) return;
      this.ensureContext();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      let baseFreq = 1400 + comboLevel * 80;
      if (baseFreq > 2400) baseFreq = 2400;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(this._jitter(baseFreq), t);
      osc.frequency.exponentialRampToValueAtTime(this._jitter(320), t + 0.15);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, t);
      filter.Q.setValueAtTime(6, t);
      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this._out());
      osc.start(t);
      osc.stop(t + 0.25);
      this._playNoise(0.08, Math.min(0.45, 0.18 + comboLevel * 0.03), 1800);
    }

    playShieldThud() {
      if (this.muted) return;
      this.ensureContext();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(this._jitter(160), t);
      osc.frequency.exponentialRampToValueAtTime(this._jitter(40), t + 0.22);
      gain.gain.setValueAtTime(0.38, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this._out());
      osc.start(t);
      osc.stop(t + 0.24);
    }

    playHorn() {
      if (this.muted) return;
      this.ensureContext();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [196, 246.94, 293.66].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t + i * 0.12);
        gain.gain.setValueAtTime(0, t + i * 0.12);
        gain.gain.linearRampToValueAtTime(0.08, t + i * 0.12 + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.12 + 0.9);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 900;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this._out());
        osc.start(t + i * 0.12);
        osc.stop(t + i * 0.12 + 1);
      });
    }

    playRankUpFanfare() {
      if (this.muted) return;
      this.ensureContext();
      if (!this.ctx) return;
      const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99];
      const t = this.ctx.currentTime;
      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t + i * 0.08);
        gain.gain.setValueAtTime(0.1, t + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.6);
        osc.connect(gain);
        gain.connect(this._out());
        osc.start(t + i * 0.08);
        osc.stop(t + i * 0.08 + 0.65);
      });
    }

    playMagicChime() {
      if (this.muted) return;
      this.ensureContext();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [880, 1174.66, 1318.51, 1760].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + idx * 0.06);
        gain.gain.setValueAtTime(0.12, t + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + idx * 0.06 + 0.45);
        osc.connect(gain);
        gain.connect(this._out());
        osc.start(t + idx * 0.06);
        osc.stop(t + idx * 0.06 + 0.45);
      });
    }

    playAchievementChime() {
      this.playMagicChime();
      this._playNoise(0.4, 0.06, 2800);
    }

    playCriticalHit() {
      if (this.muted) return;
      this.ensureContext();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const lowOsc = this.ctx.createOscillator();
      const lowGain = this.ctx.createGain();
      lowOsc.type = 'sine';
      lowOsc.frequency.setValueAtTime(80, t);
      lowOsc.frequency.exponentialRampToValueAtTime(30, t + 0.4);
      lowGain.gain.setValueAtTime(0.5, t);
      lowGain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      lowOsc.connect(lowGain);
      lowGain.connect(this._out());
      lowOsc.start(t);
      lowOsc.stop(t + 0.4);
      this._playNoise(0.35, 0.28, 2200);
    }

    playDeathKnell() {
      if (this.muted) return;
      this.ensureContext();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [110, 98, 82].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + i * 0.55);
        gain.gain.setValueAtTime(0.22, t + i * 0.55);
        gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.55 + 0.9);
        osc.connect(gain);
        gain.connect(this._out());
        osc.start(t + i * 0.55);
        osc.stop(t + i * 0.55 + 1);
      });
    }

    playClick() {
      if (this.muted) return;
      this.ensureContext();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(700, t);
      osc.frequency.exponentialRampToValueAtTime(200, t + 0.04);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      osc.connect(gain);
      gain.connect(this._out());
      osc.start(t);
      osc.stop(t + 0.04);
    }

    playStreakWarning() {
      if (this.muted) return;
      this.ensureContext();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(gain);
      gain.connect(this._out());
      osc.start(t);
      osc.stop(t + 0.08);
    }

    _playNoise(duration, volume, filterFreq) {
      if (!this.ctx) return;
      const bufferSize = this.ctx.sampleRate * duration;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = filterFreq;
      const gain = this.ctx.createGain();
      const t = this.ctx.currentTime;
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this._out());
      noise.start(t);
    }
  }

  window.soundEngine = new SoundEngine();
})();
