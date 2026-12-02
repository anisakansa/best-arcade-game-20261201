// Synthesized sound for Lumen Tide — WebAudio only, no audio files.
// Every effect is an oscillator envelope; the music is a tiny step sequencer
// (deterministic note table, no wall clock: steps advance on the game tick).

const NOTE_TABLE = [
  220.0, 261.63, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25,
  523.25, 440.0, 392.0, 329.63, 261.63, 293.66, 329.63, 392.0,
];
const BASS_TABLE = [110.0, 130.81, 98.0, 146.83];

export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.musicStep = 0;
    this.musicOn = false;
  }

  /** Create the AudioContext on first user gesture (browsers block it before). */
  ensureContext() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    this.context = new AudioCtor();
    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.context.destination);
    return true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  /** One short oscillator blip with a pitch slide and a decay envelope. */
  blip(startFreq, endFreq, duration, type, volume) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Collect chime: pitch climbs with the combo, so streaks sound rewarding. */
  playCollect(combo) {
    const base = 520 + Math.min(combo, 24) * 28;
    this.blip(base, base * 1.6, 0.14, 'sine', 0.22);
    this.blip(base * 2, base * 2.4, 0.1, 'triangle', 0.08);
  }

  /** Golden comet: a bright two-note sparkle. */
  playComet() {
    this.blip(880, 1760, 0.22, 'sine', 0.25);
    this.blip(1320, 660, 0.3, 'triangle', 0.1);
  }

  /** Hit: a low thud plus a noise-ish saw drop. */
  playHit() {
    this.blip(180, 42, 0.32, 'sawtooth', 0.3);
    this.blip(90, 38, 0.4, 'square', 0.18);
  }

  /** Power-up: a rising four-note arpeggio. */
  playPowerUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      window.setTimeout(() => this.blip(freq, freq, 0.16, 'triangle', 0.18), i * 70);
    });
  }

  /** FEVER ignition: a fast five-note climb that says the tide pays double. */
  playFever() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      window.setTimeout(() => this.blip(freq, freq * 1.2, 0.14, 'square', 0.12), i * 55);
    });
  }

  /** NOVA: a deep boom under a bright sparkle. */
  playNova() {
    this.blip(160, 30, 0.5, 'sawtooth', 0.3);
    this.blip(1568, 2093, 0.4, 'sine', 0.15);
  }

  /** Wave clear: a short fanfare. */
  playWaveClear() {
    const notes = [392.0, 523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      window.setTimeout(() => this.blip(freq, freq * 1.01, 0.18, 'square', 0.1), i * 90);
    });
  }

  /** Near miss: a soft whoosh tick that rewards risky play. */
  playNearMiss() {
    this.blip(1200, 500, 0.09, 'sine', 0.1);
  }

  /** Game over: a slow descending line. */
  playGameOver() {
    const notes = [392.0, 329.63, 261.63, 196.0];
    notes.forEach((freq, i) => {
      window.setTimeout(() => this.blip(freq, freq * 0.94, 0.34, 'triangle', 0.2), i * 180);
    });
  }

  /** One sequencer step: a soft pluck plus a bass note every four steps. */
  playMusicStep() {
    if (!this.context || this.muted || !this.musicOn) return;
    const note = NOTE_TABLE[this.musicStep % NOTE_TABLE.length];
    this.blip(note, note, 0.16, 'sine', 0.05);
    if (this.musicStep % 4 === 0) {
      const bass = BASS_TABLE[(this.musicStep / 4 | 0) % BASS_TABLE.length];
      this.blip(bass, bass, 0.3, 'triangle', 0.09);
    }
    this.musicStep += 1;
  }
}
