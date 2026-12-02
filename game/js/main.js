// Bootstrap for Lumen Tide: wire the canvas to the game, then either run
// the live game loop or render one deterministic shot scene for screenshots.

import { LumenTideGame, readShotParams } from './game.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const game = new LumenTideGame(canvas, statusEl);
// Debug handle for local play-testing only (never used by the game itself).
window.__lumenTide = game;
const { shot, seed, wave } = readShotParams();

if (shot === 'start') {
  game.shotStart();
} else if (shot === 'play') {
  game.shotPlay(seed, wave);
} else if (shot === 'nova') {
  game.shotNova(seed);
} else if (shot === 'over') {
  game.shotOver(seed);
} else {
  game.start();
}
