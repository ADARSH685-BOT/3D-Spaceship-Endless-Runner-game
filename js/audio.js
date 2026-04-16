/**
 * audio.js — Web Audio API sound engine
 * Engine hum, SFX, and procedural ambient music
 */

export class AudioManager {
  constructor() {
    this._ctx = null;
    this._masterGain = null;
    this._engineOsc = null;
    this._engineGain = null;
    this._ambientNodes = [];
    this._muted = false;
    this._started = false;
  }

  /** Lazy-init AudioContext on first user gesture */
  _init() {
    if (this._ctx) return;
    this._ctx = new (window.AudioContext || window.webkitAudioContext)();
    this._masterGain = this._ctx.createGain();
    this._masterGain.gain.value = 0.5;
    this._masterGain.connect(this._ctx.destination);
  }

  /** Resume context if suspended (browser autoplay policy) */
  resume() {
    if (this._ctx && this._ctx.state === 'suspended') this._ctx.resume();
  }

  /** Start engine hum + ambient music */
  startEngine() {
    this._init();
    if (this._started) return;
    this._started = true;

    const ctx = this._ctx;

    // Engine hum — two detuned oscillators
    this._engineGain = ctx.createGain();
    this._engineGain.gain.value = 0.08;
    this._engineGain.connect(this._masterGain);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 55;
    const osc2 = ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.value = 57;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 400;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(this._engineGain);
    osc1.start(); osc2.start();

    this._engineOsc = [osc1, osc2];
    this._engineFilter = filter;

    this._startAmbient();
  }

  /** Pitch engine hum up with speed (0.3 → ~2.0) */
  updateEngineSpeed(speed) {
    if (!this._engineOsc) return;
    const base = 55 + (speed - 0.3) * 60;
    const t = this._ctx.currentTime;
    this._engineOsc[0].frequency.setTargetAtTime(base, t, 0.3);
    this._engineOsc[1].frequency.setTargetAtTime(base + 2, t, 0.3);
    if (this._engineFilter) {
      this._engineFilter.frequency.setTargetAtTime(300 + speed * 200, t, 0.3);
    }
  }

  stopEngine() {
    if (!this._engineOsc) return;
    this._engineOsc.forEach(o => { try { o.stop(); } catch(e){} });
    this._engineOsc = null;
    this._started = false;
    this._ambientNodes.forEach(n => { try { n.stop(); } catch(e){} });
    this._ambientNodes = [];
    if (this._arpTimer) { clearTimeout(this._arpTimer); this._arpTimer = null; }
  }

  /** Whoosh — filtered noise burst */
  playDodge() { this._noiseShot(0.06, 800, 0.15); }

  /** Boom — low freq impact */
  playCollision() {
    if (!this._ctx) return;
    const ctx = this._ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.6, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    g.connect(this._masterGain);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(80, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(20, ctx.currentTime + 0.5);
    osc.connect(g);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);

    // Distortion layer
    this._noiseShot(0.3, 200, 0.5);
  }

  /** Ascending chime for power-up */
  playPowerUp() {
    if (!this._ctx) return;
    const ctx = this._ctx;
    const freqs = [523, 659, 784, 1047];
    freqs.forEach((f, i) => {
      const t = ctx.currentTime + i * 0.1;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(g); g.connect(this._masterGain);
      osc.start(t); osc.stop(t + 0.3);
    });
  }

  /** Score chime — short high ping */
  playScoreChime() {
    if (!this._ctx) return;
    const ctx = this._ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 1200;
    g.gain.setValueAtTime(0.1, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    osc.connect(g); g.connect(this._masterGain);
    osc.start(); osc.stop(ctx.currentTime + 0.15);
  }

  /** Filtered noise burst helper */
  _noiseShot(vol, freq, dur) {
    if (!this._ctx) return;
    const ctx = this._ctx;
    const bufSize = ctx.sampleRate * dur;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 1.5;

    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);

    src.connect(filter); filter.connect(g); g.connect(this._masterGain);
    src.start(); src.stop(ctx.currentTime + dur);
  }

  /** Procedural ambient: slow pads + arpeggio */
  _startAmbient() {
    const ctx = this._ctx;
    const padGain = ctx.createGain();
    padGain.gain.value = 0.04;
    padGain.connect(this._masterGain);

    // Pad chord — Cm9
    const padFreqs = [65.4, 77.8, 98.0, 116.5, 155.6];
    padFreqs.forEach(f => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      o.connect(padGain);
      o.start();
      this._ambientNodes.push(o);
    });

    // Arpeggio
    this._scheduleArp();
  }

  _scheduleArp() {
    if (!this._ctx || this._muted) return;
    const ctx = this._ctx;
    const notes = [261.6, 311.1, 392.0, 466.2, 523.3, 622.3];
    let step = 0;
    const interval = 0.22;

    const tick = () => {
      if (!this._ctx || !this._started) return;
      const t = ctx.currentTime;
      const f = notes[step % notes.length];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.03, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + interval * 0.9);
      osc.connect(g); g.connect(this._masterGain);
      osc.start(t); osc.stop(t + interval);
      step++;
      this._arpTimer = setTimeout(tick, interval * 1000);
    };
    tick();
  }

  toggleMute() {
    this._muted = !this._muted;
    if (this._masterGain) {
      this._masterGain.gain.setTargetAtTime(
        this._muted ? 0 : 0.5,
        this._ctx.currentTime, 0.1
      );
    }
    return this._muted;
  }

  get muted() { return this._muted; }
}
