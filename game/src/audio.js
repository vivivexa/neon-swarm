// Synthesised sound: every effect is an oscillator or a noise burst shaped by
// an envelope, generated at runtime so the game ships no audio files. A low
// pulsing bass loop runs under the action and tightens as waves climb. The
// context starts on the first user gesture, as browsers require.

export class SoundSynth {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.bassTimer = 0;
    this.bassStep = 0;
    this.intensity = 0;
  }

  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.context = new AudioCtor();
    this.master = this.context.createGain();
    this.master.gain.value = 0.32;
    this.master.connect(this.context.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
    return this.muted;
  }

  tone(frequency, seconds, type, volume, slideTo) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + seconds + 0.02);
  }

  noise(seconds, volume, filterFrequency) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const length = Math.floor(this.context.sampleRate * seconds);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFrequency;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
  }

  shoot() {
    this.tone(880, 0.07, 'square', 0.05, 320);
  }

  enemyHit() {
    this.tone(220, 0.05, 'triangle', 0.06, 140);
  }

  explosion(big) {
    this.noise(big ? 0.5 : 0.22, big ? 0.5 : 0.22, big ? 900 : 1600);
    this.tone(big ? 90 : 140, big ? 0.45 : 0.2, 'sine', 0.3, 40);
  }

  playerHurt() {
    this.tone(300, 0.25, 'sawtooth', 0.22, 70);
    this.noise(0.2, 0.2, 1200);
  }

  dash() {
    this.noise(0.16, 0.12, 2600);
    this.tone(500, 0.14, 'sine', 0.08, 1100);
  }

  pickup() {
    this.tone(660, 0.09, 'sine', 0.14);
    this.tone(990, 0.14, 'sine', 0.12);
  }

  bomb() {
    this.noise(0.8, 0.6, 700);
    this.tone(60, 0.8, 'sine', 0.5, 30);
  }

  waveHorn() {
    this.tone(196, 0.3, 'sawtooth', 0.12);
    this.tone(294, 0.35, 'sawtooth', 0.1);
  }

  bossAlarm() {
    this.tone(440, 0.18, 'square', 0.14, 440);
    this.tone(440, 0.18, 'square', 0.14, 440);
    this.tone(587, 0.3, 'square', 0.14, 587);
  }

  gameOver() {
    this.tone(392, 0.35, 'triangle', 0.18);
    this.tone(311, 0.35, 'triangle', 0.18);
    this.tone(233, 0.7, 'triangle', 0.2, 116);
  }

  updateBass(dt, playing) {
    if (!this.context || this.muted || !playing) return;
    this.bassTimer -= dt;
    if (this.bassTimer > 0) return;
    const tempo = 0.42 - Math.min(0.14, this.intensity * 0.02);
    this.bassTimer = tempo;
    const scale = [55, 55, 65.4, 55, 49, 55, 73.4, 82.4];
    const note = scale[this.bassStep % scale.length];
    this.bassStep += 1;
    this.tone(note, tempo * 0.92, 'triangle', 0.16);
    if (this.bassStep % 4 === 0) this.tone(note * 4, 0.08, 'sine', 0.04);
  }
}
