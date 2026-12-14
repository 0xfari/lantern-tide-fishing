// The fish of Lantern Tide: ten species, each with its own water, hour,
// appetite and temper. Spots and times of day change what bites; bait and
// gear change how often, and how hard the fight pulls back.

export const SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', key: '1', depth: 'shallow, weedy',
    note: 'Small fish, quick bites, gentle fights.' },
  { id: 'dock', name: 'Lantern Dock', key: '2', depth: 'mid-water, lit',
    note: 'The market water. Everything passes here.' },
  { id: 'channel', name: 'Deep Channel', key: '3', depth: 'deep, cold current',
    note: 'Slow bites. Heavy fish. Long runs.' },
];

export const BAITS = [
  { id: 'crumb', name: 'Rice Crumb', cost: 0, bite: 1.0, rare: 0.0,
    note: 'Free. The little ones love it.' },
  { id: 'shrimp', name: 'River Shrimp', cost: 6, bite: 1.35, rare: 0.35,
    note: '6c a cast. Draws the proud fish.' },
  { id: 'glow', name: 'Glow Moth', cost: 14, bite: 1.15, rare: 1.0,
    note: '14c a cast. Night fish cannot resist.' },
];

// temper: how hard it runs (0..1). stamina: how long the fight lasts.
// price: coins per kilo at the night market. kg: [smallest, biggest].
export const SPECIES = [
  { id: 'minnow', name: 'Glass Minnow', kg: [0.08, 0.3], price: 14, temper: 0.15, stamina: 0.5,
    spots: ['reeds', 'dock'], hours: ['dawn', 'day', 'dusk'], bait: 'crumb', rarity: 0.30,
    body: '#bfe3ea', belly: '#eef9fb', fin: '#7fb8c9', stripe: '#5d97a8', shape: 'slim',
    blurb: 'You can read a letter through it.' },
  { id: 'perch', name: 'Amber Perch', kg: [0.3, 1.1], price: 22, temper: 0.35, stamina: 0.8,
    spots: ['reeds', 'dock'], hours: ['dawn', 'day', 'dusk'], bait: 'crumb', rarity: 0.24,
    body: '#e8a34c', belly: '#f7dcb0', fin: '#c46a2b', stripe: '#8a4a1d', shape: 'deep',
    blurb: 'Stripes like sunset through blinds.' },
  { id: 'catfish', name: 'Mudwhisker', kg: [0.8, 3.4], price: 18, temper: 0.45, stamina: 1.4,
    spots: ['reeds', 'channel'], hours: ['dusk', 'night'], bait: 'shrimp', rarity: 0.16,
    body: '#6b7a68', belly: '#c9cfb8', fin: '#48543f', stripe: '#39432f', shape: 'long', whiskers: true,
    blurb: 'It tastes the river with its face.' },
  { id: 'koi', name: 'Paper Koi', kg: [0.5, 1.8], price: 55, temper: 0.4, stamina: 1.0,
    spots: ['dock'], hours: ['dawn', 'dusk'], bait: 'crumb', rarity: 0.10,
    body: '#f4ede1', belly: '#ffffff', fin: '#e07840', stripe: '#d84f35', shape: 'deep', patches: true,
    blurb: 'An escaped ornament. The market pays for beauty.' },
  { id: 'pike', name: 'Reed Pike', kg: [1.2, 4.6], price: 30, temper: 0.75, stamina: 1.2,
    spots: ['reeds', 'channel'], hours: ['dawn', 'day'], bait: 'shrimp', rarity: 0.11,
    body: '#7d9b5a', belly: '#dde5c4', fin: '#55703c', stripe: '#42592c', shape: 'long', teeth: true,
    blurb: 'All jaw and bad intentions.' },
  { id: 'eel', name: 'Lantern Eel', kg: [0.6, 2.2], price: 48, temper: 0.65, stamina: 1.5,
    spots: ['dock', 'channel'], hours: ['night'], bait: 'glow', rarity: 0.09,
    body: '#3d5a80', belly: '#9fc2e8', fin: '#2b4066', stripe: '#ffd97a', shape: 'eel', glow: true,
    blurb: 'It carries its own little lamp.' },
  { id: 'sturgeon', name: 'Old Sturgeon', kg: [4, 14], price: 38, temper: 0.85, stamina: 2.4,
    spots: ['channel'], hours: ['day', 'dusk', 'night'], bait: 'shrimp', rarity: 0.05,
    body: '#8b93a1', belly: '#d8dce2', fin: '#5d6470', stripe: '#454b56', shape: 'long', armor: true,
    blurb: 'Older than the dock. Older than the town.' },
  { id: 'moonfish', name: 'Moonfish', kg: [0.9, 2.6], price: 85, temper: 0.55, stamina: 1.1,
    spots: ['dock', 'channel'], hours: ['night'], bait: 'glow', rarity: 0.045,
    body: '#cfd8f2', belly: '#f4f6ff', fin: '#93a5d8', stripe: '#7286c4', shape: 'round', glow: true,
    blurb: 'It only surfaces when the moon does.' },
  { id: 'ember', name: 'Ember Trout', kg: [0.7, 2.4], price: 64, temper: 0.8, stamina: 1.3,
    spots: ['channel', 'reeds'], hours: ['dawn', 'dusk'], bait: 'shrimp', rarity: 0.06,
    body: '#c65b3a', belly: '#f2c49b', fin: '#93401f', stripe: '#ffd97a', shape: 'slim', spotsArt: true,
    blurb: 'Sparks, if the light is right.' },
  { id: 'king', name: 'Tide King', kg: [8, 26], price: 120, temper: 1.0, stamina: 3.2,
    spots: ['channel'], hours: ['night'], bait: 'glow', rarity: 0.012,
    body: '#2e4a6b', belly: '#b9d2e8', fin: '#c9a227', stripe: '#ffd97a', shape: 'deep', crown: true, glow: true,
    blurb: 'The one the lanterns are lit for.' },
];

// Weighted pick for a spot/hour/bait. Matching the species' own bait and
// hour multiplies its weight; the glow moth bends the table toward rares.
export function pickSpecies(rand, spotId, hour, bait) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    if (!s.spots.includes(spotId)) return 0;
    let w = s.rarity;
    if (s.hours.includes(hour)) w *= 2.6; else w *= 0.18;
    if (s.bait === bait.id) w *= 2.2;
    if (s.price >= 48) w *= 1 + bait.rare * 2.4;
    total += w;
    return w;
  });
  let roll = rand() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollWeight(rand, species) {
  const [lo, hi] = species.kg;
  const t = Math.pow(rand(), 1.6); // most fish are modest; giants are earned
  return lo + (hi - lo) * t;
}

export function marketValue(species, kg, perfect) {
  const base = Math.round(species.price * kg);
  return perfect ? Math.round(base * 1.5) : base;
}
