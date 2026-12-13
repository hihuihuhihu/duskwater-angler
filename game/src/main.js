// Duskwater Angler — game state and rules.
// Cast into dusk water, strike when the bobber plunges, then work the fish
// in without snapping the line. Sell the catch, upgrade the tackle, and try
// to beat the day's worth before night falls.

import { SPECIES, TUNING, UPGRADES, rollSpecies } from './config.js';
import { draw, rodTip } from './render.js';
import { ensureAudio, setMuted, isMuted, sfx, startPad } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);

// Seeded RNG so screenshot scenes (and curious players) can replay a lake.
let seed = (parseInt(params.get('seed') || '0', 10) || (Math.random() * 1e9)) >>> 0;
function rand() {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const rr2 = (a, b) => a + rand() * (b - a);

export const G = {
  W: 1280, H: 800, time: 0, state: 'title', panel: null, paused: false,
  mouse: { x: 0, y: 0 }, uiButtons: [], vignette: true,
  dayTime: 0, dayProgress: 0.12, freePlay: false,
  coins: 0, earned: 0, caughtCount: 0, totalKg: 0,
  bestKg: 0, bestName: '', bestSpecies: null, lastSpecies: null,
  log: [], upgrades: { rod: 0, line: 0, bait: 0 },
  aimX: 0.62, power: 0, powerDir: 1,
  castAnim: null, bobber: null, nibble: 0,
  biteAt: 0, biteDeadline: 0, pendingSpecies: null, pendingDepth: 0.5,
  fight: null, tension: 0, reeling: false,
  lastCatch: null, toast: null,
  ambient: [], particles: [], ripples: [], floaters: [], bubbles: [],
  stars: [], clouds: [], rocks: [], weeds: [],
};

function makeScenery() {
  G.stars = Array.from({ length: 130 }, () => ({ x: rand(), y: rand(), r: rr2(0.6, 1.9), tw: rr2(0, 7) }));
  G.clouds = Array.from({ length: 6 }, () => ({ x: rand(), y: rr2(0.05, 0.3), w: rr2(0.1, 0.22), speed: rr2(0.002, 0.006) }));
  G.rocks = Array.from({ length: 9 }, () => ({ x: rr2(0.04, 0.98), w: rr2(0.02, 0.055), h: rr2(0.012, 0.03) }));
  G.weeds = Array.from({ length: 16 }, () => ({ x: rr2(0.03, 0.99), h: rr2(0.06, 0.17), phase: rr2(0, 7) }));
  G.bubbles = Array.from({ length: 26 }, () => ({ x: rand(), y: rr2(0.55, 0.98), r: rr2(1, 3.2), speed: rr2(0.008, 0.03) }));
  G.ambient = Array.from({ length: 14 }, () => {
    const sp = SPECIES[Math.floor(rand() * 6)]; // everyday fish live here
    return {
      species: sp, x: rand(), depth: rr2(sp.depth[0], sp.depth[1]),
      dir: rand() < 0.5 ? -1 : 1, speed: rr2(0.012, 0.035),
      len: rr2(0.035, 0.075), phase: rr2(0, 7),
    };
  });
}
makeScenery();

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  G.W = window.innerWidth; G.H = window.innerHeight;
  canvas.width = G.W * dpr; canvas.height = G.H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function say(str) { statusEl.textContent = str; }
function toast(str, seconds = 2.4) { G.toast = { str, until: G.time + seconds }; }
function floater(str, x, y, color = '#ffd98a', size = 22) {
  G.floaters.push({ str, x, y, color, size, age: 0, life: 1.6 });
}
function splash(x, y, n = 22, power = 1) {
  for (let i = 0; i < n; i++) {
    G.particles.push({
      x, y, vx: rr2(-90, 90) * power, vy: rr2(-230, -60) * power,
      r: rr2(1.6, 4.2), age: 0, life: rr2(0.4, 0.9), color: '#dff2ff',
    });
  }
  G.ripples.push({ x, y: y + 3, r: 8, age: 0, life: 1.4 });
  G.ripples.push({ x, y: y + 3, r: 2, age: -0.18, life: 1.4 });
}

// ------------------------------------------------------------- game flow
function startDay() {
  G.coins = 0; G.earned = 0; G.caughtCount = 0; G.totalKg = 0;
  G.bestKg = 0; G.bestName = ''; G.bestSpecies = null; G.lastSpecies = null;
  G.log = []; G.upgrades = { rod: 0, line: 0, bait: 0 };
  G.dayTime = 0; G.freePlay = false; G.panel = null;
  G.state = 'aim';
  say('A new dusk. Aim with the mouse, hold to charge, release to cast.');
  toast('🌇 Earn 350¢ before dark — good fishing!', 3.2);
}

function beginCharge() {
  if (G.state !== 'aim' || G.panel) return;
  G.state = 'charging'; G.power = 0; G.powerDir = 1;
}
function releaseCast() {
  if (G.state !== 'charging') return;
  const tip = rodTip(G);
  // power stretches the cast past the aim marker; depth grows with distance
  const targetX = Math.min(TUNING.castMax,
    TUNING.castMin + (G.aimX - TUNING.castMin) * (0.45 + G.power * 0.85));
  G.castAnim = {
    t: 0, dur: 0.75,
    x0: tip.x, y0: tip.y,
    x1: targetX * G.W, y1: G.H * TUNING.waterY + 4,
    x: tip.x, y: tip.y, targetX,
  };
  G.state = 'casting';
  sfx.cast();
}
function landCast() {
  const a = G.castAnim;
  G.bobber = { x: a.x1, y: a.y1 };
  G.pendingDepth = Math.min(0.97, 0.18 + (a.targetX - TUNING.castMin) / (TUNING.castMax - TUNING.castMin) * 0.8);
  G.pendingSpecies = rollSpecies(rand, G.pendingDepth, G.upgrades.bait);
  const wait = Math.max(1.1, rr2(2.2, 6.5) - G.upgrades.bait * 0.9);
  G.biteAt = G.time + wait;
  G.nibble = 0;
  G.state = 'waiting';
  splash(a.x1, a.y1, 20, 0.9);
  sfx.splash();
  say('The bobber settles. Wait for the bite.');
}
function strike() {
  if (G.state === 'bite') {
    const sp = G.pendingSpecies;
    const kg = rr2(sp.kg[0], sp.kg[1]);
    G.fight = {
      species: sp, kg,
      x: G.bobber.x, y: G.H * TUNING.waterY + G.pendingDepth * G.H * 0.34,
      dir: -1, angle: 0, distance: 1,
      runTimer: rr2(1.2, 2.6), running: false, runLeft: 0,
      surge: 0,
    };
    G.tension = 18;
    G.state = 'reeling';
    splash(G.bobber.x, G.H * TUNING.waterY + 4, 30, 1.25);
    sfx.hook(); sfx.splash(true);
    say(`Hooked a ${sp.name}! Hold to reel, release when it runs.`);
    G.bobber = null;
  } else if (G.state === 'waiting') {
    // struck at nothing: the fish spook, the bobber comes back
    toast('Too soon! Nothing there — cast again.', 1.8);
    sfx.plip();
    G.state = 'aim'; G.bobber = null;
  }
}
function landFish() {
  const f = G.fight;
  const coins = Math.max(1, Math.round(f.species.coins * (0.55 + f.kg / f.species.kg[1] * 0.9)));
  const cm = Math.round(14 + Math.pow(f.kg, 0.42) * 26);
  const isRecord = f.kg > G.bestKg && G.caughtCount > 0;
  const record = { species: f.species, kg: f.kg, cm, coins, at: G.time, isRecord };
  G.log.push(record);
  G.caughtCount += 1;
  G.totalKg += f.kg;
  G.coins += coins; G.earned += coins;
  G.lastCatch = record; G.lastSpecies = f.species;
  if (f.kg > G.bestKg) { G.bestKg = f.kg; G.bestName = f.species.name; G.bestSpecies = f.species; }
  G.fight = null; G.tension = 0;
  G.state = 'caught';
  G.caughtUntil = G.time + 3.4;
  splash(G.W * 0.27, G.H * TUNING.waterY, 36, 1.4);
  for (let i = 0; i < 26; i++) {
    G.particles.push({
      x: G.W / 2 + rr2(-160, 160), y: G.H * 0.3 + rr2(-40, 60),
      vx: rr2(-40, 40), vy: rr2(-30, 90), r: rr2(2, 4.5),
      age: 0, life: rr2(0.7, 1.5),
      color: ['#ffd98a', '#7fc46a', '#5aa7e8', '#ff9a8a'][i % 4],
    });
  }
  floater(`+${coins}¢`, G.W * 0.27, G.H * TUNING.waterY - 70);
  sfx.caught(f.species.tier); sfx.coin();
  say(`Caught a ${f.species.name}, ${f.kg.toFixed(1)} kilograms, sold for ${coins} coins. ${G.caughtCount} caught today.`);
  saveBest();
}
function loseFish(reason) {
  const name = G.fight ? G.fight.species.name : 'fish';
  G.fight = null; G.tension = 0; G.state = 'aim';
  if (reason === 'snap') { toast(`💥 The line snapped! The ${name} is gone.`, 2.8); sfx.snap(); }
  else { toast(`The ${name} slipped the hook…`, 2.4); sfx.escape(); }
  say(`Lost the ${name}. Cast again.`);
}
function buyUpgrade(id) {
  const up = UPGRADES.find((u) => u.id === id);
  const lvl = G.upgrades[id];
  if (!up || lvl >= up.max) return;
  const cost = up.costs[lvl];
  if (G.coins < cost) { sfx.deny(); toast('Not enough coins yet — catch more fish!', 2); return; }
  G.coins -= cost;
  G.upgrades[id] += 1;
  sfx.buy();
  toast(`${up.name} upgraded to level ${G.upgrades[id]}!`, 2.2);
  say(`${up.name} level ${G.upgrades[id]}.`);
}
function saveBest() {
  try {
    const prev = JSON.parse(localStorage.getItem('duskwater-best') || '{}');
    if (G.earned > (prev.earned || 0)) {
      localStorage.setItem('duskwater-best', JSON.stringify({ earned: G.earned, caught: G.caughtCount }));
    }
  } catch { /* private mode: no persistence, no problem */ }
}

// ------------------------------------------------------------- input
function press() {
  ensureAudio(); startPad();
  if (G.paused) return;
  // UI buttons first
  for (const b of G.uiButtons) {
    if (!b.disabled && G.mouse.x >= b.x && G.mouse.x <= b.x + b.w && G.mouse.y >= b.y && G.mouse.y <= b.y + b.h) {
      handleButton(b.id);
      return;
    }
  }
  if (G.panel) return;
  if (G.state === 'title') { startDay(); return; }
  if (G.state === 'aim') beginCharge();
  else if (G.state === 'waiting' || G.state === 'bite') strike();
  else if (G.state === 'reeling') G.reeling = true;
  else if (G.state === 'caught') { G.state = 'aim'; }
}
function release() {
  if (G.state === 'charging') releaseCast();
  G.reeling = false;
}
function handleButton(id) {
  ensureAudio(); startPad();
  if (id === 'start') { sfx.ui(); startDay(); }
  else if (id === 'log') { G.panel = G.panel === 'log' ? null : 'log'; sfx.ui(); }
  else if (id === 'shop') { G.panel = G.panel === 'shop' ? null : 'shop'; sfx.ui(); }
  else if (id === 'close') { G.panel = null; sfx.ui(); }
  else if (id === 'again') { sfx.ui(); startDay(); }
  else if (id === 'freeplay') {
    G.freePlay = true; G.state = 'aim'; sfx.ui();
    toast('🌙 Free fishing — the legends bite best at night.', 3);
  } else if (id.startsWith('buy:')) buyUpgrade(id.slice(4));
}
canvas.addEventListener('pointermove', (e) => {
  G.mouse.x = e.clientX; G.mouse.y = e.clientY;
  if (G.state === 'aim' || G.state === 'charging') {
    G.aimX = Math.max(TUNING.castMin, Math.min(TUNING.castMax, e.clientX / G.W));
  }
});
canvas.addEventListener('pointerdown', (e) => { G.mouse.x = e.clientX; G.mouse.y = e.clientY; press(); });
window.addEventListener('pointerup', release);
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') { e.preventDefault(); press(); }
  else if (k === 'l') handleButton('log');
  else if (k === 'b') handleButton('shop');
  else if (k === 'escape') G.panel = null;
  else if (k === 'p' && G.state !== 'title') G.paused = !G.paused;
  else if (k === 'm') { setMuted(!isMuted()); toast(isMuted() ? '🔇 Sound off' : '🔊 Sound on', 1.4); }
  else if (k === 'arrowleft' || k === 'a') G.aimX = Math.max(TUNING.castMin, G.aimX - 0.04);
  else if (k === 'arrowright' || k === 'd') G.aimX = Math.min(TUNING.castMax, G.aimX + 0.04);
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ') release();
});

// ------------------------------------------------------------- simulation
let reelTickAt = 0;
function update(dt) {
  G.time += dt;
  // ambient life always swims, even behind the title
  for (const f of G.ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1.08) { f.x = 1.08; f.dir = -1; }
    if (f.x < 0.02) { f.x = 0.02; f.dir = 1; }
  }
  for (const b of G.bubbles) {
    b.y -= b.speed * dt;
    if (b.y < TUNING.waterY + 0.02) { b.y = rr2(0.8, 0.98); b.x = rand(); }
  }
  for (const p of G.particles) {
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt;
  }
  G.particles = G.particles.filter((p) => p.age < p.life);
  for (const r of G.ripples) { r.age += dt; if (r.age > 0) r.r += dt * 95; }
  G.ripples = G.ripples.filter((r) => r.age < r.life);
  for (const f of G.floaters) f.age += dt;
  G.floaters = G.floaters.filter((f) => f.age < f.life);
  if (G.nibble > 0) G.nibble -= dt;

  if (G.state === 'title' || G.paused || G.panel) return;

  if (!G.freePlay && G.state !== 'dayend') {
    G.dayTime += dt;
    G.dayProgress = 0.12 + Math.min(1, G.dayTime / TUNING.daySeconds) * 0.88;
    if (G.dayTime >= TUNING.daySeconds && G.state !== 'reeling' && G.state !== 'caught') {
      G.state = 'dayend'; G.bobber = null; G.fight = null;
      sfx.dayEnd(G.earned >= TUNING.goalCoins);
      say('Night has fallen. The day is done.');
      return;
    }
  } else if (G.freePlay) {
    G.dayProgress = Math.min(1, G.dayProgress + dt * 0.004);
  }

  switch (G.state) {
    case 'charging':
      G.power += G.powerDir * dt * 1.15;
      if (G.power >= 1) { G.power = 1; G.powerDir = -1; }
      if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
      break;
    case 'casting': {
      const a = G.castAnim;
      a.t += dt;
      const t = Math.min(1, a.t / a.dur);
      a.x = a.x0 + (a.x1 - a.x0) * t;
      a.y = a.y0 + (a.y1 - a.y0) * t - Math.sin(t * Math.PI) * G.H * 0.22;
      if (t >= 1) landCast();
      break;
    }
    case 'waiting': {
      // teasing nibbles before the real bite
      if (G.time > G.biteAt - 1.4 && rand() < dt * 1.6) {
        G.nibble = 0.22; sfx.plip();
        G.ripples.push({ x: G.bobber.x, y: G.bobber.y + 3, r: 5, age: 0, life: 0.9 });
      }
      if (G.time >= G.biteAt) {
        G.state = 'bite';
        G.biteDeadline = G.time + TUNING.biteWindow + G.upgrades.bait * 0.06;
        splash(G.bobber.x, G.bobber.y, 12, 0.8);
        sfx.bite();
        say('A bite! Strike now!');
      }
      break;
    }
    case 'bite':
      if (G.time > G.biteDeadline) {
        toast('It spat the hook… wait for the ! and strike fast.', 2.2);
        sfx.escape();
        G.state = 'aim'; G.bobber = null;
      }
      break;
    case 'reeling': {
      const f = G.fight;
      const strength = f.species.strength * (0.7 + f.kg / f.species.kg[1] * 0.6);
      // the fish alternates: cruising, then a hard run away
      f.runTimer -= dt;
      if (!f.running && f.runTimer <= 0) {
        f.running = true; f.runLeft = rr2(0.7, 1.5) * (0.6 + strength * 0.5);
        splash(f.x, G.H * TUNING.waterY + 2, 10, 0.7);
      } else if (f.running) {
        f.runLeft -= dt;
        if (f.runLeft <= 0) { f.running = false; f.runTimer = rr2(1.4, 3.2); }
      }
      const lineCap = 1 + G.upgrades.line * 0.38;
      if (G.reeling) {
        const reelSpeed = (0.20 + G.upgrades.rod * 0.055) / (0.55 + strength * 0.75);
        if (!G.shotMode) f.distance -= reelSpeed * dt * (f.running ? 0.25 : 1);
        if (!G.shotMode) G.tension += dt * (19 + strength * 23) * (f.running ? 2.0 : 1) / lineCap;
        if (G.time > reelTickAt) { sfx.reelTick(); reelTickAt = G.time + 0.07; }
        if (G.tension > 72 && rand() < dt * 3) sfx.strain();
      } else {
        if (!G.shotMode) G.tension -= dt * 50;
        if (f.running && !G.shotMode) f.distance += dt * 0.045 * strength; // it takes line back
      }
      if (f.running && !G.reeling) G.tension += dt * 7 * strength / lineCap;
      G.tension = Math.max(0, G.tension);
      f.distance = Math.min(1.12, f.distance);
      // place the fish: distance maps from the cast point to the dock
      const dockX = G.W * 0.27;
      const farX = G.W * (0.45 + G.pendingDepth * 0.45);
      const targetX = dockX + (farX - dockX) * Math.max(0, f.distance);
      const baseY = G.H * TUNING.waterY + G.pendingDepth * G.H * 0.36 * Math.max(0.25, f.distance);
      f.x += (targetX - f.x) * Math.min(1, dt * 5) + Math.sin(G.time * 7) * 26 * dt * (f.running ? 2.4 : 1);
      f.y += (baseY + Math.sin(G.time * 3.1) * 12 - f.y) * Math.min(1, dt * 4);
      f.angle = Math.sin(G.time * 6) * 0.14 + (f.running ? 0.1 : -0.05);
      f.dir = f.running ? 1 : -1;
      if (rand() < dt * (f.running ? 9 : 3)) {
        G.ripples.push({ x: f.x, y: G.H * TUNING.waterY + 4, r: 6, age: 0, life: 1 });
      }
      if (G.tension >= TUNING.tensionSnap) loseFish('snap');
      else if (f.distance <= 0.02) landFish();
      else if (f.distance >= 1.12) loseFish('escape');
      break;
    }
    case 'caught':
      if (G.time > G.caughtUntil) G.state = 'aim';
      break;
    default:
      break;
  }
}

// ------------------------------------------------------------- main loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!G.paused) update(dt);
  else G.time += 0; // frozen
  draw(ctx, G);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Screenshot scenes (?shot=cover|reel|caught|shop&seed=1) stage a real
// moment of play from a fixed seed; see shots.js.
if (params.get('shot')) {
  G.shotMode = true;
  stageShot(G, params.get('shot'), { rand, rr2, splash, floater, SPECIES });
  // let the staged scene settle a few frames, then signal the capture tool
  let frames = 0;
  const settle = () => { if (++frames > 24) window.__shotReady = true; else requestAnimationFrame(settle); };
  requestAnimationFrame(settle);
}
