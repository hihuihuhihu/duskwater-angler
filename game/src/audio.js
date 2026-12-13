// Tiny WebAudio synth: splashes, reel clicks, chimes and a soft dusk pad.
// No audio files — everything is generated, so the game stays offline.

let ctx = null;
let muted = false;
let padNodes = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  return ctx;
}
export function setMuted(m) { muted = m; if (m) stopPad(); }
export function isMuted() { return muted; }

function tone(freq, dur, { type = 'sine', gain = 0.15, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.05);
}

function noise(dur, { gain = 0.12, freq = 900, q = 0.7, delay = 0, slideTo = 0 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, (dur * ctx.sampleRate) | 0);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = q;
  if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  cast()    { noise(0.35, { gain: 0.05, freq: 1600, slideTo: 500 }); },
  splash(big = false) { noise(big ? 0.5 : 0.28, { gain: big ? 0.22 : 0.12, freq: 700, slideTo: 220 }); tone(180, 0.18, { gain: 0.05, slide: -90 }); },
  plip()    { tone(620, 0.12, { gain: 0.06, slide: -320 }); },
  bite()    { tone(880, 0.1, { type: 'triangle', gain: 0.14 }); tone(1174, 0.14, { type: 'triangle', gain: 0.14, delay: 0.09 }); },
  hook()    { noise(0.2, { gain: 0.16, freq: 500, slideTo: 180 }); tone(240, 0.2, { type: 'triangle', gain: 0.1, slide: 160 }); },
  reelTick() { tone(1400 + Math.random() * 500, 0.03, { type: 'square', gain: 0.018 }); },
  strain()  { tone(90, 0.25, { type: 'sawtooth', gain: 0.045, slide: 40 }); },
  snap()    { noise(0.15, { gain: 0.2, freq: 2400, q: 2 }); tone(1200, 0.3, { gain: 0.08, slide: -1000 }); },
  escape()  { noise(0.4, { gain: 0.1, freq: 600, slideTo: 200 }); tone(392, 0.35, { type: 'triangle', gain: 0.07, slide: -140 }); },
  caught(tier = 0) {
    const base = [523, 587, 698, 880][tier] || 523;
    [0, 4, 7, 12].forEach((semi, i) =>
      tone(base * Math.pow(2, semi / 12), 0.34, { type: 'triangle', gain: 0.11, delay: i * 0.09 }));
    if (tier >= 2) [16, 19, 24].forEach((semi, i) =>
      tone(base * Math.pow(2, semi / 12), 0.5, { type: 'sine', gain: 0.09, delay: 0.36 + i * 0.1 }));
  },
  coin()    { tone(1568, 0.09, { type: 'square', gain: 0.045 }); tone(2093, 0.16, { type: 'square', gain: 0.045, delay: 0.07 }); },
  buy()     { sfx.coin(); tone(784, 0.2, { type: 'triangle', gain: 0.09, delay: 0.12 }); },
  deny()    { tone(196, 0.18, { type: 'triangle', gain: 0.09 }); tone(147, 0.24, { type: 'triangle', gain: 0.09, delay: 0.13 }); },
  ui()      { tone(740, 0.06, { type: 'triangle', gain: 0.05 }); },
  dayEnd(win) {
    (win ? [523, 659, 784, 1046] : [440, 392, 330, 262]).forEach((f, i) =>
      tone(f, 0.55, { type: 'triangle', gain: 0.1, delay: i * 0.16 }));
  },
};

// A barely-there two-chord pad under the evening, plus slow water lapping.
export function startPad() {
  if (!ctx || muted || padNodes) return;
  const gain = ctx.createGain(); gain.gain.value = 0.0;
  gain.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 2.5);
  gain.connect(ctx.destination);
  const oscs = [196, 246.9, 293.7].map((f) => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05 + Math.random() * 0.05;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 1.6;
    lfo.connect(lfoGain).connect(o.frequency);
    o.connect(gain); o.start(); lfo.start();
    return { o, lfo };
  });
  padNodes = { gain, oscs };
}
export function stopPad() {
  if (!padNodes || !ctx) return;
  const { gain, oscs } = padNodes; padNodes = null;
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
  setTimeout(() => oscs.forEach(({ o, lfo }) => { try { o.stop(); lfo.stop(); } catch {} }), 800);
}
