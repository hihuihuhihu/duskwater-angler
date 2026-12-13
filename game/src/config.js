// Duskwater Angler — species table, upgrades and tuning.
// Every fish is an original invention for this lake: name, colours, habits.

export const SPECIES = [
  { id: 'minnow',  name: 'Pale Minnow',    tier: 0, kg: [0.05, 0.3],  coins: 3,   strength: 0.25, depth: [0.15, 0.45], body: '#b8c9c2', fin: '#7e968c', belly: '#e8f0e9', pattern: 'plain',   blurb: 'A silver flicker that travels in gossiping schools.' },
  { id: 'perch',   name: 'Amber Perch',    tier: 0, kg: [0.2, 0.9],   coins: 8,   strength: 0.4,  depth: [0.25, 0.6],  body: '#d99a3d', fin: '#a86a1e', belly: '#f6dca8', pattern: 'stripes', blurb: 'Striped like late light through the reeds.' },
  { id: 'dace',    name: 'Reed Dace',      tier: 0, kg: [0.15, 0.7],  coins: 7,   strength: 0.35, depth: [0.1, 0.4],   body: '#8fb573', fin: '#5d7f45', belly: '#e3efc8', pattern: 'plain',   blurb: 'Lives where the reeds comb the current.' },
  { id: 'trout',   name: 'Ember Trout',    tier: 1, kg: [0.6, 2.4],   coins: 22,  strength: 0.65, depth: [0.35, 0.75], body: '#c96f4a', fin: '#8f4526', belly: '#f3cf9f', pattern: 'spots',   blurb: 'Speckled with sparks; fights in short, hot runs.' },
  { id: 'pike',    name: 'Fen Pike',       tier: 1, kg: [1.2, 4.5],   coins: 34,  strength: 0.85, depth: [0.3, 0.7],   body: '#5f7d4f', fin: '#3c5531', belly: '#cfdcb4', pattern: 'spots',   blurb: 'A green torpedo with a grin full of needles.' },
  { id: 'catfish', name: 'Mudwhisker',     tier: 1, kg: [1.5, 6.0],   coins: 40,  strength: 0.95, depth: [0.65, 0.95], body: '#6b6257', fin: '#453e35', belly: '#b8ab96', pattern: 'plain',   blurb: 'Bottom-dweller. Pulls like a sunken log that objects.' },
  { id: 'koi',     name: 'Lantern Koi',    tier: 2, kg: [0.8, 3.0],   coins: 85,  strength: 0.7,  depth: [0.2, 0.55],  body: '#e8e2d4', fin: '#d96f32', belly: '#fff7e8', pattern: 'patches', blurb: 'White and ember-orange, glowing in the dusk water.' },
  { id: 'sturgeon',name: 'Old Gravelback', tier: 2, kg: [4.0, 11.0],  coins: 120, strength: 1.25, depth: [0.7, 0.98],  body: '#7a7f85', fin: '#4c5157', belly: '#c9ccd0', pattern: 'ridge',   blurb: 'Armoured, ancient, and in no hurry at all.' },
  { id: 'moonfish',name: 'Moonmoth Fish',  tier: 3, kg: [0.5, 1.8],   coins: 210, strength: 0.9,  depth: [0.15, 0.5],  body: '#aebfe8', fin: '#7286c4', belly: '#eef2ff', pattern: 'glow',    blurb: 'Only rises when the moon touches the water. Wings like moths.' },
  { id: 'king',    name: 'The Dusk King',  tier: 3, kg: [8.0, 16.0],  coins: 420, strength: 1.6,  depth: [0.55, 0.9],  body: '#3d4a7a', fin: '#e0a83c', belly: '#8fa0cc', pattern: 'crown',   blurb: 'One per lake, they say. Crowned in gold, heavy as a secret.' },
];

export const TIER_NAMES = ['Common', 'Uncommon', 'Rare', 'Legendary'];
export const TIER_COLORS = ['#b8c9c2', '#7fc46a', '#5aa7e8', '#e8b13c'];

export const UPGRADES = [
  { id: 'rod',  name: 'Willow Rod',    icon: 'rod',  max: 3, costs: [40, 110, 260],
    desc: ['Reel 25% faster', 'Reel 55% faster', 'Reel 90% faster — a whisper of carbon'] },
  { id: 'line', name: 'Braided Line',  icon: 'line', max: 3, costs: [35, 100, 240],
    desc: ['+30% line strength', '+65% line strength', '+110% line strength — nearly unbreakable'] },
  { id: 'bait', name: 'Glow Bait',     icon: 'bait', max: 3, costs: [45, 130, 300],
    desc: ['Bites come sooner, rarer fish notice you', 'Much rarer fish, faster bites', 'The deep ones come looking for you'] },
];

export const TUNING = {
  daySeconds: 360,          // one dusk of fishing
  goalCoins: 350,           // the day's worth to beat
  waterY: 0.46,             // fraction of height where the surface sits
  dockX: 0.16,              // angler stands here (fraction of width)
  castMin: 0.30, castMax: 0.97,
  biteWindow: 0.85,         // seconds to strike
  tensionSnap: 100,
};

export function speciesById(id) { return SPECIES.find((s) => s.id === id); }

// Pick a species for a cast: deeper water and better bait shift the odds up-tier.
export function rollSpecies(rand, depthFrac, baitLevel) {
  const weights = SPECIES.map((s) => {
    let w = [26, 13, 4.5, 1.1][s.tier];
    const mid = (s.depth[0] + s.depth[1]) / 2;
    w *= 1.6 - Math.abs(mid - depthFrac);            // depth affinity
    if (s.tier >= 2) w *= 1 + baitLevel * 0.9;       // glow bait draws the rare ones
    if (s.tier === 3) w *= 0.35 + baitLevel * 0.45;  // legends stay shy without bait
    return Math.max(w, 0.01);
  });
  let total = weights.reduce((a, b) => a + b, 0);
  let r = rand() * total;
  for (let i = 0; i < SPECIES.length; i++) { r -= weights[i]; if (r <= 0) return SPECIES[i]; }
  return SPECIES[0];
}
