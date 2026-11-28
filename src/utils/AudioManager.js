// =============================================
// AudioManager.js — Web Audio API Sound System
// No audio files needed — all generated in-browser!
// =============================================

const AudioManager = {
  ctx: null,
  engineNode: null,
  engineGain: null,
  muted: false,

  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn('Web Audio API not supported');
    }
  },

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  },

  // ----- ENGINE SOUND (looping) -----
  startEngine(speed = 1.0) {
    if (!this.ctx || this.muted) return;
    this.stopEngine();

    const osc  = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const dist = this.ctx.createWaveShaper();

    // Distortion curve for engine rumble
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 256 - 1;
      curve[i] = (Math.PI + 200) * x / (Math.PI + 200 * Math.abs(x));
    }
    dist.curve = curve;

    osc.type      = 'sawtooth';
    osc.frequency.setValueAtTime(80 + speed * 60, this.ctx.currentTime);
    gain.gain.setValueAtTime(0.08, this.ctx.currentTime);

    osc.connect(dist);
    dist.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();

    this.engineNode = osc;
    this.engineGain = gain;
  },

  updateEngineSpeed(speed) {
    if (!this.engineNode || this.muted) return;
    const freq = 80 + speed * 60;
    this.engineNode.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.1);
  },

  stopEngine() {
    if (this.engineNode) {
      try { this.engineNode.stop(); } catch(e) {}
      this.engineNode = null;
      this.engineGain = null;
    }
  },

  // ----- BOOST SOUND -----
  playBoost() {
    if (!this.ctx || this.muted) return;
    const osc  = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(900, this.ctx.currentTime + 0.3);

    gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.5);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.5);
  },

  // ----- COLLISION / CRASH SOUND -----
  playCrash() {
    if (!this.ctx || this.muted) return;
    const bufferSize = this.ctx.sampleRate * 0.4;
    const buffer     = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data       = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const source = this.ctx.createBufferSource();
    const gain   = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    filter.type            = 'lowpass';
    filter.frequency.value = 400;

    source.buffer = buffer;
    gain.gain.setValueAtTime(0.6, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.4);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    source.start();
  },

  // ----- COIN COLLECT SOUND -----
  playCoin() {
    if (!this.ctx || this.muted) return;
    const freqs = [523, 659, 784, 1047]; // C5-E5-G5-C6 arpeggio
    freqs.forEach((freq, i) => {
      const osc  = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t    = this.ctx.currentTime + i * 0.08;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  },

  // ----- LEVEL COMPLETE FANFARE -----
  playLevelComplete() {
    if (!this.ctx || this.muted) return;
    const notes = [
      { freq: 523, t: 0.0 },
      { freq: 659, t: 0.1 },
      { freq: 784, t: 0.2 },
      { freq: 1047, t: 0.3 },
      { freq: 1047, t: 0.5 },
      { freq: 1047, t: 0.65 },
    ];
    notes.forEach(({ freq, t }) => {
      const osc  = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const time = this.ctx.currentTime + t;

      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, time);
      gain.gain.setValueAtTime(0.15, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(time);
      osc.stop(time + 0.25);
    });
  },

  // ----- BOSS HIT SOUND -----
  playBossHit() {
    if (!this.ctx || this.muted) return;
    const osc  = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, this.ctx.currentTime + 0.3);

    gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.35);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.35);
  },

  // ----- BOSS DEFEATED -----
  playBossDefeated() {
    if (!this.ctx || this.muted) return;
    const melody = [
      { freq: 392, dur: 0.1 }, { freq: 523, dur: 0.1 },
      { freq: 659, dur: 0.1 }, { freq: 784, dur: 0.1 },
      { freq: 1047, dur: 0.4 },{ freq: 880, dur: 0.15 },
      { freq: 1047, dur: 0.4 },
    ];
    let t = this.ctx.currentTime;
    melody.forEach(({ freq, dur }) => {
      const osc  = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.05);
      t += dur;
    });
  },

  // ----- SURPRISE BOX -----
  playSurpriseBox() {
    if (!this.ctx || this.muted) return;
    const freqs = [262, 330, 392, 523, 659, 784, 1047];
    freqs.forEach((freq, i) => {
      const osc  = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t    = this.ctx.currentTime + i * 0.06;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.14);
    });
  },

  // ----- SHOOT (Boss level) -----
  playShoot() {
    if (!this.ctx || this.muted) return;
    const osc  = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, this.ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopEngine();
    return this.muted;
  }
};
