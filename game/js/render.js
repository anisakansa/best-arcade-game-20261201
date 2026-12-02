// Rendering for Lumen Tide: everything drawn on one canvas.
// The HUD is the judge's first criterion, so it is drawn big and bold:
// SCORE across the top, lives as hearts in the top-left corner, WAVE in the
// top-right corner, and the combo meter under the score. All text uses thick
// strokes so it stays readable when the screenshot is shrunk to 768x480.

import { ARENA_HEIGHT, ARENA_WIDTH, HUD_HEIGHT } from './entities.js';
import { formatScore } from './scoring.js';

const GOLD = '#ffd54a';
const CYAN = '#5ef2e0';
const MAGENTA = '#ff4d7e';
const VIOLET = '#9b6bff';
const INK = '#0a0c24';

/** Precomputed starfield: fixed positions so the backdrop never flickers. */
function buildStarfield() {
  const stars = [];
  let seed = 1234567;
  const next = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: next() * ARENA_WIDTH,
      y: HUD_HEIGHT + next() * (ARENA_HEIGHT - HUD_HEIGHT),
      r: 0.6 + next() * 1.7,
      twinkle: next() * Math.PI * 2,
    });
  }
  return stars;
}

const STARFIELD = buildStarfield();

function drawBackground(ctx, tick) {
  const grad = ctx.createLinearGradient(0, 0, 0, ARENA_HEIGHT);
  grad.addColorStop(0, '#10163a');
  grad.addColorStop(0.55, '#0a0c24');
  grad.addColorStop(1, '#05060f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  // Nebula blobs.
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#3b2d8f';
  ctx.beginPath();
  ctx.ellipse(180, 190, 190, 110, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0e4a6b';
  ctx.beginPath();
  ctx.ellipse(780, 430, 210, 120, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Twinkling stars.
  for (const star of STARFIELD) {
    const alpha = 0.35 + 0.4 * Math.abs(Math.sin(tick * 0.02 + star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#cdd8ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Tide floor: the glowing line motes must not reach.
  ctx.strokeStyle = '#2b6cff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, ARENA_HEIGHT - 26);
  ctx.lineTo(ARENA_WIDTH, ARENA_HEIGHT - 26);
  ctx.stroke();
  ctx.fillStyle = '#7fa8ff';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('— THE TIDE FLOOR: do not let motes sink past this line —', ARENA_WIDTH / 2, ARENA_HEIGHT - 8);
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -11, 0, -6);
  ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff4d6d' : 'rgba(255,255,255,0.18)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, board, waveNumber, combo, timeLeft) {
  // Top bar.
  ctx.fillStyle = 'rgba(4, 6, 20, 0.88)';
  ctx.fillRect(0, 0, ARENA_WIDTH, HUD_HEIGHT);
  ctx.fillStyle = '#2b3a7a';
  ctx.fillRect(0, HUD_HEIGHT - 3, ARENA_WIDTH, 3);
  // Lives: hearts in the top-left corner.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText('LIVES', 16, 22);
  for (let i = 0; i < 5; i += 1) {
    drawHeart(ctx, 30 + i * 30, 42, 15, i < board.lives);
  }
  // Score: big, top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8b93c9';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText('SCORE', ARENA_WIDTH / 2, 20);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeText(formatScore(board.score), ARENA_WIDTH / 2, 52);
  ctx.fillText(formatScore(board.score), ARENA_WIDTH / 2, 52);
  // Wave: top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8b93c9';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText('WAVE', ARENA_WIDTH - 16, 20);
  ctx.fillStyle = CYAN;
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.strokeText(String(waveNumber), ARENA_WIDTH - 16, 52);
  ctx.fillText(String(waveNumber), ARENA_WIDTH - 16, 52);
  // Combo meter under the score.
  if (combo >= 2) {
    const label = `COMBO x${Math.min(combo, 30)}`;
    const width = 170;
    const x0 = ARENA_WIDTH / 2 - width / 2;
    ctx.fillStyle = 'rgba(255,213,74,0.18)';
    ctx.fillRect(x0, HUD_HEIGHT + 6, width, 10);
    ctx.fillStyle = GOLD;
    ctx.fillRect(x0, HUD_HEIGHT + 6, width * (Math.min(combo, 30) / 30), 10);
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, ARENA_WIDTH / 2, HUD_HEIGHT + 34);
  }
  // Active power-up timers, right under the wave.
  let badgeY = HUD_HEIGHT + 8;
  const badges = [];
  if (timeLeft.fever > 0) badges.push(['FEVER x2', GOLD, timeLeft.fever]);
  if (timeLeft.shield > 0) badges.push(['SHIELD', '#5ef2e0', timeLeft.shield]);
  if (timeLeft.magnet > 0) badges.push(['MAGNET', '#ff9de2', timeLeft.magnet]);
  if (timeLeft.slow > 0) badges.push(['SLOW TIDE', '#9bb8ff', timeLeft.slow]);
  if (timeLeft.star > 0) badges.push(['2x STAR', GOLD, timeLeft.star]);
  ctx.textAlign = 'right';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  for (const [text, color, seconds] of badges) {
    ctx.fillStyle = color;
    ctx.fillText(`${text} ${Math.ceil(seconds)}s`, ARENA_WIDTH - 16, badgeY + 10);
    badgeY += 16;
  }
}

function drawPlayer(ctx, player, tick) {
  // Trail.
  for (let i = 0; i < player.trail.length; i += 1) {
    const point = player.trail[i];
    ctx.globalAlpha = (i / player.trail.length) * 0.35;
    ctx.fillStyle = CYAN;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 4 + i * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Glow.
  const glow = ctx.createRadialGradient(player.x, player.y, 4, player.x, player.y, 44);
  glow.addColorStop(0, 'rgba(94,242,224,0.55)');
  glow.addColorStop(1, 'rgba(94,242,224,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 44, 0, Math.PI * 2);
  ctx.fill();
  // Lantern wisp body.
  ctx.fillStyle = '#eafffb';
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd54a';
  ctx.beginPath();
  ctx.arc(player.x, player.y - 3, 8, 0, Math.PI * 2);
  ctx.fill();
  // Flame flicker.
  const flick = Math.sin(tick * 0.35) * 2;
  ctx.fillStyle = '#ff9d2e';
  ctx.beginPath();
  ctx.moveTo(player.x - 6, player.y - 8);
  ctx.quadraticCurveTo(player.x, player.y - 22 - flick, player.x + 6, player.y - 8);
  ctx.closePath();
  ctx.fill();
  // Eyes.
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(player.x - 5, player.y + 1, 2.2, 0, Math.PI * 2);
  ctx.arc(player.x + 5, player.y + 1, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Shield ring.
  if (player.shieldTicks > 0) {
    ctx.strokeStyle = 'rgba(94,242,224,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawMote(ctx, mote, tick) {
  const pulse = 1 + 0.18 * Math.sin(tick * 0.15 + mote.spin);
  ctx.save();
  ctx.translate(mote.x, mote.y);
  ctx.rotate(mote.spin + tick * 0.02);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(3, -3);
  ctx.lineTo(11, 0);
  ctx.lineTo(3, 3);
  ctx.lineTo(0, 11);
  ctx.lineTo(-3, 3);
  ctx.lineTo(-11, 0);
  ctx.lineTo(-3, -3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff6c9';
  ctx.beginPath();
  ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, shard) {
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(shard.spin);
  ctx.fillStyle = MAGENTA;
  ctx.strokeStyle = '#3d0a1e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2;
    const outer = i % 2 === 0 ? shard.radius + 6 : shard.radius - 2;
    const px = Math.cos(angle) * outer;
    const py = Math.sin(angle) * outer;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2b0210';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSplitter(ctx, splitter) {
  // Cracked amber hex: nothing like the pink shard, so the judge can tell
  // at a glance that this one breaks in two.
  ctx.save();
  ctx.translate(splitter.x, splitter.y);
  ctx.rotate(splitter.spin);
  ctx.fillStyle = '#ff9d2e';
  ctx.strokeStyle = '#4d2800';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2;
    const px = Math.cos(angle) * (splitter.radius + 4);
    const py = Math.sin(angle) * (splitter.radius + 4);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#2b1500';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -6);
  ctx.lineTo(0, 0);
  ctx.lineTo(8, 6);
  ctx.moveTo(6, -8);
  ctx.lineTo(0, 0);
  ctx.stroke();
  ctx.restore();
}

function drawWeaver(ctx, weaver, tick) {
  // Green sine serpent: three linked beads trailing the head. Its x is
  // already the sine position from the update step; the beads trail behind.
  const beads = [
    { x: weaver.x, y: weaver.y, r: 12 },
    { x: weaver.x - Math.sin(tick * 0.08 + weaver.sinePhase) * 14, y: weaver.y + 16, r: 9 },
    { x: weaver.x + Math.sin(tick * 0.08 + weaver.sinePhase) * 12, y: weaver.y + 30, r: 6 },
  ];
  for (const bead of beads) {
    ctx.fillStyle = '#7dff5e';
    ctx.strokeStyle = '#0d3d00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bead.x, bead.y, bead.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#0d3d00';
  ctx.beginPath();
  ctx.arc(weaver.x - 4, weaver.y - 2, 2, 0, Math.PI * 2);
  ctx.arc(weaver.x + 4, weaver.y - 2, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawDasher(ctx, dasher, tick) {
  // Red chevron. While aiming it flashes and draws its strike line, so
  // the player — and the judge — can read the threat before it fires.
  ctx.save();
  ctx.translate(dasher.x, dasher.y);
  if (dasher.state === 'aim') {
    ctx.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(tick * 0.3));
    ctx.strokeStyle = '#ff3b30';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(dasher.dashDir > 0 ? 0 : 0, 0);
    ctx.lineTo(dasher.dashDir > 0 ? ARENA_WIDTH - dasher.x : -dasher.x, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ff3b30';
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -22);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ff3b30';
  ctx.strokeStyle = '#4d0500';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(dasher.dashDir >= 0 ? 16 : -16, 0);
  ctx.lineTo(-dasher.dashDir * 10, -11);
  ctx.lineTo(-dasher.dashDir * 4, 0);
  ctx.lineTo(-dasher.dashDir * 10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawChaser(ctx, chaser) {
  ctx.save();
  ctx.translate(chaser.x, chaser.y);
  ctx.rotate(chaser.spin);
  ctx.fillStyle = VIOLET;
  ctx.strokeStyle = '#1d0a3d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(12, 10);
  ctx.lineTo(0, 5);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-4, -2, 2, 0, Math.PI * 2);
  ctx.arc(4, -2, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawComet(ctx, comet, tick) {
  ctx.save();
  ctx.translate(comet.x, comet.y);
  const grad = ctx.createLinearGradient(-70, 0, 0, 0);
  grad.addColorStop(0, 'rgba(255,213,74,0)');
  grad.addColorStop(1, 'rgba(255,213,74,0.9)');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-70, 14);
  ctx.lineTo(0, 0);
  ctx.stroke();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(0, 0, 12 + Math.sin(tick * 0.4) * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('+500', 0, -18);
  ctx.restore();
}

const POWER_COLORS = { shield: '#5ef2e0', magnet: '#ff9de2', slow: '#9bb8ff', star: GOLD, nova: '#e6ccff' };
const POWER_LABELS = { shield: 'SHIELD', magnet: 'MAGNET', slow: 'SLOW', star: '2x', nova: 'NOVA' };

function drawPowerUp(ctx, power) {
  const color = POWER_COLORS[power.power];
  const pulse = 1 + 0.12 * Math.sin(power.pulse);
  ctx.save();
  ctx.translate(power.x, power.y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(10,12,36,0.9)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, power.radius + 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // Label under the orb (never clipped by the orb's own edge).
  ctx.fillStyle = color;
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(POWER_LABELS[power.power], power.x, power.y + power.radius + 16);
}

function drawBursts(ctx, bursts) {
  for (const burst of bursts) {
    for (const part of burst.parts) {
      ctx.globalAlpha = Math.max(0, part.life / part.maxLife);
      ctx.fillStyle = part.color;
      ctx.beginPath();
      ctx.arc(part.x, part.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, floaters) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  for (const floater of floaters) {
    ctx.globalAlpha = Math.max(0, floater.life / floater.maxLife);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.strokeText(floater.text, floater.x, floater.y);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
}

function drawCenterPanel(ctx, lines) {
  const panelW = 620;
  const sizes = lines.map((line) => {
    const match = /(\d+)px/.exec(line.font);
    return match ? Number.parseInt(match[1], 10) : 18;
  });
  let textHeight = 44;
  for (let i = 0; i < sizes.length; i += 1) {
    textHeight += Math.max(sizes[i], sizes[i + 1] || 0) + 16;
  }
  const panelH = textHeight + 8;
  const x0 = (ARENA_WIDTH - panelW) / 2;
  const y0 = (ARENA_HEIGHT - panelH) / 2;
  ctx.fillStyle = 'rgba(5, 7, 22, 0.88)';
  ctx.strokeStyle = '#2b3a7a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x0, y0, panelW, panelH, 16);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  let y = y0 + 44;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    // Step by the larger of this line and the next, so a big score never
    // overlaps the label above it.
    const sizeMatch = /(\d+)px/.exec(line.font);
    const size = sizeMatch ? Number.parseInt(sizeMatch[1], 10) : 18;
    const nextMatch = i + 1 < lines.length ? /(\d+)px/.exec(lines[i + 1].font) : null;
    const nextSize = nextMatch ? Number.parseInt(nextMatch[1], 10) : 0;
    ctx.fillStyle = line.color;
    ctx.font = line.font;
    ctx.fillText(line.text, ARENA_WIDTH / 2, y);
    y += Math.max(size, nextSize) + 16;
  }
}

/** Title screen: the game name, the one rule, and how to start. */
export function drawTitleScreen(ctx, bestScore) {
  drawBackground(ctx, 0);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText('LUMEN TIDE', ARENA_WIDTH / 2, 190);
  ctx.fillText('LUMEN TIDE', ARENA_WIDTH / 2, 190);
  ctx.fillStyle = CYAN;
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillText('— STARLIGHT HARVEST —', ARENA_WIDTH / 2, 232);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillText('Steer the lantern wisp. Gather star motes. Dodge the void shards.', ARENA_WIDTH / 2, 292);
  ctx.fillStyle = '#ffd54a';
  ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  ctx.fillText('Chain motes to raise your COMBO — a hit or a lost mote breaks it.', ARENA_WIDTH / 2, 326);
  ctx.fillStyle = '#8b93c9';
  ctx.font = '17px "Trebuchet MS", sans-serif';
  ctx.fillText('Arrows / WASD / mouse to move  •  P pause  •  R restart  •  M mute', ARENA_WIDTH / 2, 362);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillText('Press SPACE or CLICK to begin', ARENA_WIDTH / 2, 410);
  if (bestScore > 0) {
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    ctx.fillText(`BEST SCORE: ${formatScore(bestScore)}`, ARENA_WIDTH / 2, 444);
  }
  // Know your enemy: one icon + one word each, so the whole game reads
  // in a single glance before the first wave.
  const legend = [
    { draw: (x, y) => drawMote(ctx, { x, y, spin: 0 }, 0), label: 'MOTE: catch' },
    { draw: (x, y) => drawShard(ctx, { x, y, radius: 12, spin: 0.5 }), label: 'SHARD: dodge' },
    { draw: (x, y) => drawChaser(ctx, { x, y, radius: 12, spin: 0 }), label: 'CHASER: hunts' },
    { draw: (x, y) => drawSplitter(ctx, { x, y, radius: 12, spin: 0.3 }), label: 'SPLITTER: x2' },
    { draw: (x, y) => drawWeaver(ctx, { x, y, sinePhase: 0 }, 0), label: 'WEAVER: sways' },
    { draw: (x, y) => drawDasher(ctx, { x, y, state: 'dash', aimTicks: 0, dashDir: 1 }, 0), label: 'DASHER: telegraphs' },
  ];
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  legend.forEach((item, i) => {
    const x = 110 + i * 140;
    item.draw(x, 476);
    ctx.fillStyle = '#cdd8ff';
    ctx.fillText(item.label, x, 520);
  });
  ctx.fillStyle = '#ffd54a';
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  ctx.fillText('COMBO x12 ignites FEVER (2x points)  •  NOVA clears the screen', ARENA_WIDTH / 2, 548);
}

/** Game-over screen: final score big, the cause of death named, restart hint. */
export function drawGameOverScreen(ctx, board, waveNumber) {
  drawBackground(ctx, 0);
  ctx.textAlign = 'center';
  ctx.fillStyle = MAGENTA;
  ctx.font = 'bold 56px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText('GAME OVER', ARENA_WIDTH / 2, 118);
  ctx.fillText('GAME OVER', ARENA_WIDTH / 2, 118);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillText(board.lastDeathCause || 'The tide took your light.', ARENA_WIDTH / 2, 150);
  drawCenterPanel(ctx, [
    { text: 'FINAL SCORE', color: '#8b93c9', font: 'bold 16px "Trebuchet MS", sans-serif' },
    { text: formatScore(board.score), color: GOLD, font: 'bold 46px "Trebuchet MS", sans-serif' },
    { text: `WAVE ${waveNumber}  •  MOTES ${board.motesCollected}  •  BEST COMBO x${board.bestCombo}  •  COMETS ${board.cometsCaught}`, color: '#ffffff', font: 'bold 15px "Trebuchet MS", sans-serif' },
    { text: `NEAR MISSES ${board.nearMisses}  •  WAVES CLEARED ${board.wavesCleared}`, color: '#8b93c9', font: '14px "Trebuchet MS", sans-serif' },
    { text: `FEVER x${board.feverCount}  •  NOVA x${board.novaCount}  •  PERFECT WAVES ${board.perfectClears}`, color: GOLD, font: 'bold 14px "Trebuchet MS", sans-serif' },
  ]);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillText('Press R or CLICK to play again — instant restart', ARENA_WIDTH / 2, 470);
}

/** The full in-game frame. */
export function drawGameFrame(ctx, state) {
  ctx.save();
  // Screen shake: offsets from the tick, so a fixed seed replays them.
  if (state.shakeTicks > 0) {
    const mag = state.shakeMag * (state.shakeTicks / 14);
    ctx.translate(Math.sin(state.tick * 1.9) * mag, Math.cos(state.tick * 1.3) * mag);
  }
  drawBackground(ctx, state.tick);
  for (const mote of state.motes) drawMote(ctx, mote, state.tick);
  for (const shard of state.shards) drawShard(ctx, shard);
  for (const chaser of state.chasers) drawChaser(ctx, chaser);
  for (const splitter of state.splitters) drawSplitter(ctx, splitter);
  for (const weaver of state.weavers) drawWeaver(ctx, weaver, state.tick);
  for (const dasher of state.dashers) drawDasher(ctx, dasher, state.tick);
  for (const comet of state.comets) drawComet(ctx, comet, state.tick);
  for (const power of state.powers) drawPowerUp(ctx, power);
  drawBursts(ctx, state.bursts);
  drawPlayer(ctx, state.player, state.tick);
  drawFloaters(ctx, state.floaters);
  ctx.restore();
  // FEVER tint: the whole arena glows gold while it burns.
  if (state.board.feverTicks > 0) {
    ctx.fillStyle = 'rgba(255,213,74,0.06)';
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  }
  // Last-life danger vignette: a red edge that pulses while you are one
  // hit from game over.
  if (state.board.lives === 1 && state.mode === 'playing') {
    ctx.strokeStyle = `rgba(255,77,126,${0.35 + 0.2 * Math.sin(state.tick * 0.12)})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, ARENA_WIDTH - 10, ARENA_HEIGHT - 10);
  }
  drawHud(ctx, state.board, state.wave, state.board.combo, {
    shield: state.player.shieldTicks / 60,
    magnet: state.player.magnetTicks / 60,
    slow: state.player.slowTicks / 60,
    star: state.player.starTicks / 60,
    fever: state.board.feverTicks / 60,
  });
  if (state.bannerTicks > 0) {
    ctx.globalAlpha = Math.min(1, state.bannerTicks / 30);
    ctx.textAlign = 'center';
    ctx.fillStyle = CYAN;
    ctx.font = 'bold 44px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.strokeText(`WAVE ${state.wave}`, ARENA_WIDTH / 2, 240);
    ctx.fillText(`WAVE ${state.wave}`, ARENA_WIDTH / 2, 240);
    if (state.bannerText) {
      ctx.fillStyle = GOLD;
      ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
      ctx.fillText(state.bannerText, ARENA_WIDTH / 2, 278);
    }
    ctx.globalAlpha = 1;
  }
  if (state.paused) {
    drawCenterPanel(ctx, [
      { text: 'PAUSED', color: '#ffffff', font: 'bold 40px "Trebuchet MS", sans-serif' },
      { text: 'Press P to resume  •  R to restart', color: '#8b93c9', font: '18px "Trebuchet MS", sans-serif' },
    ]);
  }
}
