// Procedural Web Audio engine:
// - Auto-rickshaw / vehicle engine hum
// - Dual-tone Indian horn
// - Spatial rainfall ambience
// - Original royalty-free synthesized Indian Radio ("Bhopal Radio"):
//   1. Bansuri Lakefront (Raga Bhupali drone + soft flute)
//   2. Sitar Sunset (plucked sitar shimmer + soft tabla)
//   3. Auto Lo-Fi Beats (upbeat tabla pulse + warm pad)

const RAGAS = {
  // Raga Bhupali in D4 (293.66 Hz): Sa, Re, Ga, Pa, Dha, Sa'
  bhupali: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33],
  // Raga Yaman flavor in C4
  yaman: [261.63, 293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 523.25],
  // Nostalgic classic Bollywood / Pahadi vintage radio scale (G4 major pentatonic / Pahadi feel)
  pahadi: [392.0, 440.0, 493.88, 587.33, 659.25, 587.33, 493.88, 440.0],
  // Upbeat Desi / Dhol folk bhangra-style scale (D4 Bilawal/major folk energy)
  desi: [293.66, 369.99, 440.0, 493.88, 554.37, 587.33, 493.88, 440.0],
};

export const MUSIC_MODES = [
  { id: "desi", label: "Desi Gaane", hi: "देसी गाने" },
  { id: "vintage", label: "Purane Gaane", hi: "पुराने ज़माने के गाने" },
  { id: "bansuri", label: "Bansuri", hi: "बांसुरी" },
  { id: "sitar", label: "Sitar", hi: "सितार" },
  { id: "beats", label: "Tabla Beats", hi: "तबला बीट्स" },
  { id: "off", label: "Off", hi: "बंद" },
];

export class AudioService {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicModeIdx = 0; // Default: "bansuri"
    this.musicVolume = 0.28;
    this.engineOsc = null;
    this.engineGain = null;
    this.rainGain = null;
    this.musicBus = null;
    this.droneOsc1 = null;
    this.droneOsc2 = null;
    this.droneGain = null;
    this.musicTimer = null;
    this.step = 0;
    this.initialized = false;
  }

  unlock() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return;
    }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();

      // Engine hum
      this.engineOsc = this.ctx.createOscillator();
      this.engineGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 180;
      this.engineOsc.type = "sawtooth";
      this.engineOsc.frequency.value = 48;
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();

      // Filtered white-noise rain ambience
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const out = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) out[i] = Math.random() * 2 - 1;
      const rainSrc = this.ctx.createBufferSource();
      rainSrc.buffer = noiseBuffer;
      rainSrc.loop = true;
      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = "bandpass";
      rainFilter.frequency.value = 1100;
      rainFilter.Q.value = 0.6;
      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0;
      rainSrc.connect(rainFilter);
      rainFilter.connect(this.rainGain);
      this.rainGain.connect(this.ctx.destination);
      rainSrc.start();

      // Music master bus + warm Tanpura Sa-Pa drone
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.muted ? 0 : this.musicVolume;
      this.musicBus.connect(this.ctx.destination);

      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.value = 0.08;
      const droneFilter = this.ctx.createBiquadFilter();
      droneFilter.type = "lowpass";
      droneFilter.frequency.value = 340;
      this.droneGain.connect(droneFilter);
      droneFilter.connect(this.musicBus);

      this.droneOsc1 = this.ctx.createOscillator();
      this.droneOsc1.type = "triangle";
      this.droneOsc1.frequency.value = 146.83; // Sa (D3)
      this.droneOsc1.connect(this.droneGain);
      this.droneOsc1.start();

      this.droneOsc2 = this.ctx.createOscillator();
      this.droneOsc2.type = "sine";
      this.droneOsc2.frequency.value = 220.0; // Pa (A3)
      this.droneOsc2.connect(this.droneGain);
      this.droneOsc2.start();

      this.initialized = true;
      this._startSequencer();
    } catch {
      // Web Audio unavailable
    }
  }

  getMusicMode() {
    return MUSIC_MODES[this.musicModeIdx];
  }

  cycleMusic() {
    this.unlock();
    this.musicModeIdx = (this.musicModeIdx + 1) % MUSIC_MODES.length;
    this._syncDroneGain();
    return this.getMusicMode();
  }

  setMusicVolume(vol) {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    if (this.musicBus && this.ctx && !this.muted) {
      this.musicBus.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.08);
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.engineGain && this.muted) this.engineGain.gain.setTargetAtTime(0, now, 0.05);
    if (this.rainGain && this.muted) this.rainGain.gain.setTargetAtTime(0, now, 0.05);
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(this.muted ? 0 : this.musicVolume, now, 0.08);
  }

  _syncDroneGain() {
    if (!this.droneGain || !this.ctx) return;
    const mode = this.getMusicMode().id;
    const target = mode === "off" ? 0 : mode === "beats" ? 0.05 : 0.09;
    this.droneGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.3);
  }

  _playFluteNote(freq, dur = 0.9, vol = 0.14) {
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    // Subtle gentle vibrato like a real bansuri
    const lfo = this.ctx.createOscillator();
    const lfoG = this.ctx.createGain();
    lfo.frequency.value = 4.6;
    lfoG.gain.value = freq * 0.008;
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);
    lfo.start(now);
    lfo.stop(now + dur + 0.1);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  _playSitarPluck(freq, dur = 1.0, vol = 0.13) {
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq * 1.015, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.08);
    f.type = "bandpass";
    f.frequency.setValueAtTime(freq * 2.8, now);
    f.Q.value = 2.6;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(f);
    f.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  _playTabla(isBass = false, vol = 0.16) {
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    if (isBass) {
      // Bayan (Dha / Ghe deep resonant boom)
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.exponentialRampToValueAtTime(72, now + 0.18);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    } else {
      // Dayan (Tin / Na crisp ring)
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.09);
      g.gain.setValueAtTime(vol * 0.7, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    }
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  _playHarmoniumChord(freqs, dur = 1.5, vol = 0.042) {
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    const f = this.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 680; // Warm vintage 1960s AM-radio tone
    f.Q.value = 0.9;
    f.connect(this.musicBus);
    for (const freq of freqs) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.18);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(f);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }
  }

  _playVintageLead(freq, dur = 0.8, vol = 0.085) {
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, now);
    filt.type = "bandpass";
    filt.frequency.value = 1150;
    filt.Q.value = 1.4;
    // Gentle nostalgic string vibrato
    const lfo = this.ctx.createOscillator();
    const lfoG = this.ctx.createGain();
    lfo.frequency.value = 5.2;
    lfoG.gain.value = freq * 0.009;
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);
    lfo.start(now);
    lfo.stop(now + dur + 0.05);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  _playDhol(isBoom = true, vol = 0.24) {
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isBoom ? "sine" : "triangle";
    if (isBoom) {
      // Heavy desi dhol dagga boom
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.2);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    } else {
      // Crisp high tilli slap
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.08);
      g.gain.setValueAtTime(vol * 0.72, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    }
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  _playTumbi(freq, dur = 0.28, vol = 0.13) {
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.992, now + dur);
    f.type = "bandpass";
    f.frequency.setValueAtTime(freq * 3.1, now);
    f.Q.value = 3.2;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(f);
    f.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + dur + 0.04);
  }

  _startSequencer() {
    if (this.musicTimer) return;
    const patternBansuri = [0, 1, 2, 3, 2, 1, 3, 4, 5, 4, 3, 2, 1, 0, -1, 2];
    const patternSitar = [0, 2, 4, 3, 5, 4, 2, 1, 3, 5, 6, 4, 2, 0, 1, 3];
    const patternVintage = [0, 2, 3, 4, 3, 2, 1, 2, 0, 1, 2, 3, 2, 1, 0, -1];
    const patternDesi = [0, 0, 2, 3, 2, 1, 0, 2, 3, 5, 4, 3, 2, 1, 2, 0];
    const vintageChords = [
      [196.0, 246.94, 293.66], // G major
      [164.81, 196.0, 246.94], // E minor
      [220.0, 261.63, 329.63], // A minor
      [146.83, 220.0, 293.66], // D sus/5
    ];

    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== "running" || this.muted) return;
      const mode = this.getMusicMode().id;
      if (mode === "off") return;

      const s = this.step++;
      if (mode === "desi") {
        // High-energy Desi Dhol + Tumbi folk groove!
        if (s % 4 === 0 || s % 8 === 6) this._playDhol(true, 0.25);
        if (s % 2 === 1 || s % 8 === 2) this._playDhol(false, 0.16);
        const idx = patternDesi[s % patternDesi.length];
        this._playTumbi(RAGAS.desi[idx], 0.34, 0.125);
        if (s % 4 === 0) {
          this._playHarmoniumChord([146.83, 220.0, 293.66], 0.9, 0.036);
        }
      } else if (mode === "vintage") {
        // Classic 1960s-70s Bollywood radio feel: harmonium chord + warm mandolin/strings + soft dholak
        if (s % 4 === 0) {
          this._playHarmoniumChord(vintageChords[(s / 4) % vintageChords.length], 1.75, 0.045);
          this._playTabla(true, 0.14);
        } else if (s % 2 === 1) {
          this._playTabla(false, 0.08);
        }
        const idx = patternVintage[s % patternVintage.length];
        if (idx >= 0) this._playVintageLead(RAGAS.pahadi[idx], 0.72, 0.085);
      } else if (mode === "bansuri") {
        // Gentle unhurried flute melody over tanpura drone
        if (s % 2 === 0) {
          const idx = patternBansuri[(s / 2) % patternBansuri.length];
          if (idx >= 0) this._playFluteNote(RAGAS.bhupali[idx], 1.15, 0.13);
        }
      } else if (mode === "sitar") {
        const idx = patternSitar[s % patternSitar.length];
        this._playSitarPluck(RAGAS.yaman[idx % RAGAS.yaman.length], 0.9, 0.12);
        // Teental-inspired gentle tabla pulse
        if (s % 4 === 0) this._playTabla(true, 0.14);
        else if (s % 2 === 1) this._playTabla(false, 0.09);
      } else if (mode === "beats") {
        // Upbeat Bollywood/Bhopal cruise tabla groove
        if (s % 4 === 0 || s % 8 === 6) this._playTabla(true, 0.22);
        if (s % 2 === 1 || s % 8 === 4) this._playTabla(false, 0.14);
        if (s % 2 === 0) {
          const idx = patternBansuri[(s / 2) % patternBansuri.length];
          if (idx >= 0) this._playFluteNote(RAGAS.bhupali[idx], 0.55, 0.11);
        }
      }
    }, 420);
  }

  update(speedAbs, isDriving, rainIntensity) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const targetFreq = 48 + Math.min(38, speedAbs) * 2.1;
    const targetEngineVol = isDriving ? 0.015 + Math.min(1, speedAbs / 35) * 0.025 : 0;
    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
    this.engineGain.gain.setTargetAtTime(targetEngineVol, now, 0.1);
    this.rainGain.gain.setTargetAtTime(rainIntensity * 0.04, now, 0.35);
  }

  playHorn() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    for (const freq of [392, 493.88]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  }
}
