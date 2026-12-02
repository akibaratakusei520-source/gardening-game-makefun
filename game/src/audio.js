// Sprout Hollow — sound: a pocket WebAudio synth, no audio files.
// One file, one job: every blip the game makes. It stays silent until the
// first click or key, so the browser's autoplay rules are never a problem.
let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.08, when = 0, slideTo = null) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function splash() {
  const ac = ensure();
  if (!ac || muted) return;
  const dur = 0.25;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) * 0.5;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1200;
  const gain = ac.createGain();
  gain.gain.value = 0.12;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

const SOUNDS = {
  click: () => tone(660, 0.06, 'triangle', 0.05),
  plant: () => { tone(300, 0.12, 'sine', 0.09, 0, 520); tone(520, 0.1, 'sine', 0.06, 0.08); },
  water: () => { splash(); tone(420, 0.2, 'sine', 0.04, 0.02, 300); },
  harvest: () => { tone(523, 0.1, 'triangle', 0.08); tone(784, 0.14, 'triangle', 0.08, 0.08); },
  coin: () => { tone(988, 0.09, 'square', 0.04); tone(1319, 0.16, 'square', 0.04, 0.07); },
  shovel: () => tone(180, 0.12, 'sawtooth', 0.05, 0, 90),
  error: () => tone(160, 0.15, 'square', 0.05, 0, 120),
  night: () => { tone(392, 0.25, 'sine', 0.06); tone(330, 0.3, 'sine', 0.06, 0.2); tone(262, 0.4, 'sine', 0.06, 0.4); },
  start: () => { tone(523, 0.12, 'triangle', 0.07); tone(659, 0.12, 'triangle', 0.07, 0.1); tone(784, 0.2, 'triangle', 0.07, 0.2); },
  win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, i * 0.13)); },
  lose: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sine', 0.06, i * 0.16)); },
};

/** Play a named sound. `game` carries the mute flag the player toggles. */
export function playSound(game, name) {
  muted = !!game.muted;
  if (muted) return;
  ensure();
  const fn = SOUNDS[name];
  if (fn) fn();
}
