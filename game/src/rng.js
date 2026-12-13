// Deterministic seeded randomness for Tidebound. One stream drives the
// whole shoal so a ?seed= link replays the same day, the same weather and
// the same fish — which is also how the screenshots are staged.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  // mulberry32: tiny, fast, good enough for fish.
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range(lo, hi) { return lo + next() * (hi - lo); },
    int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    chance(p) { return next() < p; },
    // Weighted choice over [{weight, ...}] rows.
    weighted(rows) {
      let total = 0;
      for (const row of rows) total += row.weight;
      let roll = next() * total;
      for (const row of rows) {
        roll -= row.weight;
        if (roll <= 0) return row;
      }
      return rows[rows.length - 1];
    },
    // A bell-ish curve in [0,1] for weights and sizes.
    bell() { return (next() + next() + next()) / 3; },
  };
}

export function seedFromQuery() {
  const params = new URLSearchParams(location.search);
  const raw = Number(params.get('seed'));
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 20261213;
}

export function shotFromQuery() {
  const params = new URLSearchParams(location.search);
  return params.get('shot') || '';
}
