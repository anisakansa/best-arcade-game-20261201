// Game core for Lumen Tide: state machine, fixed-timestep loop, input,
// spawning from the wave tables, collisions, and the deterministic shot
// modes used to take the entry screenshots (?shot=start|play|over&seed=N).

import { makeSeededRandom, randomInt, randomRange } from './seeded-random.js';
import {
  ARENA_HEIGHT, ARENA_WIDTH, HUD_HEIGHT, PLAYER_SPEED,
  createChaser, createComet, createMote, createPlayer, createPowerUp,
  createShard, createShardChild, createSplitter, createBurst, distSq,
} from './entities.js';
import { waveFor, waveIntroText, waveClearBonus } from './waves.js';
import {
  awardExtraLife, awardNearMiss, awardWaveClear, catchComet, collectMote,
  createScoreboard, loseMote, takeHit,
} from './scoring.js';
import { drawGameFrame, drawGameOverScreen, drawTitleScreen } from './render.js';
import { SoundBank } from './sound.js';

const STEP = 1 / 60;
const TIDE_FLOOR_Y = ARENA_HEIGHT - 26;
const NEAR_MISS_DIST = 52;

export class LumenTideGame {
  constructor(canvas, statusEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.statusEl = statusEl;
    this.sound = new SoundBank();
    this.keys = new Set();
    this.mouse = { x: ARENA_WIDTH / 2, y: ARENA_HEIGHT - 110, active: false };
    this.mode = 'title';
    this.bestScore = 0;
    this.tick = 0;
    this.accumulator = 0;
    this.lastTime = 0;
    this.random = makeSeededRandom(20261201);
    this.resetRun(20261201);
    this.bindInput();
  }

  /** Fresh run state; the seed fixes every spawn for replayable screenshots. */
  resetRun(seed) {
    this.random = makeSeededRandom(seed);
    this.player = createPlayer();
    this.board = createScoreboard();
    this.wave = 1;
    this.motes = [];
    this.shards = [];
    this.chasers = [];
    this.splitters = [];
    this.comets = [];
    this.powers = [];
    this.bursts = [];
    this.floaters = [];
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.bannerTicks = 0;
    this.bannerText = '';
    this.paused = false;
    this.waveSpawned = 0;
    this.waveTotal = 0;
    this.musicTimer = 0;
    this.buildWaveQueue(1);
  }

  /** Turn a wave table into a shuffled spawn queue of entity kinds. */
  buildWaveQueue(waveNumber) {
    const table = waveFor(waveNumber);
    const queue = [];
    for (let i = 0; i < table.motes; i += 1) queue.push('mote');
    for (let i = 0; i < table.shards; i += 1) queue.push('shard');
    for (let i = 0; i < table.chasers; i += 1) queue.push('chaser');
    for (let i = 0; i < table.splitters; i += 1) queue.push('splitter');
    for (let i = 0; i < table.comets; i += 1) queue.push('comet');
    for (let i = 0; i < table.powers; i += 1) queue.push('power');
    // Shuffle with the seeded generator, but keep the first three spawns motes
    // so every wave opens with something rewarding, not a wall of shards.
    const shuffledQueue = [];
    const motesFirst = queue.splice(0, 3);
    let remaining = queue.slice();
    while (remaining.length > 0) {
      const index = Math.floor(this.random() * remaining.length);
      shuffledQueue.push(remaining.splice(index, 1)[0]);
    }
    this.spawnQueue = motesFirst.concat(shuffledQueue);
    this.waveTotal = this.spawnQueue.length;
    this.waveSpawned = 0;
    this.spawnTimer = 0;
    this.bannerTicks = 150;
    this.bannerText = waveIntroText(waveNumber);
  }

  bindInput() {
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      this.keys.add(event.key.toLowerCase());
      if (event.key === ' ' || event.key === 'Enter') this.pressStart();
      if (event.key.toLowerCase() === 'r') this.pressRestart();
      if (event.key.toLowerCase() === 'p') this.pressPause();
      if (event.key.toLowerCase() === 'm') this.pressMute();
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    this.canvas.addEventListener('pointermove', (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * ARENA_WIDTH;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * ARENA_HEIGHT;
      this.mouse.active = true;
    });
    this.canvas.addEventListener('pointerdown', () => {
      this.sound.ensureContext();
      this.pressStart();
    });
  }

  pressStart() {
    this.sound.ensureContext();
    if (this.mode === 'title') {
      this.mode = 'playing';
      this.sound.musicOn = true;
      this.announce('Wave 1. Gather motes, dodge shards.');
    } else if (this.mode === 'over') {
      this.pressRestart();
    }
  }

  pressRestart() {
    this.resetRun(20261201 + this.board.score);
    this.mode = 'playing';
    this.sound.musicOn = true;
    this.announce('New run. Wave 1.');
  }

  pressPause() {
    if (this.mode !== 'playing') return;
    this.paused = !this.paused;
    this.announce(this.paused ? 'Paused.' : 'Resumed.');
  }

  pressMute() {
    this.sound.ensureContext();
    this.sound.setMuted(!this.sound.muted);
  }

  announce(text) {
    if (this.statusEl) this.statusEl.textContent = text;
  }

  spawnNext(table) {
    const kind = this.spawnQueue[this.waveSpawned];
    this.waveSpawned += 1;
    const x = randomRange(this.random, 60, ARENA_WIDTH - 60);
    const speed = table.fallSpeed * randomRange(this.random, 0.85, 1.2);
    if (kind === 'mote') this.motes.push(createMote(this.random, x, HUD_HEIGHT + 10, speed));
    else if (kind === 'shard') this.shards.push(createShard(this.random, x, HUD_HEIGHT + 10, speed));
    else if (kind === 'chaser') this.chasers.push(createChaser(this.random, x, HUD_HEIGHT + 10, speed));
    else if (kind === 'splitter') this.splitters.push(createSplitter(this.random, x, HUD_HEIGHT + 10, speed));
    else if (kind === 'comet') this.comets.push(createComet(this.random, x, HUD_HEIGHT + 10));
    else if (kind === 'power') this.powers.push(createPowerUp(this.random, x, HUD_HEIGHT + 10, speed));
  }

  updatePlayer() {
    const player = this.player;
    let dx = 0;
    let dy = 0;
    if (this.keys.has('arrowleft') || this.keys.has('a')) dx -= 1;
    if (this.keys.has('arrowright') || this.keys.has('d')) dx += 1;
    if (this.keys.has('arrowup') || this.keys.has('w')) dy -= 1;
    if (this.keys.has('arrowdown') || this.keys.has('s')) dy += 1;
    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      player.vx = (dx / len) * PLAYER_SPEED;
      player.vy = (dy / len) * PLAYER_SPEED;
      this.mouse.active = false;
    } else if (this.mouse.active) {
      const mx = this.mouse.x - player.x;
      const my = this.mouse.y - player.y;
      const dist = Math.hypot(mx, my);
      if (dist > 4) {
        const speed = Math.min(PLAYER_SPEED * 1.15, dist * 10);
        player.vx = (mx / dist) * speed;
        player.vy = (my / dist) * speed;
      } else {
        player.vx = 0;
        player.vy = 0;
      }
    } else {
      player.vx = 0;
      player.vy = 0;
    }
    player.x = Math.max(player.radius, Math.min(ARENA_WIDTH - player.radius, player.x + player.vx * STEP));
    player.y = Math.max(HUD_HEIGHT + player.radius, Math.min(ARENA_HEIGHT - player.radius - 8, player.y + player.vy * STEP));
    player.trail.push({ x: player.x, y: player.y });
    if (player.trail.length > 10) player.trail.shift();
    for (const key of ['shieldTicks', 'magnetTicks', 'slowTicks', 'starTicks', 'invulnerableTicks']) {
      if (player[key] > 0) player[key] -= 1;
    }
  }

  updateEntities() {
    const player = this.player;
    const slowFactor = player.slowTicks > 0 ? 0.5 : 1;
    // Motes drift down with a sway; magnet pulls them toward the player.
    for (const mote of this.motes) {
      mote.y += mote.vy * slowFactor * STEP;
      mote.x += Math.sin(this.tick * 0.03 + mote.swayPhase) * mote.swayAmp * STEP;
      if (player.magnetTicks > 0) {
        const dx = player.x - mote.x;
        const dy = player.y - mote.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 220 && dist > 1) {
          mote.x += (dx / dist) * 260 * STEP;
          mote.y += (dy / dist) * 260 * STEP;
        }
      }
    }
    for (const shard of this.shards) {
      shard.y += shard.vy * slowFactor * STEP;
      shard.x += shard.vx * slowFactor * STEP;
      shard.spin += shard.spinSpeed * STEP;
      if (shard.x < 10 || shard.x > ARENA_WIDTH - 10) shard.vx *= -1;
    }
    for (const chaser of this.chasers) {
      const dx = player.x - chaser.x;
      const dy = player.y - chaser.y;
      const dist = Math.hypot(dx, dy) || 1;
      chaser.x += (dx / dist) * 55 * STEP;
      chaser.y += chaser.vy * slowFactor * STEP;
      chaser.spin += chaser.spinSpeed * STEP;
    }
    for (const splitter of this.splitters) {
      splitter.y += splitter.vy * slowFactor * STEP;
      splitter.spin += splitter.spinSpeed * STEP;
      if (!splitter.splitDone && splitter.y > ARENA_HEIGHT * 0.45) {
        splitter.splitDone = true;
        this.shards.push(createShardChild(splitter.x - 14, splitter.y, -70, splitter.vy * 1.1));
        this.shards.push(createShardChild(splitter.x + 14, splitter.y, 70, splitter.vy * 1.1));
        this.bursts.push({ parts: createBurst(splitter.x, splitter.y, '#9b6bff', 8) });
      }
    }
    for (const comet of this.comets) {
      comet.y += comet.vy * STEP;
      comet.x += comet.vx * STEP;
      if (comet.x < 10 || comet.x > ARENA_WIDTH - 10) comet.vx *= -1;
    }
    for (const power of this.powers) {
      power.y += power.vy * slowFactor * STEP;
      power.pulse += 0.08;
    }
    // Bursts and floating score popups age out.
    for (const burst of this.bursts) {
      for (const part of burst.parts) {
        part.x += part.vx * STEP;
        part.y += part.vy * STEP;
        part.life -= 1;
      }
    }
    this.bursts = this.bursts.filter((burst) => burst.parts.some((part) => part.life > 0));
    for (const floater of this.floaters) {
      floater.y -= 0.7;
      floater.life -= 1;
    }
    this.floaters = this.floaters.filter((floater) => floater.life > 0);
  }

  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, color, life: 50, maxLife: 50 });
  }

  checkCollisions() {
    const player = this.player;
    const reach = player.radius + 10;
    // Motes: collect.
    for (const mote of this.motes) {
      if (mote.collected) continue;
      if (distSq(mote.x, mote.y, player.x, player.y) < (reach + mote.radius) * (reach + mote.radius)) {
        mote.collected = true;
        const points = collectMote(this.board, player.starTicks > 0);
        this.sound.playCollect(this.board.combo);
        this.bursts.push({ parts: createBurst(mote.x, mote.y, '#ffd54a', 8) });
        this.addFloater(mote.x, mote.y - 14, `+${points}`, '#ffd54a');
      }
    }
    this.motes = this.motes.filter((mote) => !mote.collected);
    // Comets: big bonus.
    for (const comet of this.comets) {
      if (comet.collected) continue;
      if (distSq(comet.x, comet.y, player.x, player.y) < (reach + comet.radius) * (reach + comet.radius)) {
        comet.collected = true;
        const points = catchComet(this.board, player.starTicks > 0);
        this.sound.playComet();
        this.bursts.push({ parts: createBurst(comet.x, comet.y, '#fff3b0', 14) });
        this.addFloater(comet.x, comet.y - 18, `COMET +${points}`, '#fff3b0');
      }
    }
    this.comets = this.comets.filter((comet) => !comet.collected);
    // Power-ups.
    for (const power of this.powers) {
      if (power.collected) continue;
      if (distSq(power.x, power.y, player.x, player.y) < (reach + power.radius) * (reach + power.radius)) {
        power.collected = true;
        this.applyPowerUp(power.power);
      }
    }
    this.powers = this.powers.filter((power) => !power.collected);
    // Deadly things: shards, chasers, splitters.
    const hazards = [...this.shards, ...this.chasers, ...this.splitters];
    for (const hazard of hazards) {
      const hitDist = player.radius + hazard.radius - 4;
      if (distSq(hazard.x, hazard.y, player.x, player.y) < hitDist * hitDist) {
        this.hitPlayer(hazard.kind);
        break;
      }
      // Near miss: passed close by without touching — pays for brave flying.
      if (!hazard.nearMissed && hazard.y > player.y + 30 && Math.abs(hazard.x - player.x) < NEAR_MISS_DIST) {
        hazard.nearMissed = true;
        const points = awardNearMiss(this.board);
        this.sound.playNearMiss();
        this.addFloater(player.x, player.y - 26, `CLOSE! +${points}`, '#9bb8ff');
      }
    }
  }

  applyPowerUp(power) {
    const player = this.player;
    if (power === 'shield') player.shieldTicks = 60 * 10;
    if (power === 'magnet') player.magnetTicks = 60 * 8;
    if (power === 'slow') player.slowTicks = 60 * 6;
    if (power === 'star') player.starTicks = 60 * 8;
    this.sound.playPowerUp();
    this.addFloater(player.x, player.y - 30, `${power.toUpperCase()}!`, '#5ef2e0');
  }

  hitPlayer(kind) {
    const player = this.player;
    if (player.invulnerableTicks > 0) return;
    if (player.shieldTicks > 0) {
      player.shieldTicks = 0;
      player.invulnerableTicks = 90;
      this.sound.playHit();
      this.bursts.push({ parts: createBurst(player.x, player.y, '#5ef2e0', 12) });
      this.addFloater(player.x, player.y - 30, 'SHIELD DOWN!', '#5ef2e0');
      return;
    }
    const cause = kind === 'chaser'
      ? 'A chaser hunted your lantern down.'
      : kind === 'splitter'
        ? 'A splitter burst apart on you.'
        : 'Struck by a void shard.';
    const livesLeft = takeHit(this.board, cause);
    this.sound.playHit();
    this.bursts.push({ parts: createBurst(player.x, player.y, '#ff4d7e', 16) });
    player.invulnerableTicks = 120;
    player.x = ARENA_WIDTH / 2;
    player.y = ARENA_HEIGHT - 110;
    if (livesLeft <= 0) this.endRun();
    else this.announce(`Hit! ${livesLeft} ${livesLeft === 1 ? 'life' : 'lives'} left.`);
  }

  endRun() {
    this.mode = 'over';
    this.sound.musicOn = false;
    this.sound.playGameOver();
    if (this.board.score > this.bestScore) this.bestScore = this.board.score;
    this.announce(`Game over. Final score ${this.board.score}.`);
  }

  sweepOffscreen() {
    // Motes that sink past the tide floor break the combo.
    for (const mote of this.motes) {
      if (mote.y > TIDE_FLOOR_Y) {
        mote.missed = true;
        loseMote(this.board);
      }
    }
    this.motes = this.motes.filter((mote) => !mote.missed && mote.y <= ARENA_HEIGHT + 30);
    this.shards = this.shards.filter((shard) => shard.y <= ARENA_HEIGHT + 30);
    this.chasers = this.chasers.filter((chaser) => chaser.y <= ARENA_HEIGHT + 30);
    this.splitters = this.splitters.filter((splitter) => splitter.y <= ARENA_HEIGHT + 30);
    this.comets = this.comets.filter((comet) => comet.y <= ARENA_HEIGHT + 30);
    this.powers = this.powers.filter((power) => power.y <= ARENA_HEIGHT + 30);
  }

  update() {
    this.tick += 1;
    if (this.bannerTicks > 0) this.bannerTicks -= 1;
    if (this.mode !== 'playing' || this.paused) return;
    const table = waveFor(this.wave);
    // Spawn from the queue on a fixed tick gap (deterministic).
    if (this.waveSpawned < this.waveTotal) {
      this.spawnTimer += 1;
      if (this.spawnTimer >= table.spawnGap) {
        this.spawnTimer = 0;
        this.spawnNext(table);
      }
    }
    this.updatePlayer();
    this.updateEntities();
    this.checkCollisions();
    this.sweepOffscreen();
    // Music advances on the game tick, never on the wall clock.
    this.musicTimer += 1;
    if (this.musicTimer >= 18) {
      this.musicTimer = 0;
      this.sound.playMusicStep();
    }
    // Wave cleared: queue empty and nothing left on screen.
    const alive = this.motes.length + this.shards.length + this.chasers.length
      + this.splitters.length + this.comets.length + this.powers.length;
    if (this.waveSpawned >= this.waveTotal && alive === 0) {
      const bonus = awardWaveClear(this.board, this.wave);
      this.sound.playWaveClear();
      this.addFloater(ARENA_WIDTH / 2, 300, `WAVE CLEAR +${bonus}`, '#ffd54a');
      if (this.wave % 2 === 0) {
        const extra = awardExtraLife(this.board);
        if (extra) this.addFloater(ARENA_WIDTH / 2, 330, 'EXTRA LIFE!', '#ff4d6d');
      }
      this.wave += 1;
      this.buildWaveQueue(this.wave);
      this.announce(`Wave ${this.wave}.`);
    }
  }

  draw() {
    if (this.mode === 'title') drawTitleScreen(this.ctx, this.bestScore);
    else if (this.mode === 'over') drawGameOverScreen(this.ctx, this.board, this.wave);
    else drawGameFrame(this.ctx, this);
  }

  frame(now) {
    if (!this.lastTime) this.lastTime = now;
    let elapsed = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (elapsed > 0.25) elapsed = 0.25;
    this.accumulator += elapsed;
    let steps = 0;
    while (this.accumulator >= STEP && steps < 5) {
      this.update();
      this.accumulator -= STEP;
      steps += 1;
    }
    if (steps === 5) this.accumulator = 0;
    this.draw();
    window.requestAnimationFrame((t) => this.frame(t));
  }

  start() {
    window.requestAnimationFrame((t) => this.frame(t));
  }

  // ---- Deterministic shot scenes for the entry screenshots ----
  // Each shot replays a fixed seed, so the screenshots are real renders of
  // the game's own code and byte-stable across runs.

  /** Title screen, untouched. */
  shotStart() {
    this.mode = 'title';
    this.bestScore = 18720;
    this.draw();
  }

  /** Mid-wave action: wave 4, score up, combo hot, hazards on screen. */
  shotPlay(seed) {
    this.resetRun(seed);
    this.mode = 'playing';
    this.board.score = 12450;
    this.board.combo = 8;
    this.board.bestCombo = 12;
    this.board.motesCollected = 86;
    this.board.nearMisses = 5;
    this.wave = 4;
    this.buildWaveQueue(4);
    // Advance the simulation a fixed number of ticks so the scene is dense.
    for (let i = 0; i < 60 * 9; i += 1) {
      this.spawnTimer += 1;
      const table = waveFor(4);
      if (this.waveSpawned < this.waveTotal && this.spawnTimer >= table.spawnGap) {
        this.spawnTimer = 0;
        this.spawnNext(table);
      }
      this.updateEntities();
      this.tick += 1;
    }
    // Park the player mid-screen in the thick of it, shield up.
    this.player.x = 480;
    this.player.y = 380;
    this.player.shieldTicks = 60 * 6;
    this.player.starTicks = 60 * 4;
    // A comet streaking across the upper middle, clear of the HUD badges.
    this.comets.push(createComet(this.random, 600, 180));
    this.bannerTicks = 0;
    this.draw();
  }

  /** Game over with a real final score and a named cause of death. */
  shotOver(seed) {
    this.resetRun(seed);
    this.mode = 'over';
    this.board.score = 18720;
    this.board.combo = 0;
    this.board.bestCombo = 14;
    this.board.motesCollected = 132;
    this.board.nearMisses = 9;
    this.board.cometsCaught = 2;
    this.board.wavesCleared = 5;
    this.board.lastDeathCause = 'Struck by a void shard on Wave 6.';
    this.wave = 6;
    this.draw();
  }
}

/** Read ?shot= and ?seed= from the page URL. */
export function readShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number.parseInt(params.get('seed') || '7', 10);
  return { shot, seed: Number.isFinite(seed) ? seed : 7 };
}
