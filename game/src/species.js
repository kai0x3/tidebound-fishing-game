// The shoal's species table. Every fish the lantern can draw has a home
// depth band, favourite hours, a temper (how hard it fights), a price per
// kilo at the market stall, and the colours the renderer paints it with.
// Rarity: 0 common, 1 uncommon, 2 rare, 3 legendary — the journal shows a
// silhouette until the first one is landed.

export const SPECIES = [
  { id: 'sprat',    name: 'Silver Sprat',     rarity: 0, depth: [0.05, 0.30], hours: [5, 21],  kg: [0.05, 0.30], price: 6,   fight: 0.25, body: '#c8d6e2', fin: '#8fb0c9', belly: '#eef4f8', note: 'Breakfast for everything with fins.' },
  { id: 'mullet',   name: 'Harbour Mullet',    rarity: 0, depth: [0.10, 0.40], hours: [6, 20],  kg: [0.30, 1.40], price: 9,   fight: 0.45, body: '#9db3a8', fin: '#5f7d6e', belly: '#dfe8dd', note: 'Grazes the jetty piles at first light.' },
  { id: 'perch',    name: 'Lantern Perch',     rarity: 0, depth: [0.25, 0.55], hours: [6, 19],  kg: [0.20, 1.10], price: 12,  fight: 0.50, body: '#d8a24a', fin: '#a86f24', belly: '#f4e2b8', note: 'Striped like the light it gathers under.' },
  { id: 'bream',    name: 'Copper Bream',      rarity: 0, depth: [0.35, 0.65], hours: [7, 18],  kg: [0.40, 2.20], price: 14,  fight: 0.55, body: '#c47b4a', fin: '#8a4f2a', belly: '#ecd3ae', note: 'Slow, round, and worth the wait.' },
  { id: 'mackerel', name: 'Dart Mackerel',     rarity: 1, depth: [0.08, 0.35], hours: [5, 12],  kg: [0.30, 1.60], price: 18,  fight: 0.80, body: '#3e7ea6', fin: '#274e68', belly: '#d7e8f0', note: 'A blue arrow that only visits at dawn.' },
  { id: 'garfish',  name: 'Needle Gar',        rarity: 1, depth: [0.05, 0.25], hours: [8, 17],  kg: [0.20, 0.90], price: 16,  fight: 0.70, body: '#7fb069', fin: '#4c7a3f', belly: '#e6f0d8', note: 'All beak and bad temper.' },
  { id: 'sole',     name: 'Dusk Sole',         rarity: 1, depth: [0.70, 0.95], hours: [15, 21], kg: [0.30, 1.80], price: 24,  fight: 0.40, body: '#8a6d4f', fin: '#5d4832', belly: '#e8dcc8', note: 'A flat shadow that wakes as light fails.' },
  { id: 'bass',     name: 'Shoal Bass',        rarity: 1, depth: [0.30, 0.60], hours: [6, 10],  kg: [0.80, 4.50], price: 26,  fight: 0.95, body: '#6d8ea0', fin: '#42586a', belly: '#e2ebef', note: 'Hits the bait like it owes it money.' },
  { id: 'eel',      name: 'Ribbon Eel',        rarity: 1, depth: [0.55, 0.85], hours: [17, 21], kg: [0.50, 2.60], price: 22,  fight: 0.85, body: '#4a5d8a', fin: '#2e3c5e', belly: '#b9c4de', note: 'Ties itself in knots around the line.' },
  { id: 'squid',    name: 'Ink Squid',         rarity: 2, depth: [0.45, 0.75], hours: [18, 21], kg: [0.40, 2.00], price: 38,  fight: 0.75, body: '#b5658f', fin: '#7d4066', belly: '#ecd2e0', note: 'Leaves a signature when it leaves.' },
  { id: 'sturgeon', name: 'Old Sturgeon',      rarity: 2, depth: [0.65, 0.95], hours: [5, 9],   kg: [3.00, 14.0], price: 44,  fight: 1.25, body: '#7a7f6a', fin: '#4e5240', belly: '#d8dbc8', note: 'Older than the jetty. Acts like it.' },
  { id: 'koi',      name: 'Ember Koi',         rarity: 2, depth: [0.15, 0.45], hours: [9, 16],  kg: [0.60, 3.20], price: 52,  fight: 0.65, body: '#e4572e', fin: '#b23a1a', belly: '#fbe3d3', note: 'A coal that learned to swim.' },
  { id: 'ray',      name: 'Moon Ray',          rarity: 2, depth: [0.60, 0.90], hours: [19, 21], kg: [2.00, 9.00], price: 48,  fight: 1.10, body: '#5b6abf', fin: '#39437e', belly: '#ccd2f2', note: 'Flies under water, only after dark.' },
  { id: 'marlin',   name: 'Glass Marlin',      rarity: 3, depth: [0.20, 0.50], hours: [10, 14], kg: [6.00, 28.0], price: 95,  fight: 1.60, body: '#9fd8e8', fin: '#4a90a8', belly: '#f2fafc', note: 'Seen once a season, believed never.' },
  { id: 'leviathan',name: 'Lantern Leviathan', rarity: 3, depth: [0.75, 1.00], hours: [20, 21], kg: [12.0, 45.0], price: 160, fight: 1.90, body: '#2e4a5e', fin: '#16262f', belly: '#8fb0a8', note: 'The light under the jetty is not the lantern.' },
  { id: 'boot',     name: 'Old Boot',          rarity: 0, depth: [0.80, 1.00], hours: [5, 21],  kg: [0.40, 0.90], price: 1,   fight: 0.10, body: '#6b4a2f', fin: '#4a2f1c', belly: '#a87f57', note: 'Left foot. Again.' },
];

export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Legendary'];
export const RARITY_COLOURS = ['#b8c4cc', '#7fd08a', '#6ab0f0', '#f0b84a'];

// The three places the keeper can stand. Each favours a depth band and
// changes what the water looks like behind the line.
export const SPOTS = [
  { id: 'jetty',   name: 'Lantern Jetty', depthBias: 0.45, blurb: 'Lantern light draws the perch in close.' },
  { id: 'shallows',name: 'Sunken Shallows', depthBias: 0.25, blurb: 'Warm, bright, full of quick silver.' },
  { id: 'channel', name: 'Deep Channel', depthBias: 0.80, blurb: 'Cold water. Old things patrol it.' },
];

// Weather rolls at dawn and can turn at midday. Rain and dusk are when
// the rare ones feed; a flat calm makes every bite honest and slow.
export const WEATHERS = [
  { id: 'calm',   name: 'Flat Calm',    biteRate: 0.85, rareBoost: 1.0, wind: 0.0 },
  { id: 'breeze', name: 'Sea Breeze',   biteRate: 1.05, rareBoost: 1.15, wind: 0.5 },
  { id: 'rain',   name: 'Soft Rain',    biteRate: 1.25, rareBoost: 1.7, wind: 0.25 },
  { id: 'golden', name: 'Golden Hour',  biteRate: 1.15, rareBoost: 1.4, wind: 0.15 },
];

// Tackle the market stall sells. Each track has three tiers; the numbers
// feed straight into cast range, line strength and bite speed.
export const TACKLE = [
  { id: 'rod',  name: 'Rod',  tiers: [
    { name: 'Bamboo Cane',    cost: 0,   power: 1.0 },
    { name: 'Ashwood Rod',    cost: 170, power: 1.25 },
    { name: 'Carbon Whisper', cost: 540, power: 1.55 },
  ] },
  { id: 'line', name: 'Line', tiers: [
    { name: 'Hemp Line',      cost: 0,   power: 1.0 },
    { name: 'Braided Silk',   cost: 150, power: 1.4 },
    { name: 'Ghost Thread',   cost: 470, power: 2.0 },
  ] },
  { id: 'bait', name: 'Bait', tiers: [
    { name: 'Bread Crumb',    cost: 0,   power: 1.0 },
    { name: 'Shrimp Paste',   cost: 130,  power: 1.35 },
    { name: 'Lantern Moth',   cost: 410, power: 1.8 },
  ] },
  { id: 'lamp', name: 'Lantern', tiers: [
    { name: 'Tin Lantern',    cost: 0,   power: 1.0 },
    { name: 'Brass Storm Lamp', cost: 200, power: 1.3 },
    { name: 'Shoal Beacon',   cost: 580, power: 1.7 },
  ] },
];

// Market orders pinned to the stall board each morning: land N of a
// species before dusk for a bonus on top of the sale price.
export const ORDER_TEMPLATES = [
  { text: 'The inn wants {n} {name} for tonight\'s stew.', bonusPer: 9 },
  { text: 'A collector pays extra for {n} {name}.', bonusPer: 14 },
  { text: 'Ferry crew swears by {n} {name} at dawn.', bonusPer: 7 },
  { text: 'The cat at the stall demands {n} {name}.', bonusPer: 11 },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}
