// Tiny WebAudio synth: no audio files, every sound is a few oscillators.
// Muted until the first user gesture (browser autoplay rules), M toggles.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  card() { tone(520, 0.09, 'triangle', 0.08, 760); },
  hit() { tone(180, 0.12, 'square', 0.07, 70); tone(90, 0.16, 'sine', 0.1, 50); },
  block() { tone(300, 0.1, 'triangle', 0.08, 210); },
  heal() { tone(440, 0.18, 'sine', 0.08, 660); tone(660, 0.22, 'sine', 0.06, 880, 0.07); },
  coin() { tone(990, 0.08, 'square', 0.05); tone(1320, 0.14, 'square', 0.05, null, 0.06); },
  death() { tone(320, 0.35, 'sawtooth', 0.06, 60); },
  buff() { tone(380, 0.14, 'triangle', 0.08, 560); },
  hurt() { tone(140, 0.18, 'sawtooth', 0.09, 80); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, null, i * 0.11)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.09, null, i * 0.16)); },
  click() { tone(700, 0.05, 'triangle', 0.05); },
  toggleMute() { muted = !muted; return muted; },
  isMuted() { return muted; },
};
