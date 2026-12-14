// Every sound is synthesized: water, line, reel and market bells.
// No audio files, no network — just oscillators and filtered noise.

let ctx = null;
let master = null;

export function wakeAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, vol, filterFreq, delay = 0, type = 'lowpass') {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

export const sfx = {
  castWhoosh() { noise(0.35, 0.16, 1800, 0, 'bandpass'); },
  splash(big = false) {
    noise(big ? 0.5 : 0.28, big ? 0.4 : 0.22, 900);
    tone(big ? 220 : 330, 0.18, 'sine', 0.1, 90);
  },
  nibble() { tone(880, 0.07, 'triangle', 0.08); },
  bite() { tone(1320, 0.12, 'square', 0.12); tone(1760, 0.16, 'square', 0.1, null, 0.07); },
  hook() { noise(0.15, 0.3, 2400, 0, 'bandpass'); tone(520, 0.14, 'triangle', 0.16, 780); },
  reelClick() { noise(0.03, 0.1, 3800, 0, 'highpass'); },
  lineStrain() { tone(140, 0.22, 'sawtooth', 0.05, 190); },
  snap() { noise(0.12, 0.4, 3000, 0, 'highpass'); tone(900, 0.25, 'triangle', 0.14, 200); },
  escape() { noise(0.4, 0.25, 700); tone(400, 0.3, 'sine', 0.1, 160); },
  catchJingle(rare = false) {
    const notes = rare ? [659, 784, 988, 1319, 1568] : [523, 659, 784, 1047];
    notes.forEach((f, i) => tone(f, 0.34, 'triangle', 0.16, null, i * 0.09));
    noise(0.45, 0.18, 1100, 0.02);
  },
  coin() { tone(1568, 0.1, 'square', 0.07); tone(2093, 0.18, 'square', 0.07, null, 0.06); },
  buy() { sfx.coin(); tone(1047, 0.2, 'triangle', 0.12, null, 0.12); },
  denied() { tone(220, 0.16, 'square', 0.08); tone(196, 0.2, 'square', 0.08, null, 0.1); },
  bell() { tone(1175, 0.8, 'sine', 0.12); tone(1760, 0.6, 'sine', 0.05); },
};
