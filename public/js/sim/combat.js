import { angDiff, clamp, rand, segBox, segDist } from './math.js';

/** Fires one trigger pull of weapon w. Returns nothing; everything lands in world.shots. */
export function fireWeapon(W, p, w, x, y, ang) {
  const sp = w.spread * p.stats.spread, crit = 1.75 + w.crit + p.stats.crit;
  const base = { team: 0, x, y, r: w.r, dmg: w.dmg, crit, color: w.color, life: w.life, pierce: w.pierce, bounce: w.bounce, grav: w.grav, kind: w.kind, weapon: w.id };
  W.emit('fire', { x, y, ang, w });
  if (w.kind === 'melee') return melee(W, p, w, ang);
  if (w.kind === 'arc') return arc(W, w, x, y, ang, crit);
  if (w.kind === 'beam' || w.kind === 'lance') return beam(W, w, x, y, ang + rand(-sp, sp), crit, w.kind === 'lance' ? 9 : 4);
  if (w.kind === 'harp') {
    p.harp = clamp((W.time - (p.harpT ?? -9) < 0.15 ? p.harp ?? 0 : 0) + 0.035, 0, 1); p.harpT = W.time;
    const fan = w.spread * (1 - p.harp * 0.92);
    for (let i = 0; i < w.count; i++) beam(W, w, x, y, ang + (i / (w.count - 1) - 0.5) * 2 * fan, crit, 2.5, i);
    return;
  }
  for (let i = 0; i < w.count; i++) {
    const fan = w.count > 1 && !w.parallel ? (i / (w.count - 1) - 0.5) * sp * 1.6 : 0;
    const a = ang + fan + rand(-sp, sp) * (w.parallel ? 1 : 0.6), v = w.speed * (w.count > 3 ? rand(0.88, 1.08) : 1);
    const off = w.parallel ? (i - (w.count - 1) / 2) * w.parallel : 0;
    W.shots.push({ ...base, x: x - Math.sin(ang) * off, y: y + Math.cos(ang) * off, vx: Math.cos(a) * v, vy: Math.sin(a) * v, blast: w.blast, homing: w.homing, burn: w.burn, seek: w.seek, reach: w.reach, wellT: w.wellT, speed: w.speed, t: 0, hits: new Set(), px: x, py: y, ...(w.kind === 'cloud' ? { life: 0.55, cloudT: w.life } : {}) });
  }
}
function melee(W, p, w, ang) {
  W.emit('slash', { x: p.x, y: p.y - 6, ang, reach: w.reach, color: w.color });
  for (const e of W.enemies) {
    const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
    if (d < w.reach + Math.max(e.hw, e.hh) * 0.7 && Math.abs(angDiff(ang, Math.atan2(dy, dx))) < 1.15 && W.level.los(p, e))
      W.hurt(e, w.dmg, { x: e.x, y: e.y - e.hh * 0.3, vx: Math.cos(ang) * 500, vy: Math.sin(ang) * 300 - 120, melee: true });
  }
  for (const pr of W.props) if (Math.hypot(pr.x - p.x, pr.y - 16 - p.y) < w.reach + 10) W.hurtProp(pr, w.dmg);
  p.parry = { t: 0.16, ang, reach: w.reach, dmg: w.dmg };
}
function targets(W, x, y, max, seen) {
  return W.enemies.filter(e => !seen.has(e) && Math.hypot(e.x - x, e.y - y) < max + e.hw).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
}
function arc(W, w, x, y, ang, crit) {
  const seen = new Set(); let from = { x, y };
  let e = targets(W, x, y, w.reach, seen).find(t => Math.abs(angDiff(ang, Math.atan2(t.y - y, t.x - x))) < 0.5 && W.level.los(from, t));
  if (!e) { const d = W.level.ray(x, y, ang, w.reach * 0.8); W.emit('bolt', { x0: x, y0: y, x1: x + Math.cos(ang) * d, y1: y + Math.sin(ang) * d, color: w.color }); return; }
  for (let i = 0; e && i <= w.chain; i++) {
    seen.add(e); W.emit('bolt', { x0: from.x, y0: from.y, x1: e.x, y1: e.y, color: w.color });
    W.hurt(e, w.dmg * Math.pow(0.8, i), { x: e.x, y: e.y, vx: (e.x - from.x) * 0.4, vy: -60, shock: true });
    from = { x: e.x, y: e.y }; e = targets(W, from.x, from.y, 210, seen).find(t => W.level.los(from, t));
  }
}
function beam(W, w, x, y, ang, crit, width, idx = 0) {
  let len = W.level.ray(x, y, ang, w.reach); const cx = Math.cos(ang), cy = Math.sin(ang);
  const hit = [];
  for (const e of W.enemies) { const t = segBox(x, y, x + cx * len, y + cy * len, e.x, e.y, e.hw + width, e.hh + width); if (t >= 0) hit.push([t * len, e]); }
  for (const pr of W.props) { if (segBox(x, y, x + cx * len, y + cy * len, pr.x, pr.y - 16, 16, 16) >= 0) W.hurtProp(pr, w.dmg); }
  hit.sort((a, b) => a[0] - b[0]);
  let n = 0;
  for (const [d, e] of hit) {
    const hx = x + cx * d, hy = y + cy * d;
    W.hurt(e, w.dmg, { x: hx, y: hy, vx: cx * (w.kind === 'lance' ? 600 : 40), vy: cy * 200, crit, from: ang, chill: w.chill, heavy: w.kind === 'lance' });
    if (++n > w.pierce) { len = d; break; }
  }
  W.emit(w.kind === 'lance' ? 'lance' : 'beam', { x0: x, y0: y, x1: x + cx * len, y1: y + cy * len, color: w.color, width, idx });
}

const nearestEnemy = (W, s, max, skip) => {
  let b = null, bd = max;
  for (const e of W.enemies) { if (skip?.has(e)) continue; const d = Math.hypot(e.x - s.x, e.y - s.y); if (d < bd && W.level.los(s, e)) { b = e; bd = d; } }
  return b;
};
function steer(s, tx, ty, rate, dt) {
  const v = Math.hypot(s.vx, s.vy), a = Math.atan2(s.vy, s.vx), d = angDiff(a, Math.atan2(ty - s.y, tx - s.x));
  const n = a + clamp(d, -rate * dt, rate * dt); s.vx = Math.cos(n) * v; s.vy = Math.sin(n) * v;
}
export function updateShots(W, dt) {
  const L = W.level, p = W.player;
  for (const s of W.shots) {
    s.t += dt; s.life -= dt; s.px = s.x; s.py = s.y;
    if (s.kind === 'well' && s.open) { updateWell(W, s, dt); continue; }
    if (s.kind === 'cloud' && s.open) { updateCloud(W, s, dt); continue; }
    if (s.grav) s.vy += s.grav * dt;
    if (s.homing && s.t > 0.12) {
      const tgt = s.team === 0 ? (s.tgt && !s.tgt.dead ? s.tgt : (s.tgt = nearestEnemy(W, s, 620))) : p;
      if (tgt) steer(s, tgt.x, tgt.y, s.homing, dt);
    }
    if (s.release) s.release = s.release.filter(([t, e]) => (t > s.t ? true : (s.hits.delete(e), false))); // the comet may hit again after a beat
    if (s.kind === 'comet') { const a = W.aim; steer(s, a.x, a.y, 9, dt); }
    if (s.kind === 'crane' && s.t > 0.3) { const v = Math.hypot(s.vx, s.vy); if (v < 760) { s.vx *= 1 + dt; s.vy *= 1 + dt; } }
    if (s.kind === 'flame') { s.r += 26 * dt; s.vx *= 1 - 1.6 * dt; s.vy = s.vy * (1 - 1.6 * dt) - 60 * dt; }
    if (s.kind === 'wave') { if (!L.solidPx(s.x, s.y + 30) || L.solidPx(s.x + Math.sign(s.vx) * 14, s.y)) { s.dead = true; continue; } }
    const len = Math.hypot(s.vx, s.vy) * dt, ang = Math.atan2(s.vy, s.vx), wall = L.ray(s.x, s.y, ang, len), blocked = wall < len;
    const nx = s.x + Math.cos(ang) * wall, ny = s.y + Math.sin(ang) * wall;
    if (s.team === 0) hitEnemies(W, s, nx, ny, ang); else hitPlayer(W, s, nx, ny);
    if (s.dead || s.open) continue;
    if (!s.ghost && (s.team === 0 || s.blast)) for (const pr of W.props) if (segBox(s.x, s.y, nx, ny, pr.x, pr.y - 16, 16 + s.r * 0.5, 16 + s.r * 0.5) >= 0) {
      if (s.kind === 'flame') { W.hurtProp(pr, s.dmg * 0.4); continue; }
      W.hurtProp(pr, s.dmg); s.x = nx; s.y = ny; if (s.pierce-- <= 0) end(W, s, false); break;
    }
    if (s.dead) continue;
    s.x = nx; s.y = ny;
    if (blocked) impact(W, s, ang);
    if (!s.dead && s.life <= 0) { if (s.kind === 'well' || s.kind === 'cloud') open(W, s); else end(W, s, false); }
  }
  W.shots = W.shots.filter(s => !s.dead);
}
function open(W, s) { s.open = true; s.t = 0; s.life = s.kind === 'well' ? s.wellT : 99; s.vx = s.vy = 0; if (s.kind === 'cloud') { s.y = Math.max(s.y - 40, 40); s.life = s.cloudT; } W.emit('open', s); }
function impact(W, s, ang) {
  if (s.kind === 'well') return open(W, s);
  if (s.kind === 'cloud') return open(W, s);
  if (s.bounce > 0) {
    s.bounce--; const tx = Math.cos(ang), ty = Math.sin(ang);
    s.x -= tx * 1.5; s.y -= ty * 1.5;
    const hx = W.level.solidPx(s.x + Math.sign(tx) * 4, s.y), damp = s.kind === 'grenade' ? 0.55 : 1;
    if (hx) s.vx *= -damp; else { s.vy *= -damp; if (s.kind === 'grenade') s.vx *= 0.75; }
    if (s.kind === 'disc') s.hits.clear();
    W.emit('bounce', s); return;
  }
  end(W, s, true);
}
export function end(W, s, wall) {
  if (s.dead) return; s.dead = true;
  if (s.blast && s.kind !== 'well') W.explode(s.x - s.vx * 0.004, s.y - s.vy * 0.004, s.blast, s.dmg, s.team, s.color);
  else W.emit('impact', { x: s.x, y: s.y, color: s.color, ang: Math.atan2(s.vy, s.vx), wall, team: s.team });
}
function hitEnemies(W, s, nx, ny, ang) {
  const list = [];
  for (const e of W.enemies) { if (s.hits.has(e) || e.ghost) continue; const t = segBox(s.x, s.y, nx, ny, e.x, e.y, e.hw + s.r, e.hh + s.r * 0.6); if (t >= 0) list.push([t, e]); }
  list.sort((a, b) => a[0] - b[0]);
  for (const [t, e] of list) {
    const hx = s.x + (nx - s.x) * t, hy = s.y + (ny - s.y) * t;
    s.hits.add(e);
    if (s.kind === 'well' || s.kind === 'cloud') { s.x = hx; s.y = hy; s.dead = false; return open(W, s); }
    if ((s.kind === 'rocket' || s.kind === 'grenade')) { s.x = hx; s.y = hy; s.life = 0; return end(W, s, false); }
    const res = W.hurt(e, s.dmg, { x: hx, y: hy, vx: s.vx * 0.35, vy: s.vy * 0.25 - 40, crit: s.kind === 'flame' ? 1 : s.crit, from: ang, burn: s.burn });
    if (res === 'blocked') { s.dead = true; return; }
    if (s.kind === 'comet') { (s.release ??= []).push([s.t + 0.25, e]); continue; }
    if (s.seek > 0) {
      const n = nearestEnemy(W, { x: hx, y: hy }, 420, s.hits);
      if (n) { s.seek--; const a = Math.atan2(n.y - n.hh * 0.5 - hy, n.x - hx), v = Math.hypot(s.vx, s.vy); s.x = hx; s.y = hy; s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; s.dmg *= 0.85; W.emit('bounce', s); return; }
    }
    if (s.pierce-- <= 0) { s.x = hx; s.y = hy; return end(W, s, false); }
  }
}
function hitPlayer(W, s, nx, ny) {
  const p = W.player; if (p.dead) return;
  if (p.parry && !s.blast && Math.hypot(s.x - p.x, s.y - p.y) < p.parry.reach + 20 && Math.abs(angDiff(p.parry.ang, Math.atan2(s.y - p.y, s.x - p.x))) < 1.3 && s.kind !== 'wave') {
    const v = Math.hypot(s.vx, s.vy); Object.assign(s, { team: 0, vx: Math.cos(p.parry.ang) * v * 1.3, vy: Math.sin(p.parry.ang) * v * 1.3, dmg: Math.max(s.dmg * 2, p.parry.dmg * 0.5), hits: new Set(), pierce: 0, crit: 1.75, homing: 0, grav: 0, life: 1.5, color: '#9ff0e6' });
    W.emit('parry', s); return;
  }
  if (segBox(s.x, s.y, nx, ny, p.x, p.y, p.hw + s.r * 0.6, p.hh + s.r * 0.4) < 0) return;
  if (p.inv > 0) return;
  if (s.blast) { s.x = nx; s.y = ny; return end(W, s, false); }
  W.hurtPlayer(s.dmg, s.vx * 0.2, s.by); if (s.kind !== 'wave') end(W, s, false); else s.dead = true;
}
function updateWell(W, s, dt) {
  for (const e of W.enemies) {
    if (e.boss || e.def.ai === 'static' || e.def.ai === 'turret') continue;
    const dx = s.x - e.x, dy = s.y - e.y, d = Math.hypot(dx, dy) || 1;
    if (d < s.blast * 1.6) { const f = 2600 * (1 - d / (s.blast * 1.7)) * dt; e.vx += dx / d * f; e.vy += dy / d * f - 900 * dt; e.stun = Math.max(e.stun ?? 0, 0.15); }
  }
  s.tick = (s.tick ?? 0) - dt;
  if (s.tick <= 0) { s.tick = 0.2; for (const e of [...W.enemies]) if (Math.hypot(e.x - s.x, e.y - s.y) < s.blast * 0.75 + e.hw) W.hurt(e, s.dmg, { x: e.x, y: e.y, vx: 0, vy: 0, quiet: true }); }
  if (s.life <= 0) { s.dead = true; W.explode(s.x, s.y, s.blast * 0.8, s.dmg * 4, 0, s.color); }
}
function updateCloud(W, s, dt) {
  const t = nearestEnemy(W, s, 700); if (t) { s.x += clamp(t.x - s.x, -1, 1) * 70 * dt; }
  s.tick = (s.tick ?? 0.2) - dt;
  if (s.tick <= 0) {
    const e = nearestEnemy(W, s, s.reach); s.tick = e ? 0.34 : 0.1;
    if (e) { W.emit('bolt', { x0: s.x + rand(-20, 20), y0: s.y + 10, x1: e.x, y1: e.y, color: s.color, big: true }); W.hurt(e, s.dmg, { x: e.x, y: e.y - e.hh, vx: 0, vy: 80, shock: true }); }
  }
  if (s.life <= 0) s.dead = true;
}
/** Enemy beams: a harmless telegraph line first, then a burning one. */
export function updateLasers(W, dt) {
  for (const l of W.lasers) {
    l.t += dt; if (l.follow) { l.x = l.follow.x + (l.ox ?? 0); l.y = l.follow.y + (l.oy ?? 0); if (l.follow.dead) l.dead = true; }
    const on = l.t > l.tele; if (on) l.ang += (l.av ?? 0) * dt;
    l.len = W.level.ray(l.x, l.y, l.ang, l.max ?? 1600); l.on = on;
    if (on && !W.player.dead && segDist(W.player.x, W.player.y, l.x, l.y, l.x + Math.cos(l.ang) * l.len, l.y + Math.sin(l.ang) * l.len) < l.width * 0.5 + 12) W.hurtPlayer(l.dmg, Math.cos(l.ang) * 200, 'beam');
    if (l.t > l.tele + l.dur) l.dead = true;
  }
  W.lasers = W.lasers.filter(l => !l.dead);
}
