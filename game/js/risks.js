// Risk-reward systems for Lumen Tide R2: FEVER, combo milestones,
// perfect-wave bonus and the NOVA clear. Pure functions over the
// scoreboard; every timer is counted in game ticks, never wall-clock.
// One rule, learned in ten seconds: gather light, dodge the dark —
// and the longer you survive without breaking the chain, the more the
// tide pays you back.

/** Combo that ignites FEVER. */
export const FEVER_COMBO = 12;
/** FEVER length in 60 Hz ticks (10 seconds). */
export const FEVER_TICKS = 600;
/** Points for clearing all hazards with one NOVA. */
export const NOVA_PER_HAZARD = 25;

/** True while the board's FEVER timer is running. */
export function feverActive(board) {
  return board.feverTicks > 0;
}

/** Start FEVER: full timer, count the ignition for the game-over screen. */
export function startFever(board) {
  board.feverTicks = FEVER_TICKS;
  board.feverCount += 1;
}

/**
 * FEVER ignites only when the combo CROSSES the threshold upward, so a
 * long streak cannot chain FEVER forever once the timer runs out.
 * Call right after a mote is collected, with the combo before the catch.
 */
export function checkFeverTrigger(board, comboBefore) {
  if (comboBefore < FEVER_COMBO && board.combo >= FEVER_COMBO && board.feverTicks <= 0) {
    startFever(board);
    return true;
  }
  return false;
}

/** Count one FEVER tick down; call once per game update while playing. */
export function tickFever(board) {
  if (board.feverTicks > 0) board.feverTicks -= 1;
}

/** Milestone bonus the first time a streak crosses x10 / x20 / x30. */
export function milestoneBonusFor(combo) {
  if (combo === 10) return 100;
  if (combo === 20) return 250;
  if (combo === 30) return 500;
  return 0;
}

/** Perfect-wave bonus: a whole wave cleared with no life and no mote lost. */
export function perfectWaveBonus(waveNumber) {
  return 50 * waveNumber;
}

/** True when the wave was perfect: nothing lost since the wave began. */
export function isPerfectWave(board, motesMissedAtWaveStart, livesAtWaveStart) {
  return board.motesMissed === motesMissedAtWaveStart && board.lives === livesAtWaveStart;
}

/** Points for a NOVA detonation that destroyed this many hazards. */
export function novaPoints(hazardsDestroyed) {
  return NOVA_PER_HAZARD * hazardsDestroyed;
}
