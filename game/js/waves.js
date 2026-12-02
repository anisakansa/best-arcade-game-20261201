// Wave tables for Lumen Tide — precomputed offline, no runtime generation.
// Each wave is a readable escalation step: more motes, faster shards, and a
// new hazard kind introduced on a fixed wave so the player can learn it once
// and then master it. Waves loop with a difficulty ramp after wave 12.
// R2 adds two hazard kinds: weavers (wave 5, sine riders) and dashers
// (wave 7, telegraphed sideways strikes).

export const WAVE_COUNT = 12;

// Mote: a collectible star mote. Shard: a falling void shard (deadly).
// Chaser: drifts toward the player. Splitter: breaks into two shards.
// Weaver: sways across the tide in a sine wave. Dasher: telegraphs, then
// dashes sideways across the player's line. Comet: a rare fast golden
// comet, worth a big risk bonus. Power: shield / magnet / slow / star / nova.
export const WAVE_TABLES = [
  { wave: 1, motes: 14, shards: 4, chasers: 0, splitters: 0, weavers: 0, dashers: 0, comets: 0, powers: 1, fallSpeed: 62, spawnGap: 26 },
  { wave: 2, motes: 16, shards: 6, chasers: 0, splitters: 0, weavers: 0, dashers: 0, comets: 0, powers: 1, fallSpeed: 72, spawnGap: 24 },
  { wave: 3, motes: 18, shards: 8, chasers: 1, splitters: 0, weavers: 0, dashers: 0, comets: 0, powers: 1, fallSpeed: 82, spawnGap: 22 },
  { wave: 4, motes: 20, shards: 9, chasers: 2, splitters: 0, weavers: 0, dashers: 0, comets: 1, powers: 2, fallSpeed: 92, spawnGap: 20 },
  { wave: 5, motes: 20, shards: 10, chasers: 2, splitters: 1, weavers: 2, dashers: 0, comets: 1, powers: 2, fallSpeed: 102, spawnGap: 19 },
  { wave: 6, motes: 22, shards: 12, chasers: 3, splitters: 1, weavers: 3, dashers: 0, comets: 1, powers: 2, fallSpeed: 112, spawnGap: 18 },
  { wave: 7, motes: 22, shards: 13, chasers: 3, splitters: 2, weavers: 3, dashers: 1, comets: 1, powers: 2, fallSpeed: 122, spawnGap: 17 },
  { wave: 8, motes: 24, shards: 15, chasers: 4, splitters: 2, weavers: 3, dashers: 1, comets: 1, powers: 2, fallSpeed: 132, spawnGap: 16 },
  { wave: 9, motes: 24, shards: 16, chasers: 4, splitters: 2, weavers: 4, dashers: 2, comets: 2, powers: 3, fallSpeed: 142, spawnGap: 15 },
  { wave: 10, motes: 26, shards: 18, chasers: 5, splitters: 3, weavers: 4, dashers: 2, comets: 2, powers: 3, fallSpeed: 152, spawnGap: 14 },
  { wave: 11, motes: 26, shards: 20, chasers: 5, splitters: 3, weavers: 4, dashers: 2, comets: 2, powers: 3, fallSpeed: 162, spawnGap: 13 },
  { wave: 12, motes: 28, shards: 22, chasers: 6, splitters: 4, weavers: 5, dashers: 3, comets: 2, powers: 3, fallSpeed: 172, spawnGap: 12 },
];

/** Wave table for any wave number; past wave 12 the ramp keeps climbing. */
export function waveFor(waveNumber) {
  if (waveNumber <= WAVE_COUNT) return WAVE_TABLES[waveNumber - 1];
  const last = WAVE_TABLES[WAVE_COUNT - 1];
  const extra = waveNumber - WAVE_COUNT;
  return {
    wave: waveNumber,
    motes: last.motes + extra,
    shards: last.shards + extra,
    chasers: last.chasers + Math.floor(extra / 2),
    splitters: last.splitters + Math.floor(extra / 2),
    weavers: last.weavers + Math.floor(extra / 2),
    dashers: last.dashers + Math.floor(extra / 3),
    comets: 2,
    powers: 3,
    fallSpeed: last.fallSpeed + extra * 8,
    spawnGap: Math.max(8, last.spawnGap - extra),
  };
}

/** One-line readable name for the new hazard a wave introduces, if any. */
export function waveIntroText(waveNumber) {
  if (waveNumber === 3) return 'NEW THREAT: CHASERS hunt your lantern!';
  if (waveNumber === 4) return 'A GOLDEN COMET streaks by — catch it for +500!';
  if (waveNumber === 5) return 'NEW THREAT: SPLITTERS break in two — WEAVERS ride the tide!';
  if (waveNumber === 7) return 'NEW THREAT: DASHERS telegraph, then strike sideways!';
  if (waveNumber === 8) return 'THE TIDE QUICKENS — hold the light!';
  return '';
}

/** Points for one mote at the current combo (combo pays for risk). */
export function motePoints(combo) {
  return 10 + Math.min(combo, 30) * 2;
}

/** Points for a golden comet catch. */
export const COMET_POINTS = 500;

/** Points for a near miss: a shard passing close without touching you. */
export const NEAR_MISS_POINTS = 25;

/** Points for clearing a whole wave without losing a life. */
export function waveClearBonus(waveNumber) {
  return 100 * waveNumber;
}
