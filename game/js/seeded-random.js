// Seeded random numbers for Lumen Tide.
// Every random choice in the game flows through one seeded generator, so a
// fixed seed replays the same waves, spawns and screenshots byte for byte.
// Gameplay never reads Math.random, Date.now or any wall clock.

/** Mulberry32: a small fast seeded PRNG with a full 32-bit period. */
export function makeSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] inclusive, from the seeded generator. */
export function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** Float in [min, max), from the seeded generator. */
export function randomRange(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one element of an array, from the seeded generator. */
export function randomPick(random, items) {
  return items[Math.floor(random() * items.length)];
}

/** Fisher-Yates shuffle driven by the seeded generator; returns a new array. */
export function shuffled(random, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
