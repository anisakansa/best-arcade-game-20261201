// Scoring for Lumen Tide: score, combo, lives and the risk bonuses.
// One rule, learned in ten seconds: gather light, dodge the dark.
// The combo is the risk engine — every mote in a row pays more, and any hit
// or any mote lost to the tide floor resets it to zero.
// R2: FEVER doubles everything while it burns (combo x12 ignites it),
// streak milestones pay at x10/x20/x30, a perfect wave pays extra, and a
// NOVA pays per hazard cleared. Star and FEVER multipliers stack.

import { COMET_POINTS, NEAR_MISS_POINTS, motePoints, waveClearBonus } from './waves.js';
import { feverActive, milestoneBonusFor, novaPoints, perfectWaveBonus } from './risks.js';

export const START_LIVES = 3;
export const MAX_LIVES = 5;

export function createScoreboard() {
  return {
    score: 0,
    combo: 0,
    bestCombo: 0,
    lives: START_LIVES,
    motesCollected: 0,
    motesMissed: 0,
    cometsCaught: 0,
    nearMisses: 0,
    wavesCleared: 0,
    lastDeathCause: '',
    feverTicks: 0,
    feverCount: 0,
    novaCount: 0,
    perfectClears: 0,
    milestoneBonus: 0,
    milestoneCombo: 0,
  };
}

/** Shared multiplier: star doubles, FEVER doubles, both stack to x4. */
function scoreMultiplier(board, starActive) {
  let mult = 1;
  if (starActive) mult *= 2;
  if (feverActive(board)) mult *= 2;
  return mult;
}

/** A mote collected: combo climbs, points scale with the combo. */
export function collectMote(board, starActive) {
  board.combo += 1;
  if (board.combo > board.bestCombo) board.bestCombo = board.combo;
  let points = motePoints(board.combo) * scoreMultiplier(board, starActive);
  const milestone = milestoneBonusFor(board.combo);
  if (milestone > 0) {
    board.milestoneBonus = milestone;
    board.milestoneCombo = board.combo;
    points += milestone;
  }
  board.score += points;
  board.motesCollected += 1;
  return points;
}

/** A golden comet caught: flat big bonus, doubled by the star and FEVER. */
export function catchComet(board, starActive) {
  board.cometsCaught += 1;
  const points = COMET_POINTS * scoreMultiplier(board, starActive);
  board.score += points;
  return points;
}

/** A shard slipping past close by: a small reward for brave flying. */
export function awardNearMiss(board) {
  board.nearMisses += 1;
  const points = NEAR_MISS_POINTS * scoreMultiplier(board, false);
  board.score += points;
  return points;
}

/** A mote lost to the tide floor: the combo breaks. */
export function loseMote(board) {
  board.motesMissed += 1;
  board.combo = 0;
}

/** Wave cleared without a death: bonus scales with the wave. */
export function awardWaveClear(board, waveNumber) {
  board.wavesCleared += 1;
  const bonus = waveClearBonus(waveNumber) * scoreMultiplier(board, false);
  board.score += bonus;
  return bonus;
}

/** A perfect wave: nothing lost the whole wave — bonus scales with it. */
export function awardPerfectWave(board, waveNumber) {
  board.perfectClears += 1;
  const bonus = perfectWaveBonus(waveNumber);
  board.score += bonus;
  return bonus;
}

/** A NOVA detonation: +25 per hazard cleared off the screen. */
export function awardNova(board, hazardsDestroyed) {
  board.novaCount += 1;
  const points = novaPoints(hazardsDestroyed);
  board.score += points;
  return points;
}

/** A hit: lose a life, combo resets, and the cause is recorded for the
 *  game-over screen so every death has a clear reason. */
export function takeHit(board, cause) {
  board.lives -= 1;
  board.combo = 0;
  board.feverTicks = 0;
  board.lastDeathCause = cause;
  return board.lives;
}

/** An extra life, capped — earned every 2,500 points of wave-clear bonus. */
export function awardExtraLife(board) {
  if (board.lives < MAX_LIVES) {
    board.lives += 1;
    return true;
  }
  board.score += 250;
  return false;
}

/** Format a score with thousands separators for the HUD. */
export function formatScore(score) {
  return score.toLocaleString('en-US');
}
