// Screenshot scenes: stage real moments of play from a fixed seed so the
// entry's screenshots are honest renders of the game's own code.
//   ?shot=cover  — mid-fight with a Lantern Koi, tension high, catch counted
//   ?shot=caught — the catch card for a Moonmoth Fish
//   ?shot=shop   — the tackle shop after a good evening
//   ?shot=log    — the catch log: what the day was worth

import { TUNING } from './config.js';

function seedProgress(G, SPECIES) {
  const byId = (id) => SPECIES.find((s) => s.id === id);
  G.log = [
    { species: byId('perch'), kg: 0.62, cm: 31, coins: 9, at: 0 },
    { species: byId('trout'), kg: 1.84, cm: 47, coins: 26, at: 0 },
    { species: byId('dace'), kg: 0.41, cm: 28, coins: 8, at: 0 },
    { species: byId('pike'), kg: 3.27, cm: 68, coins: 41, at: 0 },
    { species: byId('koi'), kg: 2.15, cm: 55, coins: 98, at: 0 },
  ];
  G.caughtCount = G.log.length;
  G.totalKg = G.log.reduce((a, c) => a + c.kg, 0);
  G.earned = G.log.reduce((a, c) => a + c.coins, 0);
  G.coins = 142;
  G.bestKg = 3.27; G.bestName = 'Fen Pike'; G.bestSpecies = byId('pike');
  G.lastSpecies = byId('koi');
  G.upgrades = { rod: 1, line: 1, bait: 1 };
  G.dayTime = 150;
  G.dayProgress = 0.42;
  return byId;
}

export function stageShot(G, name, { splash, SPECIES }) {
  const byId = seedProgress(G, SPECIES);
  const top = G.H * TUNING.waterY;
  if (name === 'cover') {
    // The fight: a Lantern Koi on the line, rod bent, tension in the amber.
    G.state = 'reeling';
    G.pendingDepth = 0.55;
    G.fight = {
      species: byId('koi'), kg: 2.6,
      x: G.W * 0.63, y: top + G.H * 0.17,
      dir: 1, angle: 0.08, distance: 0.52,
      runTimer: 9, running: true, runLeft: 9, surge: 0,
    };
    G.tension = 68;
    G.reeling = false;
    splash(G.W * 0.63, top + 4, 26, 1.1);
    splash(G.W * 0.55, top + 4, 12, 0.7);
    G.dayProgress = 0.30; G.dayTime = 95;
  } else if (name === 'caught') {
    const moon = byId('moonfish');
    G.state = 'caught';
    G.dayProgress = 0.78;
    G.dayTime = 285;
    const record = { species: moon, kg: 1.42, cm: 44, coins: 238, at: -2, isRecord: false };
    G.log.push(record);
    G.caughtCount = G.log.length;
    G.totalKg += record.kg;
    G.earned += record.coins;
    G.coins += record.coins;
    G.lastCatch = record;
    G.lastSpecies = moon;
    G.caughtUntil = 9999;
    splash(G.W * 0.27, top, 30, 1.3);
  } else if (name === 'shop') {
    G.state = 'aim';
    G.panel = 'shop';
    G.coins = 286;
    G.aimX = 0.66;
  } else if (name === 'log') {
    G.state = 'aim';
    G.panel = 'log';
    G.dayProgress = 0.6;
    G.dayTime = 215;
  } else {
    G.state = 'title';
  }
}
