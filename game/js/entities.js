// Entities for Lumen Tide: the lantern wisp (player), star motes, void shards,
// chasers, splitters, golden comets and power-ups. Plain data + factories;
// movement and collisions live in game.js, drawing lives in render.js.

export const ARENA_WIDTH = 960;
export const ARENA_HEIGHT = 600;
export const HUD_HEIGHT = 64;
export const PLAYER_RADIUS = 16;
export const PLAYER_SPEED = 330;

/** The lantern wisp the player steers. */
export function createPlayer() {
  return {
    kind: 'player',
    x: ARENA_WIDTH / 2,
    y: ARENA_HEIGHT - 110,
    vx: 0,
    vy: 0,
    radius: PLAYER_RADIUS,
    shieldTicks: 0,
    magnetTicks: 0,
    slowTicks: 0,
    starTicks: 0,
    invulnerableTicks: 0,
    trail: [],
  };
}

/** A collectible star mote, drifting down with a gentle sway. */
export function createMote(random, x, y, speed) {
  return {
    kind: 'mote',
    x,
    y,
    vy: speed,
    swayPhase: random() * Math.PI * 2,
    swayAmp: 18 + random() * 22,
    radius: 9,
    spin: random() * Math.PI * 2,
    collected: false,
    missed: false,
  };
}

/** A void shard: a deadly falling spike. */
export function createShard(random, x, y, speed) {
  return {
    kind: 'shard',
    x,
    y,
    vy: speed,
    vx: (random() - 0.5) * 40,
    radius: 14,
    spin: random() * Math.PI * 2,
    spinSpeed: (random() - 0.5) * 3,
    passed: false,
    nearMissed: false,
  };
}

/** A chaser: a shard that drifts toward the player's position. */
export function createChaser(random, x, y, speed) {
  return {
    kind: 'chaser',
    x,
    y,
    vy: speed * 0.7,
    vx: 0,
    radius: 13,
    spin: random() * Math.PI * 2,
    spinSpeed: (random() - 0.5) * 4,
    passed: false,
    nearMissed: false,
  };
}

/** A splitter: breaks into two small shards when it reaches mid-screen. */
export function createSplitter(random, x, y, speed) {
  return {
    kind: 'splitter',
    x,
    y,
    vy: speed * 0.85,
    vx: 0,
    radius: 16,
    spin: 0,
    spinSpeed: 1.2,
    splitDone: false,
    passed: false,
    nearMissed: false,
  };
}

/** A small shard born when a splitter breaks apart. */
export function createShardChild(x, y, vx, speed) {
  return {
    kind: 'shard',
    x,
    y,
    vy: speed,
    vx,
    radius: 10,
    spin: 0,
    spinSpeed: 3,
    passed: false,
    nearMissed: false,
  };
}

/** A weaver: a sine-riding serpent that sways across the tide. */
export function createWeaver(random, x, y, speed) {
  return {
    kind: 'weaver',
    baseX: x,
    x,
    y,
    vy: speed * 0.75,
    sinePhase: random() * Math.PI * 2,
    sineAmp: 55 + random() * 35,
    sineFreq: 0.045 + random() * 0.02,
    radius: 13,
    spin: random() * Math.PI * 2,
    passed: false,
    nearMissed: false,
  };
}

/** A dasher: telegraphs its line, then strikes sideways at full speed. */
export function createDasher(random, x, y, speed) {
  return {
    kind: 'dasher',
    x,
    y,
    vy: speed * 0.5,
    vx: 0,
    dashDir: random() < 0.5 ? -1 : 1,
    dashSpeed: 520,
    state: 'aim',
    aimTicks: 45,
    radius: 13,
    spin: 0,
    passed: false,
    nearMissed: false,
  };
}

/** A golden comet: fast, rare, worth a big bonus — the risk play. */
export function createComet(random, x, y) {
  return {
    kind: 'comet',
    x,
    y,
    vy: 260 + random() * 80,
    vx: (random() < 0.5 ? -1 : 1) * (60 + random() * 60),
    radius: 12,
    spin: 0,
    collected: false,
  };
}

/** A power-up orb: shield, magnet, slow, star — and the rare nova. */
export function createPowerUp(random, x, y, speed) {
  // Weighted table: nova is 1 in 13, so it stays a rare, earned moment.
  const types = ['shield', 'shield', 'shield', 'magnet', 'magnet', 'magnet',
    'slow', 'slow', 'slow', 'star', 'star', 'star', 'nova'];
  return {
    kind: 'power',
    power: types[Math.floor(random() * types.length)],
    x,
    y,
    vy: speed * 0.8,
    radius: 13,
    pulse: random() * Math.PI * 2,
    collected: false,
  };
}

/** A short-lived sparkle burst when something is collected or destroyed. */
export function createBurst(x, y, color, count) {
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    parts.push({
      x,
      y,
      vx: Math.cos(angle) * (40 + (i % 3) * 30),
      vy: Math.sin(angle) * (40 + (i % 3) * 30),
      life: 22,
      maxLife: 22,
      color,
    });
  }
  return parts;
}

/** Distance between two points, squared (avoids a sqrt in hot checks). */
export function distSq(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}
