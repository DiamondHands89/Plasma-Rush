import { TILE } from '../config.js';
import { TAU, clamp, rand } from './math.js';
import { enemyShot, lob } from './ai.js';

// A pattern is { wind, dur, start?, tick? }. Bosses cycle through the list for their current phase.
const aimAt = (W, b) => Math.atan2(W.player.y - b.y, W.player.x - b.x);
const D = (b, d) => d * b.dmgMul;
const fan = (n, spread, speed, dmg = 9, bursts = 1, gap = 0.3) => ({ wind: 0.55, dur: bursts * gap, every: gap, shot(W, b, i) {
  const a = aimAt(W, b) + (i % 2 ? spread / n / 2 : 0); for (let k = 0; k < n; k++) enemyShot(W, b.x, b.y, a + (k / (n - 1 || 1) - 0.5) * spread, speed, D(b, dmg), { r: 7 }); } });
const ring = (n, speed, dmg = 9, bursts = 1, gap = 0.6, hole = 0) => ({ wind: 0.6, dur: bursts * gap, every: gap, shot(W, b, i) {
  const off = i * 0.19, h = aimAt(W, b) + rand(-0.8, 0.8); for (let k = 0; k < n; k++) { const a = off + k / n * TAU; if (hole && Math.abs(Math.atan2(Math.sin(a - h), Math.cos(a - h))) < hole) continue; enemyShot(W, b.x, b.y, a, speed, D(b, dmg), { r: 7, life: 5 }); } W.emit('toll', b); } });
const spiral = (arms, speed, dur, dmg = 8) => ({ wind: 0.5, dur, every: 0.09, shot(W, b, i) { for (let k = 0; k < arms; k++) enemyShot(W, b.x, b.y, i * 0.21 * (b.i % 2 ? 1 : -1) + k / arms * TAU, speed, D(b, dmg), { life: 5 }); } });
const mortars = (n, gap = 0.18, dmg = 20) => ({ wind: 0.6, dur: n * gap, every: gap, shot(W, b, i) { lob(W, b.x, b.y - b.hh * 0.6, W.player.x + rand(-170, 170), b.floor, rand(1, 1.5), D(b, dmg), 90); } });
const slam = (speed = 430, dmg = 18) => ({ wind: 0.7, dur: 0.5, start(W, b) { for (const s of [-1, 1]) enemyShot(W, b.x + s * b.hw, b.floor - 16, s > 0 ? 0 : Math.PI, speed, D(b, dmg), { kind: 'wave', r: 16, life: 4 }); W.emit('slam', { x: b.x, y: b.floor }); } });
const sweep = (dir, dur = 2.2, arc = 1.7, dmg = 20) => ({ wind: 0.2, dur: dur + 0.9, start(W, b) { const a = aimAt(W, b), d = dir || (Math.random() < 0.5 ? 1 : -1); W.lasers.push({ follow: b, x: b.x, y: b.y, ang: a - d * arc / 2, av: d * arc / dur, tele: 0.9, dur, width: 22, dmg: D(b, dmg), t: 0 }); } });
const cross = (n, dur = 3, av = 0.55, dmg = 18) => ({ wind: 0.2, dur: dur + 1, start(W, b) { const o = rand(TAU); for (let k = 0; k < n; k++) W.lasers.push({ follow: b, x: b.x, y: b.y, ang: o + k / n * TAU, av, tele: 1, dur, width: 18, dmg: D(b, dmg), t: 0 }); } });
const icicles = (n, gap = 0.14, dmg = 18) => ({ wind: 0.4, dur: n * gap + 0.4, every: gap, max: n, shot(W, b, i) {
  const z = b.arena, x = i % 2 ? W.player.x + rand(-60, 60) : rand(z.lockX0 + 40, z.lockX1 - 40); let y = b.floor - 60; while (y > b.floor - 13 * TILE && !W.level.solidPx(x, y - TILE)) y -= TILE;
  W.lasers.push({ x, y, ang: Math.PI / 2, tele: 0.75, dur: 0.12, width: 30, dmg: D(b, dmg), t: 0, icicle: true }); } });
const summon = (type, n) => ({ wind: 0.5, dur: 0.7, start(W, b) { const have = W.enemies.filter(e => e.minion).length; for (let i = have; i < n; i++) { const s = i % 2 ? 1 : -1, x = clamp(b.x + s * (90 + i * 45), b.arena.lockX0 + 40, b.arena.lockX1 - 40); W.spawn(type, x, type === 'ting' || type === 'tolldrop' ? b.y : b.floor, { alert: true, minion: true, zone: b.zone }); } } });
const seeds = (n, dmg = 10) => ({ wind: 0.5, dur: n * 0.12, every: 0.12, shot(W, b, i) { enemyShot(W, b.x, b.y, -Math.PI / 2 + (i / n - 0.5) * 3.4, 330, D(b, dmg), { homing: 1.7, life: 4, r: 8, color: '#ffb84d' }); } });
const charge = (speed = 760, dmg = 24) => ({ wind: 0.65, dur: 0.65, contact: dmg, start(W, b) { b.chargeV = Math.sign(W.player.x - b.x) * speed; W.emit('dashB', b); }, tick(W, b) { b.vx = b.chargeV; } });
const blink = () => ({ wind: 0.25, dur: 0.2, start(W, b) { W.emit('blink', { x: b.x, y: b.y }); const z = b.arena, s = Math.random() < 0.5 ? -1 : 1; b.x = clamp(W.player.x + s * rand(230, 330), z.lockX0 + 40, z.lockX1 - 40); b.y = b.floor - b.hh; W.emit('blink', { x: b.x, y: b.y }); } });
const rain = (dur = 2.4, dmg = 16) => ({ wind: 0.4, dur, every: 0.2, shot(W, b) { enemyShot(W, b.x + rand(-b.hw, b.hw), b.y + b.hh, Math.PI / 2 + rand(-0.12, 0.12), 380, D(b, dmg), { grav: 500, r: 10, color: '#ffab3d' }); } });

const walker = (speed, range) => (W, b, dt) => { const dx = W.player.x - b.x, want = Math.abs(dx) > range ? Math.sign(dx) : 0; b.vx += clamp(want * speed - b.vx, -500 * dt, 500 * dt); b.phase2 = (b.phase2 ?? 0) + Math.abs(b.vx) * dt * 0.02; };
const hover = (h, sway, speed) => (W, b, dt) => { const z = b.arena, mid = (z.lockX0 + z.lockX1) / 2; const tx = clamp(mid + Math.sin(b.t * 0.5) * sway, z.lockX0 + 80, z.lockX1 - 80), ty = b.floor - h * TILE + Math.sin(b.t * 1.1) * 18; b.vx = clamp((tx - b.x) * 1.4, -speed, speed); b.vy = clamp((ty - b.y) * 1.6, -speed, speed); };
const rail = (h, speed) => (W, b, dt) => { const z = b.arena, tx = clamp(W.player.x, z.lockX0 + 90, z.lockX1 - 90); b.vx += clamp(clamp(tx - b.x, -1, 1) * speed - b.vx, -260 * dt, 260 * dt); b.vy = (b.floor - h * TILE - b.y) * 3; };

export const BOSSES = {
  harbormaster: { name: 'The Harbormaster', hp: 1500, hw: 46, hh: 78, move: walker(80, 200), grav: true, cinders: 260, note: -12,
    phases: [[fan(5, 0.7, 430, 9, 2, 0.4), slam(), mortars(4)], [slam(), fan(7, 0.9, 470, 9, 3, 0.32), summon('jingle', 3), mortars(7), slam(520)]] },
  trellis: { name: 'Mother Trellis', hp: 2700, hw: 52, hh: 58, move: hover(7.5, 420, 160), fly: true, cinders: 340, note: -9,
    phases: [[ring(16, 260, 8, 2), seeds(6), summon('ting', 2)], [sweep(0), ring(20, 280, 8, 3, 0.5), seeds(8), fan(5, 0.5, 520, 9, 3)], [spiral(3, 250, 2.6), sweep(0, 1.8), summon('hum', 1), seeds(10), ring(24, 300, 9, 3, 0.45, 0.35)]] },
  crucible: { name: 'The Crucible', hp: 3900, hw: 62, hh: 54, move: rail(9, 250), fly: true, cinders: 420, note: -14,
    phases: [[rain(2.2), mortars(6, 0.15), fan(5, 0.6, 480, 10, 2)], [rain(3), cross(2, 2.4, 0.5), summon('jingle', 4), mortars(8, 0.13)], [cross(3, 3, 0.5), rain(3.2), ring(22, 290, 10, 3, 0.5, 0.35), mortars(10, 0.12)]] },
  stillwater: { name: 'Stillwater', hp: 4300, hw: 18, hh: 46, scale: 1.65, move: walker(210, 220), grav: true, humanoid: true, cinders: 480, note: -5, body: '#dfeaf2', trim: '#4a5a86',
    phases: [[fan(3, 0.18, 760, 11, 3, 0.18), blink(), charge(), icicles(6)], [blink(), fan(7, 0.7, 620, 10, 2, 0.3), charge(860), icicles(10, 0.12)], [blink(), charge(920), blink(), fan(9, 1, 640, 10, 3, 0.24), icicles(14, 0.1), slam(560)]] },
  firstbell: { name: 'The First Bell', hp: 7200, hw: 78, hh: 86, move: hover(8, 300, 110), fly: true, cinders: 900, note: -19,
    phases: [[ring(22, 250, 9, 3, 0.6, 0.35), fan(7, 0.8, 480, 10, 2), icicles(8)], [cross(3, 3.2, 0.45), summon('ting', 3), spiral(3, 260, 2.6, 9), mortars(8, 0.14)], [cross(4, 3.4, 0.42), ring(28, 290, 10, 4, 0.45, 0.32), icicles(16, 0.1), spiral(4, 270, 3, 9), summon('dome', 2)]] },
};
export function makeBoss(W, id, x, y, zone) {
  const def = BOSSES[id], hp = def.hp * W.diff.enemyHp;
  return { type: id, boss: true, team: 1, def: { ...def, ai: 'boss', cinders: def.cinders }, x, y: y - def.hh, vx: 0, vy: 0, hw: def.hw, hh: def.hh, scale: def.scale ?? 1, hp, max: hp, phase: 0, stage: 0, face: -1, aim: Math.PI, t: 0, cool: 1.6, i: 0, flash: 0, recoil: 0, zone, arena: W.level.zones[zone], dmgMul: (1 + 0.1 * W.mission.act) * W.diff.enemyDmg, shield: 0, asleep: true };
}
export function updateBoss(W, b, dt) {
  b.t += dt; b.flash = Math.max(0, b.flash - dt * 6); b.recoil *= Math.exp(-10 * dt); b.floor ??= W.level.floorBelow(b.x, b.y + b.hh);
  if (b.asleep) return;
  const list = b.def.phases[b.stage];
  const want = b.def.phases.length - Math.ceil(b.hp / b.max * b.def.phases.length);
  if (want > b.stage && !b.cur) { b.stage = Math.min(want, b.def.phases.length - 1); b.i = 0; b.cool = 1.4; W.emit('stage', b); W.shots = W.shots.filter(s => s.team === 0); }
  b.chillT = Math.max(0, (b.chillT ?? 0) - dt); const k = b.chillT > 0 ? 0.8 : 1; dt *= k;
  if (!b.cur) { b.def.move(W, b, dt); b.cool -= dt; if (b.cool <= 0 && !W.player.dead) { b.cur = list[b.i++ % list.length]; b.ct = -b.cur.wind; b.shotI = 0; b.nextShot = 0; W.emit('windup', b); } }
  else {
    const c = b.cur, before = b.ct; b.ct += dt; b.vx *= 1 - 4 * dt; if (b.def.fly) b.def.move(W, b, dt);
    if (before < 0 && b.ct >= 0) c.start?.(W, b);
    if (b.ct >= 0) { c.tick?.(W, b, dt); while (c.every && b.nextShot <= b.ct && b.nextShot < c.dur && b.shotI < (c.max ?? 999)) { c.shot(W, b, b.shotI++); b.nextShot += c.every; b.recoil = 6; } }
    if (b.ct > c.dur) { b.cur = null; b.cool = [1.15, 0.9, 0.7][b.stage] ?? 0.7; }
  }
  b.winding = b.cur && b.ct < 0 ? 1 + b.ct / b.cur.wind : 0;
  if (b.def.grav) b.vy = Math.min(900, b.vy + 1750 * dt);
  const wasDrop = b.dropT; b.dropT = 1; // bosses ignore one-way planks
  if (b.def.fly) { b.x += b.vx * dt; b.y += b.vy * dt; } else W.level.move(b, dt);
  b.dropT = wasDrop; if (b.ground) b.phase += Math.abs(b.vx) * dt * 0.034 / b.scale;
  b.x = clamp(b.x, b.arena.lockX0 + b.hw, b.arena.lockX1 - b.hw); const dx = W.player.x - b.x; if (Math.abs(dx) > 6) b.face = Math.sign(dx); b.aim = aimAt(W, b);
  if (!W.player.dead && Math.abs(dx) < b.hw + 6 && Math.abs(W.player.y - b.y) < b.hh + 16) W.hurtPlayer(D(b, b.cur?.contact ?? 12), Math.sign(dx || 1) * 420, 'contact');
}
