import { DIFFICULTY, TILE } from '../config.js';
import { playerStats, weaponStats } from '../data/weapons.js';
import { makeEnemy, updateEnemy } from './ai.js';
import { BOSSES, makeBoss, updateBoss } from './bosses.js';
import { fireWeapon, updateLasers, updateShots } from './combat.js';
import { Level, T } from './level.js';
import { angDiff, clamp, pick, rand } from './math.js';
import { MOVE, makePlayer, movePlayer } from './player.js';
import { Ragdoll, pose } from './pose.js';

export class World {
  /** opts: { mission, difficulty, stats, loadout: [weaponId], ups: {id: {power,action,reserve,mastery}}, emit } */
  constructor(o) {
    this.mission = o.mission; this.diff = DIFFICULTY[o.difficulty ?? 'gale']; this.emit = o.emit ?? (() => {});
    this.level = new Level(o.mission); this.stats = playerStats(o.stats);
    this.time = 0; this.clock = 0; this.enemies = []; this.shots = []; this.lasers = []; this.props = []; this.drops = []; this.ragdolls = []; this.signs = []; this.pending = [];
    this.radio = []; this.earned = 0; this.kills = 0; this.deaths = 0; this.caches = 0; this.cachesTotal = 0; this.combo = 0; this.comboT = 0; this.state = 'play'; this.lull = false; this.aim = { x: 0, y: 0 }; this.hitstop = 0;
    for (const it of this.level.items) {
      if (it.t === 'P') this.player = makePlayer(it.x, it.y, this.stats);
      else if (it.t === 'X') this.exit = { x: it.x, y: it.y };
      else if (it.t === 'enemy') { const args = [it.enemy, it.x, it.y, { zone: it.zone, wave: it.wave, ceiling: it.ceiling && it.enemy === 'yoke' }]; if (it.wave) this.pending.push({ zone: it.zone, wave: it.wave, args }); else this.spawn(...args); }
      else if (it.t === 'R') { if (this.mission.goal === 'relays') this.spawn('relay', it.x, it.y, { zone: it.zone }); }
      else if (it.t === 'BOSS') { this.boss = makeBoss(this, this.mission.boss, it.x, it.y, it.zone); this.enemies.push(this.boss); }
      else if (it.t === 'c' || it.t === 'b') this.props.push({ kind: it.t === 'c' ? 'crate' : 'barrel', x: it.x, y: it.y, hp: it.t === 'c' ? 22 : 16 });
      else if (it.t === '*') { this.cachesTotal++; this.drops.push({ kind: 'cache', x: it.x, y: it.y - 18, vx: 0, vy: 0, fixed: true, t: rand(6) }); }
      else if (it.t === '+') this.drops.push({ kind: 'health', x: it.x, y: it.y - 16, vx: 0, vy: 0, fixed: true, t: 0 });
      else if (it.t === 'sign') this.signs.push(it);
    }
    const p = this.player; p.weapons = o.loadout.map(id => { const w = weaponStats(id, o.ups?.[id]); return { id, w, ammo: w.mag, cool: 0, reloadT: 0, idle: 0 }; }); p.slot = 0;
    this.relaysTotal = this.enemies.filter(e => e.type === 'relay').length;
    this.zone = 0; this.done = this.mission.goal === 'reach'; this.totalFoes = this.foes();
    for (const z of this.level.zones) z.cleared = !z.lockX0;
  }
  foes() { return this.enemies.filter(e => e.type !== 'relay').length + this.pending.length; }
  spawn(type, x, y, o) { const e = makeEnemy(this, type, x, y, o); this.enemies.push(e); if (o?.alert) this.emit('spawn', e); return e; }
  alert(e) { if (e.alert) return; e.alert = true; this.emit('alert', e); for (const o of this.enemies) if (!o.alert && !o.boss && o.def.ai !== 'static' && Math.hypot(o.x - e.x, o.y - e.y) < 260) { o.alert = true; o.lastSeen = { x: this.player.x, y: this.player.y }; o.cool += rand(0.2, 0.7); } }
  say(who, text) { this.radio.push({ who, text, t: 0 }); }

  update(rdt, inp) {
    if (this.state === 'won') { this.endT += rdt; }
    const p = this.player;
    if (inp.lullP) { if (this.lull) this.lull = false; else if (p.gale > 12 && !p.dead) { this.lull = true; this.emit('lull', true); } }
    if (this.lull) { p.gale -= MOVE.lull * rdt; if (p.gale <= 0 || p.dead) { p.gale = Math.max(0, p.gale); this.lull = false; } if (!this.lull) this.emit('lull', false); }
    let dt = rdt * (this.lull ? 0.35 : 1);
    if (this.hitstop > 0) { this.hitstop -= rdt; dt *= 0.12; }
    this.time += dt; if (this.state === 'play') this.clock += rdt; this.aim = inp.aim;
    if (this.radio[0]) { this.radio[0].t += rdt; if (this.radio[0].t > 2.4 + this.radio[0].text.length * 0.05) this.radio.shift(); }
    this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    if (p.dead) { p.deadT -= rdt; if (p.deadT <= 0) this.respawn(); } else this.updatePlayer(p, inp, dt);
    this.zones(dt);
    for (const e of [...this.enemies]) { if (e.dead) continue; if (e.boss) updateBoss(this, e, dt); else if (e.alert || Math.abs(e.x - p.x) < 1300) updateEnemy(this, e, dt); }
    updateShots(this, dt); updateLasers(this, dt);
    this.updateDrops(dt);
    this.enemies = this.enemies.filter(e => !e.dead);
    for (const r of this.ragdolls) r.update(this.level, dt);
    this.ragdolls = this.ragdolls.filter(r => r.t < 9).slice(-14);
    if (this.mission.goal === 'relays' && !this.done && !this.enemies.some(e => e.type === 'relay')) this.finishGoal('Relays down. Reach the flare.');
    if (this.mission.goal === 'purge' && !this.done && this.foes() === 0) this.finishGoal('All quiet. Reach the flare.');
    if (this.state === 'play' && this.done && this.exit && !p.dead && Math.abs(p.x - this.exit.x) < 34 && Math.abs(p.y - this.exit.y + 28) < 70) this.win();
  }
  finishGoal(text) { this.done = true; this.emit('goal', text); }
  win() { this.state = 'won'; this.endT = 0; this.lull = false; this.emit('win'); }

  updatePlayer(p, inp, dt) {
    movePlayer(this.level, p, this.state === 'won' ? {} : inp, dt, k => this.emit(k, p));
    p.inv -= dt; p.hurtT += dt; p.recoil *= Math.exp(-16 * dt); p.flash = Math.max(0, p.flash - dt * 5);
    if (p.parry && (p.parry.t -= dt) <= 0) p.parry = null;
    if (!this.lull) p.gale = Math.min(p.stats.gale, p.gale + p.stats.regen * dt * (p.dashT > 0 ? 0 : 1));
    if (p.hurtT > 4) p.hp = Math.min(p.stats.hp, p.hp + p.stats.mend * dt);
    if (p.ground && !this.level.hazard(p)) { p.safeT = (p.safeT ?? 0) - dt; if (p.safeT <= 0) { p.safeT = 0.25; const L = this.level, f = p.y + p.hh + 6; if (L.solidPx(p.x - 26, f) && L.solidPx(p.x + 26, f) && !L.hazard({ ...p, x: p.x - 30 }) && !L.hazard({ ...p, x: p.x + 30 })) p.safe = { x: p.x, y: p.y }; } }
    const hz = this.level.hazard(p);
    if (hz) { this.emit('splash', { x: p.x, y: p.y + p.hh, hz }); p.inv = 0; this.hurtPlayer(22, 0, 'hazard'); if (!p.dead) { p.x = p.safe.x; p.y = p.safe.y; p.vx = p.vy = 0; p.inv = 1; this.emit('blink', p); } return; }
    const sh = pose(p).sh, g = p.weapons[p.slot];
    p.aim = Math.atan2(inp.aim.y - sh.y, inp.aim.x - sh.x); p.face = Math.cos(p.aim) >= 0 ? 1 : -1;
    if (this.state !== 'won') this.weapons(p, inp, dt, sh, g);
  }
  weapons(p, inp, dt, sh, g) {
    if (inp.slot != null && inp.slot !== p.slot && p.weapons[inp.slot]) return this.swap(inp.slot);
    if (inp.swap) return this.swap((p.slot + inp.swap + p.weapons.length) % p.weapons.length);
    for (const o of p.weapons) { o.cool -= dt; if (o !== g && o.ammo < o.w.mag && (o.idle += dt) > 3) { o.ammo = o.w.mag; o.idle = 0; } }
    const w = g.w;
    if (w.mag && g.reloadT > 0) { g.reloadT -= dt; if (g.reloadT <= 0) { g.ammo = w.mag; this.emit('reloaded', p); } return; }
    if (w.mag && (inp.reloadP && g.ammo < w.mag || g.ammo <= 0)) { g.reloadT = w.reload; g.charge = 0; this.emit('reload', p); return; }
    // Semi-automatic weapons remember an early click briefly, so fast clicking never drops a shot.
    g.want = inp.fireP ? 0.16 : (g.want ?? 0) - dt;
    if (g.charge > 0) { g.charge -= dt; if (g.charge <= 0) this.shoot(p, g, sh); return; }
    if (g.cool <= 0 && (w.auto ? inp.fire : g.want > 0 || (inp.fire && inp.auto))) { g.want = 0; if (w.charge) { g.charge = w.charge; this.emit('charge', p); } else this.shoot(p, g, sh); }
  }
  shoot(p, g, sh) {
    const w = g.w; g.cool = Math.max(1 / w.rof, 0.02); if (w.mag) g.ammo--;
    const c = Math.cos(p.aim), s = Math.sin(p.aim), reach = this.level.ray(sh.x, sh.y, p.aim, 44);
    p.recoil = Math.min(14, p.recoil + w.recoil); if (!p.ground) { p.vx -= c * w.recoil * 5; p.vy -= s * w.recoil * 7; }
    fireWeapon(this, p, w, sh.x + c * (reach - 2), sh.y + s * (reach - 2), p.aim);
  }
  swap(i) { const p = this.player; p.weapons[p.slot].reloadT = 0; p.weapons[p.slot].charge = 0; p.weapons[p.slot].idle = 0; p.slot = i; this.emit('swap', p); }

  zones() {
    const p = this.player, L = this.level;
    for (const z of L.zones) {
      if (p.x < z.x0 || p.x >= z.x1) continue;
      if (z.i > this.zone && p.ground) { this.zone = z.i; }
      if (!z.visited) { z.visited = true; for (const [i, who, text] of this.mission.radio ?? []) if (i === z.i) this.say(who, text); }
      if (!z.cleared && !z.locked && !p.dead && p.x > z.lockX0 + 26 && p.x < z.lockX1 - 26) this.lock(z);
    }
    for (const z of L.zones) if (z.locked) this.fight(z);
  }
  lock(z) {
    z.locked = true; for (const g of z.gates) this.level.gateOpen[g] = false; this.emit('gate', z);
    for (const e of this.enemies) if (e.zone === z.i) { if (e.boss) { e.asleep = false; e.cool = 1.8; this.emit('boss', e); } else if (e.def.ai !== 'static') e.alert = true; }
    if (z.hold) { z.t = 0; z.next = 0.5; z.n = 0; }
  }
  unlock(z) { z.locked = false; for (const g of z.gates) this.level.gateOpen[g] = true; this.emit('gateOpen', z); }
  fight(z) {
    const dt = 1 / 60, here = this.enemies.filter(e => e.zone === z.i && e.def.ai !== 'static' && !e.dead);
    if (z.hold) {
      const M = this.mission, limit = M.holdTime; z.t += this.lull ? dt * 0.35 : dt; z.next -= dt;
      const heat = M.endless ? z.t / 45 : z.t / limit, cap = Math.min(16, 5 + Math.floor(heat * (M.endless ? 2 : 4)) + Math.floor(M.act / 2));
      if (z.next <= 0 && here.length < cap && z.t < limit - 3) {
        z.next = Math.max(0.7, 2.6 - heat * (M.endless ? 0.25 : 0.9) - M.act * 0.12); z.n++;
        const kind = z.n % 9 === 8 ? 'H' : z.n % 4 === 3 ? 'F' : z.n % 3 === 1 ? 'M' : 'L', far = z.hold.filter(h => Math.abs(h.x - this.player.x) > 260), at = pick(far.length ? far : z.hold);
        this.spawn(pick(M.roster[kind]), at.x, at.y, { zone: z.i, alert: true, hpMul: M.endless ? 1 + heat * 0.16 : 1 });
      }
      this.holdLeft = limit - z.t; this.holdT = z.t;
      if (z.t >= limit) { for (const e of here) this.kill(e, { vx: 0, vy: -200 }); this.clear(z); this.finishGoal('You held. Reach the flare.'); }
      return;
    }
    if (this.boss && !this.boss.dead && this.boss.zone === z.i) return;
    if (here.length) return;
    const next = this.pending.filter(q => q.zone === z.i).sort((a, b) => a.wave - b.wave)[0];
    if (next) { const wave = this.pending.filter(q => q.zone === z.i && q.wave === next.wave); this.pending = this.pending.filter(q => !wave.includes(q)); for (const q of wave) this.spawn(q.args[0], q.args[1], q.args[2], { ...q.args[3], alert: true }); this.emit('wave'); }
    else this.clear(z);
  }
  clear(z) { z.cleared = true; this.unlock(z); }

  /** Damages an enemy. Returns 'blocked' when a shield ate the hit. */
  hurt(e, dmg, h) {
    if (e.dead || e.asleep) return;
    if (e.shield > 0 && h.from !== undefined && Math.abs(angDiff(h.from + Math.PI, e.aim)) < 1.15 && !h.heavy) { e.shield -= dmg; e.shieldHit = 0.12; this.emit('shield', { e, x: h.x, y: h.y, broke: e.shield <= 0 }); if (e.shield <= 0) e.stun = 0.9; return 'blocked'; }
    const head = h.crit > 1 && e.def.ai !== 'fly' && (!e.boss || e.def.humanoid) && e.type !== 'relay' && h.y < e.y - e.hh * 0.4;
    if (head) dmg *= h.crit;
    e.hp -= dmg; e.flash = 1; this.emit('hit', { e, x: h.x, y: h.y, dmg, head, quiet: h.quiet, fire: h.fire });
    if (h.burn) { e.burnT = 2.2; e.burnDps = Math.max(e.burnDps ?? 0, h.burn); }
    if (h.chill) e.chillT = 0.7;
    if (h.shock && !e.boss) e.stun = Math.max(e.stun ?? 0, 0.1);
    if (!e.boss && e.def.ai !== 'static' && e.def.ai !== 'turret') { const k = 0.3 / (e.scale * e.scale); e.vx += (h.vx ?? 0) * k; e.vy += (h.vy ?? 0) * k; }
    if (!e.boss && !e.alert && e.def.ai !== 'static') { this.alert(e); e.lastSeen = { x: this.player.x, y: this.player.y }; }
    if (e.hp <= 0) this.kill(e, h);
  }
  kill(e, h) {
    if (e.dead) return; e.dead = true; const p = this.player;
    if (e.type !== 'relay') { this.kills++; this.combo++; this.comboT = 3.2; }
    this.emit('kill', { e, vx: h.vx ?? 0, vy: h.vy ?? 0, combo: this.combo });
    if (e.def.ai === 'ground' || e.def.humanoid) this.ragdolls.push(new Ragdoll(e, (h.vx ?? 0) * 0.9, (h.vy ?? 0) * 0.9 - 90));
    if (!e.minion || Math.random() < 0.3) this.dropCinders(e.x, e.y, e.def.cinders * (1 + 0.18 * this.mission.act) * (1 + Math.min(this.combo, 10) * 0.05));
    if (!e.boss && Math.random() < (p.hp < p.stats.hp * 0.4 ? 0.2 : 0.07)) this.drops.push({ kind: 'health', small: true, x: e.x, y: e.y, vx: rand(-80, 80), vy: -260, t: 0 });
    if (e.def.boom) this.explode(e.x, e.y, 90, e.def.boom * e.dmgMul, 2, '#ffb84d');
    if (e.type === 'relay') this.explode(e.x, e.y, 120, 60, 2, '#ffd98a');
    if (e.boss) { this.hitstop = 0.5; this.shots = this.shots.filter(s => s.team === 0); this.lasers = []; for (const m of this.enemies) if (m.minion && !m.dead) this.kill(m, { vx: 0, vy: -200 }); this.clear(this.level.zones[e.zone]); this.emit('bossdown', e); this.finishGoal(`${e.def.name} is silent. Reach the flare.`); }
  }
  dropCinders(x, y, total) { const n = clamp(Math.round(total / 5), 1, 24); for (let i = 0; i < n; i++) this.drops.push({ kind: 'cinder', v: total / n, x, y, vx: rand(-190, 190), vy: rand(-360, -120), t: 0 }); }
  hurtProp(pr, dmg) {
    if (pr.dead) return; pr.hp -= dmg; pr.shake = 1; if (pr.hp > 0) return; pr.dead = true; this.props = this.props.filter(q => q !== pr); this.emit('break', pr);
    if (pr.kind === 'barrel') this.explode(pr.x, pr.y - 16, 135, 80, 2, '#ff9d5c');
    else { this.dropCinders(pr.x, pr.y - 16, 8 + 3 * this.mission.act); if (Math.random() < 0.14) this.drops.push({ kind: 'health', small: true, x: pr.x, y: pr.y - 16, vx: 0, vy: -240, t: 0 }); }
  }
  /** team 0 favours you, 1 favours them, 2 hurts everyone. */
  explode(x, y, r, dmg, team, color) {
    this.emit('explode', { x, y, r, color }); const p = this.player;
    if (team !== 1) for (const e of [...this.enemies]) { const dx = e.x - x, dy = e.y - y, d = Math.max(0, Math.hypot(dx, dy) - Math.max(e.hw, e.hh * 0.6)); if (d < r) { const k = 1 - 0.6 * d / r, l = Math.hypot(dx, dy) || 1; this.hurt(e, dmg * k, { x: e.x, y: e.y, vx: dx / l * 900 * k, vy: dy / l * 500 * k - 420 * k }); } }
    const dp = Math.hypot(p.x - x, p.y - y); if (dp < r && !p.dead) this.hurtPlayer(dmg * (team === 0 ? 0.18 : team === 2 ? 0.45 : 1) * (1 - 0.5 * dp / r), (p.x - x) * 3, 'blast');
    for (const pr of [...this.props]) if (Math.hypot(pr.x - x, pr.y - 16 - y) < r) this.hurtProp(pr, dmg);
    for (const g of this.ragdolls) g.push(x, y, r * 1.3, 11);
  }
  hurtPlayer(dmg, push = 0, by) {
    const p = this.player; if (p.dead || p.inv > 0 || this.state !== 'play') return;
    dmg *= p.stats.resist; p.hp -= dmg; p.hurtT = 0; p.flash = 1; p.inv = by === 'beam' || by === 'contact' ? 0.5 : 0.07; p.vx += push; this.emit('hurt', { dmg, by });
    if (p.hp <= 0) { p.hp = 0; p.dead = true; p.deadT = 2; this.deaths++; this.ragdolls.push(new Ragdoll(p, push * 1.2, -180)); this.emit('die', p); }
  }
  respawn() {
    const p = this.player; if (this.mission.endless) { this.win(); p.deadT = 1e9; return; }
    let z = this.level.zones[this.zone];
    for (const q of this.level.zones) if (q.locked) { this.unlock(q); z = q; }
    if (this.boss && !this.boss.dead) { const b = this.boss, n = b.def.phases.length; b.hp = Math.min(b.max, b.max * (n - b.stage) / n); b.asleep = true; b.cur = null; for (const m of this.enemies) if (m.minion) m.dead = true; }
    // Hold missions restart their clock, so clear the leftovers of the last attempt.
    if (z.hold && !z.cleared) for (const e of this.enemies) if (e.zone === z.i) e.dead = true;
    this.shots = []; this.lasers = [];
    Object.assign(p, { dead: false, hp: p.stats.hp, gale: p.stats.gale, x: z.x0 + 26, y: z.spawnY - p.hh - 1, vx: 0, vy: 0, inv: 1.6, dashT: 0, hurtT: 99, dropT: 0 }); p.safe = { x: p.x, y: p.y };
    for (const g of p.weapons) { g.ammo = g.w.mag; g.reloadT = 0; }
    for (const e of this.enemies) if (!e.boss && e.zone !== z.i) e.alert = false;
    this.emit('respawn', p);
  }
  updateDrops(dt) {
    const p = this.player;
    for (const d of this.drops) {
      d.t += dt; const dx = p.x - d.x, dy = p.y - d.y, l = Math.hypot(dx, dy) || 1, full = d.kind === 'health' && p.hp >= p.stats.hp;
      if (!p.dead && l < (d.fixed ? 34 : 26)) { if (!full) this.collect(d); continue; }
      if (d.fixed) continue;
      if (!p.dead && !full && d.t > 0.45 && l < (this.done ? 900 : 230)) { const v = 620; d.vx += (dx / l * v - d.vx) * 9 * dt; d.vy += (dy / l * v - d.vy) * 9 * dt; d.x += d.vx * dt; d.y += d.vy * dt; continue; }
      d.vy += 1100 * dt; const nx = d.x + d.vx * dt, ny = d.y + d.vy * dt;
      if (this.level.solidPx(nx, d.y)) d.vx *= -0.4; else d.x = nx;
      const ty = Math.floor((ny + 6) / TILE), t = this.level.get(Math.floor(d.x / TILE), ty);
      if (d.vy > 0 && (this.level.solidPx(d.x, ny + 6) || (t === T.ONEWAY && d.y + 6 <= ty * TILE + 2))) { d.vy *= -0.35; d.vx *= 0.7; } else d.y = ny;
      if (d.t > 25 || (t === T.LIQUID && d.t > 1.5)) d.gone = true;
    }
    this.drops = this.drops.filter(d => !d.gone);
  }
  collect(d) {
    d.gone = true; const p = this.player;
    if (d.kind === 'health') p.hp = Math.min(p.stats.hp, p.hp + (d.small ? 15 : 45));
    else { if (d.kind === 'cache') this.caches++; this.earned += (d.kind === 'cache' ? 45 + 18 * this.mission.act : d.v) * p.stats.scav * this.diff.pay; }
    this.emit('pickup', d);
  }
  result() {
    const m = this.mission, stars = [true, this.clock <= m.par, this.caches >= this.cachesTotal];
    return { stars, time: this.clock, par: m.par, kills: this.kills, deaths: this.deaths, caches: this.caches, cachesTotal: this.cachesTotal, earned: Math.round(this.earned), holdT: this.holdT ?? 0 };
  }
}
export { BOSSES };
