// species.js — the ten fish of Lanternlight Lake, the three baits, and the
// weighted roll that decides what just bit. Every species has its own body
// colours, pattern, silhouette tweaks, favourite bait, depth and time of day,
// so *where* and *when* you cast matters as much as how well you fight.


const BAITS = [
  {
    id: 'crumb', name: 'Honey Crumb', key: '1', depth: 'shallow',
    blurb: 'Sweet bread balls. Small fish near the surface love them.',
    color: '#f2c879', glow: '#ffe9b0',
  },
  {
    id: 'worm', name: 'Glow Worm', key: '2', depth: 'mid',
    blurb: 'A lantern-lit worm for the middle water. The all-rounder.',
    color: '#b7f26d', glow: '#e4ffb8',
  },
  {
    id: 'lure', name: 'Ember Lure', key: '3', depth: 'deep',
    blurb: 'A sinking ember-bright spoon. Big, deep, suspicious fish only.',
    color: '#ff8a4c', glow: '#ffc46b',
  },
];

// rarity: 0 common .. 4 legendary. `activity` is a list of [dayT, weight]
// control points: how keen the species is at each point of the day.
const SPECIES = [
  {
    id: 'minnow', name: 'Dawn Minnow', rarity: 0, rarityName: 'Common',
    kg: [0.04, 0.22], coinsPerKg: 90, strength: 0.25, stamina: 14,
    body: '#cfe3ea', belly: '#f4fbff', fin: '#9fc4d4', accent: '#ffb35c',
    pattern: 'stripe', length: 0.62, depth: 'shallow', bait: 'crumb',
    activity: [[0, 1.4], [0.3, 1.0], [0.7, 0.7], [1, 1.2]],
    note: 'First to wake, first to bite. The lake\'s breakfast bell.',
  },
  {
    id: 'perch', name: 'Pebble Perch', rarity: 0, rarityName: 'Common',
    kg: [0.18, 0.85], coinsPerKg: 110, strength: 0.4, stamina: 22,
    body: '#8fae6b', belly: '#eef3d2', fin: '#e08a4c', accent: '#4c6b3a',
    pattern: 'bands', length: 0.8, depth: 'shallow', bait: 'crumb',
    activity: [[0, 0.9], [0.35, 1.3], [0.7, 1.1], [1, 0.6]],
    note: 'Hovers over the warm stones by the dock, picking fights.',
  },
  {
    id: 'trout', name: 'Ribbon Trout', rarity: 1, rarityName: 'Uncommon',
    kg: [0.4, 1.9], coinsPerKg: 150, strength: 0.65, stamina: 34,
    body: '#7fb7c9', belly: '#fdf3e3', fin: '#e88ca0', accent: '#e86a8a',
    pattern: 'spots', length: 1.0, depth: 'mid', bait: 'worm',
    activity: [[0, 1.3], [0.4, 0.8], [0.75, 0.9], [1, 1.4]],
    note: 'Wears a pink ribbon down each flank. Leaps for joy, then spite.',
  },
  {
    id: 'koi', name: 'Ember Koi', rarity: 1, rarityName: 'Uncommon',
    kg: [0.6, 2.6], coinsPerKg: 175, strength: 0.6, stamina: 40,
    body: '#f6ead8', belly: '#fffaf0', fin: '#f0913c', accent: '#d84f2a',
    pattern: 'patches', length: 1.02, depth: 'shallow', bait: 'crumb',
    activity: [[0, 0.7], [0.45, 1.3], [0.8, 1.0], [1, 0.5]],
    note: 'An escaped ornamental, now feral and extremely smug.',
  },
  {
    id: 'catfish', name: 'Mist Catfish', rarity: 2, rarityName: 'Rare',
    kg: [1.2, 4.8], coinsPerKg: 140, strength: 0.95, stamina: 58,
    body: '#5d6b7a', belly: '#cfd8dc', fin: '#46525e', accent: '#2e3944',
    pattern: 'plain', length: 1.12, depth: 'deep', bait: 'worm', whiskers: true,
    activity: [[0, 1.1], [0.4, 0.5], [0.8, 0.8], [1, 1.5]],
    note: 'Feels its way through the mist with whiskers like wet string.',
  },
  {
    id: 'eel', name: 'Glass Eel', rarity: 2, rarityName: 'Rare',
    kg: [0.3, 1.4], coinsPerKg: 320, strength: 0.8, stamina: 36,
    body: '#bfe8dd', belly: '#eafff6', fin: '#7fcbb4', accent: '#3f9d84',
    pattern: 'glowline', length: 1.45, depth: 'deep', bait: 'worm', slender: 0.42,
    activity: [[0, 0.6], [0.5, 0.5], [0.85, 1.2], [1, 1.6]],
    note: 'Nearly transparent. You mostly catch the idea of an eel.',
  },
  {
    id: 'bass', name: 'Sunscale Bass', rarity: 2, rarityName: 'Rare',
    kg: [0.9, 3.6], coinsPerKg: 210, strength: 1.05, stamina: 52,
    body: '#c9a44c', belly: '#f7ecc8', fin: '#8a6d2a', accent: '#6e5518',
    pattern: 'scales', length: 1.0, depth: 'mid', bait: 'lure',
    activity: [[0, 0.6], [0.4, 1.2], [0.7, 1.4], [1, 0.7]],
    note: 'Every scale a tiny coin. It knows. It charges accordingly.',
  },
  {
    id: 'pike', name: 'Moonfin Pike', rarity: 3, rarityName: 'Epic',
    kg: [1.8, 6.5], coinsPerKg: 260, strength: 1.35, stamina: 74,
    body: '#4e7d8c', belly: '#e8f2f0', fin: '#d9e6ea', accent: '#bfe3ee',
    pattern: 'spots', length: 1.35, depth: 'mid', bait: 'lure', slender: 0.62, snout: true,
    activity: [[0, 1.2], [0.45, 0.6], [0.8, 0.9], [1, 1.5]],
    note: 'A silver torpedo with opinions. Surges without warning.',
  },
  {
    id: 'sturgeon', name: 'Aurora Sturgeon', rarity: 3, rarityName: 'Epic',
    kg: [3.5, 11], coinsPerKg: 300, strength: 1.55, stamina: 96,
    body: '#6b7fae', belly: '#e6ecfa', fin: '#8fd8c9', accent: '#c99df0',
    pattern: 'glowline', length: 1.3, depth: 'deep', bait: 'lure', plates: true,
    activity: [[0, 0.8], [0.5, 0.55], [0.85, 1.1], [1, 1.4]],
    note: 'Armoured in river-light. Older than the dock, possibly the lake.',
  },
  {
    id: 'leviathan', name: 'Old Lantern', rarity: 4, rarityName: 'Legendary',
    kg: [8, 22], coinsPerKg: 420, strength: 1.9, stamina: 140,
    body: '#3c4a6b', belly: '#f2d492', fin: '#ffb35c', accent: '#ffd98a',
    pattern: 'lantern', length: 1.5, depth: 'deep', bait: 'lure', whiskers: true, plates: true,
    activity: [[0, 0.5], [0.5, 0.25], [0.9, 1.0], [1, 1.8]],
    note: 'The keeper swears its belly glows like a lit lantern at dusk.',
  },
];

const RARITY_COLORS = ['#b8c9d4', '#8fd694', '#6fc3e7', '#c99df0', '#ffd166'];
const speciesById = (id) => SPECIES.find((s) => s.id === id);

function activityAt(sp, dayT) {
  const pts = sp.activity;
  if (dayT <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (dayT <= pts[i][0]) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      return lerp(y0, y1, (dayT - x0) / (x1 - x0));
    }
  }
  return pts[pts.length - 1][1];
}

// Base encounter weights by rarity before bait/depth/time modifiers.
const RARITY_WEIGHT = [100, 52, 24, 9, 2.2];

// Decide what bit. `distanceM` is how far the cast landed: far casts reach
// deeper, older water. `lureLevel` is the shop upgrade (0..3).
function rollSpecies(G, distanceM) {
  const bait = BAITS[G.bait];
  const weights = SPECIES.map((sp) => {
    let w = RARITY_WEIGHT[sp.rarity];
    if (sp.bait === bait.id) w *= 2.6;
    if (sp.depth === bait.depth) w *= 1.9;
    else if (sp.depth === 'mid' || bait.depth === 'mid') w *= 0.85;
    else w *= 0.32;
    // Distance: shallow species hug the dock, deep ones live far out.
    const depthRank = { shallow: 0, mid: 1, deep: 2 }[sp.depth];
    const ideal = 9 + depthRank * 10;
    w *= clamp(1.35 - Math.abs(distanceM - ideal) / 26, 0.18, 1.35);
    w *= activityAt(sp, G.dayT);
    if (sp.rarity >= 2) w *= 1 + G.upgrades.lure * 0.45;
    if (sp.rarity === 4 && G.dayT < 0.72) w *= 0.25; // Old Lantern keeps dusk hours
    return w;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = G.rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

// Roll an individual fish: weight is skewed toward the small end, with the
// occasional true whopper. Length follows from weight and body shape.
function rollFish(G, sp) {
  const u = Math.pow(G.rng(), 1.55);
  const kg = lerp(sp.kg[0], sp.kg[1], u);
  const lengthCm = Math.round(14 * sp.length * Math.cbrt(kg * 9 + 0.4) * (0.92 + G.rng() * 0.16));
  const coins = Math.max(2, Math.round(kg * sp.coinsPerKg * (0.9 + G.rng() * 0.25)));
  return { species: sp, kg, lengthCm, coins };
}

function recordCatch(G, fish) {
  const id = fish.species.id;
  const entry = G.log[id] || { count: 0, bestKg: 0, totalCoins: 0 };
  const isRecord = fish.kg > (G.records[id] || 0);
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, fish.kg);
  entry.totalCoins += fish.coins;
  G.log[id] = entry;
  if (isRecord) G.records[id] = fish.kg;
  G.coins += fish.coins;
  G.dayCoins += fish.coins;
  G.catches += 1;
  G.dayCatches += 1;
  return isRecord;
}

function logTotals(G) {
  let species = 0, count = 0, coins = 0, best = null;
  for (const sp of SPECIES) {
    const e = G.log[sp.id];
    if (!e) continue;
    species += 1;
    count += e.count;
    coins += e.totalCoins;
    if (!best || e.bestKg > best.kg) best = { sp, kg: e.bestKg };
  }
  return { species, count, coins, best };
}
