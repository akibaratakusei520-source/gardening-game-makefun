// Sprout Hollow — a tiny seeded random-number helper and a few maths bits.
// One file, one job: deterministic randomness, so the same seed always grows
// the same garden (and the same screenshot scene).
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

export function randRange(rng, min, max) {
  return min + rng() * (max - min);
}

export function randPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

/** Smooth 0..1 pulse, for sparkles and swaying leaves. */
export function pulse(time, phase, speed = 1) {
  return 0.5 + 0.5 * Math.sin(time * speed + phase);
}

/** Pick a key from a weighted table, e.g. { sunny: 0.7, rain: 0.3 }. */
export function weightedPick(rng, table) {
  let roll = rng();
  for (const [key, weight] of Object.entries(table)) {
    roll -= weight;
    if (roll <= 0) return key;
  }
  return Object.keys(table).pop();
}
