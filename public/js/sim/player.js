import { clamp } from './math.js';
export const MOVE = { gravity: 1750, jump: 640, jump2: 580, fall: 900, glide: 130, dash: 820, dashT: 0.17, dashCost: 25, lull: 26 };

export function makePlayer(x, y, stats) {
  return { x, y: y - 28, vx: 0, vy: 0, hw: 11, hh: 28, face: 1, aim: 0, ground: false, jumps: 1, coyote: 0, buffer: 0, dashT: 0, dashDir: 1, dropT: 0, phase: 0,
    hp: stats.hp, gale: stats.gale, stats, glide: false, inv: 0, hurtT: 99, team: 0, recoil: 0, scale: 1, flash: 0, safe: { x, y: y - 28 } };
}
/** Movement only: no combat, no DOM. The level tests drive this same function to prove every mission can be crossed. */
export function movePlayer(level, p, inp, dt, on = () => {}) {
  const M = MOVE, dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  p.coyote = p.ground ? 0.09 : p.coyote - dt;
  p.buffer = inp.jumpP ? 0.11 : p.buffer - dt;
  p.dropT -= dt;
  if (p.ground) p.jumps = 1;
  if (inp.down && p.ground && p.onOneway) p.dropT = 0.18;
  if (inp.dashP && p.dashT <= 0 && p.gale >= M.dashCost) {
    p.gale -= M.dashCost; p.dashT = M.dashT; p.dashDir = dir || p.face; p.inv = Math.max(p.inv, 0.24); on('dash');
  }
  if (p.dashT > 0) { p.dashT -= dt; p.vx = p.dashDir * M.dash; p.vy = 0; if (p.dashT <= 0) p.vx = p.dashDir * p.stats.speed; }
  else {
    const target = dir * p.stats.speed, acc = (p.ground ? 2800 : 1700) * dt;
    p.vx += clamp(target - p.vx, -acc, acc);
    p.vy += M.gravity * dt;
    if (p.vy < 0 && !inp.jump && !p.draft) p.vy += M.gravity * 0.9 * dt; // let go early for a short hop
  }
  if (p.buffer > 0) {
    if (p.coyote > 0) { p.vy = -M.jump; p.buffer = 0; p.coyote = 0; p.ground = false; on('jump'); }
    else if (p.jumps > 0) { p.vy = -M.jump2; p.jumps--; p.buffer = 0; on('jump2'); }
  }
  const v = level.updraft(p); p.draft = !!v;
  if (v && p.dashT <= 0) { const cap = inp.jump ? -470 : -300; if (p.vy > cap) p.vy = Math.max(cap, p.vy - 4400 * dt); p.jumps = 1; }
  p.glide = !p.ground && inp.jump && p.vy > 0 && p.dashT <= 0;
  if (p.glide) p.vy = Math.min(p.vy, M.glide + Math.max(0, p.vy - M.glide) * 0.86);
  p.vy = Math.min(p.vy, M.fall);
  const air = !p.ground;
  level.move(p, dt);
  if (p.ground) { if (air && p.landV > 380) on('land'); p.phase += Math.abs(p.vx) * dt * 0.034; }
}
