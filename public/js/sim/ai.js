import { TILE } from '../config.js';
import { ENEMIES } from '../data/enemies.js';
import { TAU, angDiff, clamp, rand } from './math.js';

export function makeEnemy(W, type, x, y, o = {}) {
  const def = ENEMIES[type], act = W.mission.act, d = W.diff;
  const hp = def.hp * (1 + 0.24 * act) * d.enemyHp * (o.hpMul ?? 1);
  return { type, def, team: 1, x, y: o.ceiling ? y - TILE + def.hh : y - def.hh, vx: 0, vy: 0, hw: def.hw, hh: def.hh, hp, max: hp, scale: def.scale ?? 1, face: o.face ?? -1, aim: (o.face ?? -1) < 0 ? Math.PI : 0,
    ground: false, phase: rand(TAU), alert: !!o.alert, cool: rand(0.4, 1.4), wind: 0, left: 0, recoil: 0, home: x, wander: rand(TAU), shield: def.shield ? def.shield * (1 + 0.2 * act) : 0, zone: o.zone ?? -1, wave: o.wave ?? 0, ceiling: !!o.ceiling, flash: 0, t: rand(9), dmgMul: (1 + 0.13 * act) * d.enemyDmg };
}
export function updateEnemy(W, e, dt) {
  const L = W.level, p = W.player, def = e.def; e.t += dt; e.flash = Math.max(0, e.flash - dt * 6); e.recoil *= Math.exp(-14 * dt);
  if (e.burnT > 0) { e.burnT -= dt; e.burnTick = (e.burnTick ?? 0) - dt; if (e.burnTick <= 0) { e.burnTick = 0.25; W.hurt(e, e.burnDps * 0.25, { x: e.x, y: e.y, vx: 0, vy: 0, quiet: true, fire: true }); if (e.dead) return; } }
  e.chillT = Math.max(0, (e.chillT ?? 0) - dt); e.stun = Math.max(0, (e.stun ?? 0) - dt);
  const slow = e.chillT > 0 ? 0.45 : 1, d = Math.hypot(p.x - e.x, p.y - e.y);
  if (def.ai === 'static') return;
  // The sight test is a ray walk, so stagger it instead of paying for it every frame.
  e.seeT = (e.seeT ?? rand(0.15)) - dt;
  if (e.seeT <= 0) { e.seeT = 0.12; e.sees = !p.dead && d < (def.sight ?? 720) && L.los({ x: e.x, y: e.y - e.hh * 0.5 }, { x: p.x, y: p.y - 10 }); }
  if (e.sees && !e.alert && (d < 520 || Math.sign(p.x - e.x) === e.face)) { W.alert(e); }
  if (e.sees) e.lastSeen = { x: p.x, y: p.y };
  if (def.ai === 'roller') return roller(W, e, dt, d, slow);
  if (def.ai === 'fly') return flyer(W, e, dt, d, slow);
  let want = 0;
  if (e.alert && !e.stun) {
    const tgt = e.lastSeen ?? p, ta = Math.atan2(tgt.y - 6 - (e.y - e.hh * 0.45), tgt.x - e.x);
    if (e.wind <= 0 || !def.fire?.laser || e.wind > 0.3) e.aim += clamp(angDiff(e.aim, ta), -(def.fire?.laser ? 2.4 : 6) * dt * slow, (def.fire?.laser ? 2.4 : 6) * dt * slow);
    if (def.ai === 'ground') e.face = Math.cos(e.aim) >= 0 ? 1 : -1;
    const busy = e.wind > 0 || e.left > 0;
    if (!busy || def.gun === 'scatter') {
      const dx = tgt.x - e.x;
      if (!e.sees) want = Math.abs(dx) > 30 ? Math.sign(dx) : 0;
      else if (d > def.range) want = Math.sign(dx);
      else if (d < def.range * 0.45 && def.gun !== 'scatter') want = -Math.sign(dx);
      else if (def.gun === 'rifle') want = Math.sin(e.t * 0.9 + e.wander) > 0.55 ? 1 : Math.sin(e.t * 0.9 + e.wander) < -0.55 ? -1 : 0;
    }
    trigger(W, e, dt * slow);
  } else if (def.ai === 'ground' && !e.stun) { // unhurried patrol
    want = Math.sin(e.t * 0.5 + e.wander) > 0.2 ? Math.sign(e.home + Math.sin(e.t * 0.23 + e.wander) * 70 - e.x) * 0.35 : 0;
    if (want) { e.face = Math.sign(want); e.aim = e.face > 0 ? 0.15 : Math.PI - 0.15; }
  }
  if (def.ai === 'turret') return;
  if (want && e.ground) {
    const s = Math.sign(want), fx = e.x + s * (e.hw + 10), foot = e.y + e.hh;
    if (L.solidPx(fx, foot - 8)) { // step up if the wall is low enough, otherwise stop
      if (e.alert && !L.solidPx(fx, foot - 2 * TILE - 8) && !L.solidPx(e.x, foot - e.hh * 2 - TILE * 1.6)) e.vy = L.solidPx(fx, foot - TILE - 8) ? -590 : -450; else want = 0;
    } else {
      let drop = 0; while (drop < 5 && !L.solidPx(fx, foot + 6 + drop * TILE) && L.get(Math.floor(fx / TILE), Math.floor((foot + 6 + drop * TILE) / TILE)) !== 2) drop++;
      if (drop && (drop > 4 || !e.alert || hazardBelow(L, fx, foot, drop))) want = 0;
    }
  }
  const tv = want * def.speed * slow * (def.gun === 'scatter' && e.wind > 0 ? 0.3 : 1);
  if (!e.stun) e.vx += clamp(tv - e.vx, -1500 * dt, 1500 * dt); else e.vx *= 1 - 2 * dt;
  e.vy = Math.min(900, e.vy + 1750 * dt);
  L.move(e, dt); if (e.ground) e.phase += Math.abs(e.vx) * dt * 0.034 / (e.scale || 1);
  if (L.hazard(e)) W.hurt(e, 9999, { x: e.x, y: e.y, vx: 0, vy: -100, quiet: true });
}
const hazardBelow = (L, x, foot, drop) => { for (let i = 0; i <= drop; i++) { const t = L.get(Math.floor(x / TILE), Math.floor((foot + 6 + i * TILE) / TILE)); if (t === 3 || t === 4) return true; } return false; };

function trigger(W, e, dt) {
  const f = e.def.fire; if (!f) return;
  if (e.left > 0) { e.gapT -= dt; if (e.gapT <= 0) { e.gapT = f.gap; e.left--; shoot(W, e, f); if (!e.left) e.cool = f.cool * rand(0.8, 1.25); } return; }
  if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { e.left = f.burst; e.gapT = 0; } return; }
  e.cool -= dt;
  if (e.cool <= 0 && e.sees && !(e.def.gun === 'scatter' && Math.hypot(W.player.x - e.x, W.player.y - e.y) > 300)) { e.wind = f.wind; W.emit('windup', e); }
}
export const muzzle = e => ({ x: e.x + Math.cos(e.aim) * (e.hw + 20 * (e.scale || 1)), y: e.y - (e.def.ai === 'ground' ? 14 * (e.scale || 1) : 0) + Math.sin(e.aim) * 24 * (e.scale || 1) });
export function enemyShot(W, x, y, ang, speed, dmg, o = {}) {
  W.shots.push({ team: 1, kind: 'shot', x, y, px: x, py: y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r: 6, dmg, life: 3, t: 0, pierce: 0, bounce: 0, grav: 0, color: '#ff6a5c', hits: new Set(), ...o });
}
/** Lobs a shell that lands on (tx,ty) after `time` seconds. */
export function lob(W, x, y, tx, ty, time, dmg, blast, o = {}) {
  const g = 900; W.shots.push({ team: 1, kind: 'shell', x, y, px: x, py: y, vx: (tx - x) / time, vy: (ty - y) / time - g * time / 2, r: 8, dmg, blast, life: 6, t: 0, pierce: 0, bounce: 0, grav: g, color: '#ff8b4a', hits: new Set(), ...o });
}
function shoot(W, e, f) {
  let m = muzzle(e); const dmg = f.dmg * e.dmgMul; e.recoil = 5;
  if (W.level.ray(e.x, m.y, 0, 1) === 0 || !W.level.los({ x: e.x, y: e.y - e.hh * 0.4 }, m)) m = { x: e.x, y: e.y - e.hh * 0.4 };
  W.emit('efire', { x: m.x, y: m.y, ang: e.aim, e });
  if (f.lob) { const t = e.lastSeen ?? W.player; return lob(W, m.x, m.y - 6, t.x + rand(-30, 30), t.y + 20, clamp(Math.abs(t.x - m.x) / 420, 0.75, 1.5), dmg, f.blast); }
  if (f.drop) return void W.shots.push({ team: 1, kind: 'shell', x: e.x, y: e.y + 18, px: e.x, py: e.y, vx: e.vx * 0.3, vy: 60, r: 8, dmg, blast: f.blast, life: 5, t: 0, pierce: 0, bounce: 0, grav: 900, color: '#ff8b4a', hits: new Set() });
  const n = f.count ?? 1;
  for (let i = 0; i < n; i++) enemyShot(W, m.x, m.y, e.aim + rand(-f.spread, f.spread) + (n > 1 ? (i / (n - 1) - 0.5) * f.spread : 0), f.speed * (n > 1 ? rand(0.9, 1.1) : 1), dmg, { life: f.life ?? 3, r: f.laser ? 5 : 6, by: e });
}
function roller(W, e, dt, d, slow) {
  if (e.alert && !e.stun) { const s = Math.sign(W.player.x - e.x); e.vx += s * 900 * slow * dt; e.vx = clamp(e.vx, -e.def.speed * slow, e.def.speed * slow); if (e.wall && e.ground) e.vy = -520; }
  else e.vx *= 1 - 3 * dt;
  e.vy = Math.min(900, e.vy + 1750 * dt); W.level.move(e, dt); e.phase += e.vx * dt / e.hw;
  if (W.level.hazard(e)) return W.hurt(e, 9999, { x: e.x, y: e.y, vx: 0, vy: 0, quiet: true });
  if (e.alert && d < 46 && !W.player.dead) { e.fuse = (e.fuse ?? 0.28) - dt; if (e.fuse <= 0) W.hurt(e, 9999, { x: e.x, y: e.y, vx: 0, vy: 0 }); }
}
function flyer(W, e, dt, d, slow) {
  const p = W.player, def = e.def; let tx = e.home + Math.sin(e.t * 0.7 + e.wander) * 60, ty = e.homeY ??= e.y, sp = 0.4;
  if (e.alert) {
    sp = 1; const a = e.t * 0.6 + e.wander;
    if (def.healer) { // drift toward whoever is most hurt, mend them, keep away from the player
      e.healT = (e.healT ?? 0) - dt;
      if (e.healT <= 0) { e.healT = 0.5; e.pat = W.enemies.filter(o => o !== e && !o.boss && o.def.ai !== 'static' && o.hp < o.max && Math.hypot(o.x - e.x, o.y - e.y) < 420).sort((q, r) => q.hp / q.max - r.hp / r.max)[0]; if (e.pat) { e.pat.hp = Math.min(e.pat.max, e.pat.hp + e.pat.max * 0.09); W.emit('heal', { a: e, b: e.pat }); } }
      if (e.pat?.dead) e.pat = null;
      tx = e.pat ? e.pat.x : p.x + Math.sign(e.x - p.x) * def.range; ty = (e.pat ? e.pat.y : p.y) - 150;
    } else if (def.above) { tx = p.x + Math.sin(a * 2) * 90; ty = p.y - 230; }
    else { tx = p.x + Math.cos(a) * def.range; ty = p.y - 130 + Math.sin(a * 1.7) * 60; }
    const ta = def.above ? Math.PI / 2 : Math.atan2(p.y - 8 - e.y, p.x - e.x); e.aim += clamp(angDiff(e.aim, ta), -5 * dt, 5 * dt); e.face = p.x > e.x ? 1 : -1;
    if (!e.stun && (!def.above || Math.abs(p.x - e.x) < 110 || e.wind > 0 || e.left > 0)) trigger(W, e, dt * slow);
  }
  if (!e.stun) { const dx = tx - e.x, dy = ty - e.y, l = Math.hypot(dx, dy) || 1, v = Math.min(1, l / 60) * def.speed * sp * slow; e.vx += clamp(dx / l * v - e.vx, -520 * dt, 520 * dt); e.vy += clamp(dy / l * v - e.vy, -520 * dt, 520 * dt); }
  const hx = e.vx, hy = e.vy; W.level.move(e, dt); if (e.ground) e.vy = -Math.abs(hy) * 0.5; if (e.wall) { e.vx = -hx * 0.5; e.wander += 1; }
}
