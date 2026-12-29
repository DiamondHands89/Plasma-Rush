import { TAU, rand } from '../sim/math.js';
import { audio } from './audio.js';
import { bell, dot, shade } from './art.js';

/** Turns simulation events into particles, shake and sound. The simulation never waits on any of this. */
export class Fx {
  constructor(opts) { this.o = opts; this.p = []; this.shake = 0; this.kick = { x: 0, y: 0 }; this.numbers = []; this.banner = null; this.cloak = null; this.air = []; this.hurt = 0; this.white = 0; }
  add(o) { if (this.p.length > 700) this.p.shift(); this.p.push({ vx: 0, vy: 0, t: 0, life: 0.5, size: 3, grav: 0, drag: 0, rot: 0, vr: 0, ...o }); }
  burst(n, x, y, f) { if (this.o.reduced) n = Math.ceil(n / 2); for (let i = 0; i < n; i++) this.add({ x, y, ...f(i) }); }
  sparks(x, y, col, n = 6, v = 260, dir = null, arc = TAU) { this.burst(n, x, y, () => { const a = dir === null ? rand(TAU) : dir + rand(-arc / 2, arc / 2), s = rand(0.3, 1) * v; return { k: 'spark', vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.12, 0.35), color: col, size: rand(1.5, 3), drag: 3 }; }); }
  shards(x, y, body, trim, n, vx, vy) { this.burst(n, x, y, () => ({ k: 'shard', x: x + rand(-10, 10), y: y + rand(-16, 16), vx: vx * 0.4 + rand(-210, 210), vy: vy * 0.4 + rand(-330, 30), grav: 1100, life: rand(0.7, 1.7), color: Math.random() < 0.7 ? body : trim, size: rand(3, 8), rot: rand(TAU), vr: rand(-12, 12), solid: true })); }
  shakeBy(n) { this.shake = Math.min(18, Math.max(this.shake, n * (this.o.shake ?? 1))); }
  say(text, sub) { this.banner = { text, sub, t: 0 }; }
  on(ev, d) {
    const A = audio, W = this.world;
    switch (ev) {
      case 'fire': { A.play(d.w.snd); this.shakeBy(d.w.shake); this.kick.x -= Math.cos(d.ang) * d.w.recoil * 0.5; this.kick.y -= Math.sin(d.ang) * d.w.recoil * 0.5; if (['melee', 'arc', 'beam', 'harp', 'flame'].includes(d.w.kind)) break;
        this.add({ k: 'flash', x: d.x, y: d.y, life: 0.055, size: 13 + d.w.recoil * 1.4, color: d.w.color, rot: d.ang }); this.sparks(d.x, d.y, d.w.color, 3, 330, d.ang, 0.7);
        if (d.w.kind === 'shot') this.add({ k: 'shell', x: d.x - Math.cos(d.ang) * 26, y: d.y - Math.sin(d.ang) * 26, vx: -Math.cos(d.ang) * 80 + rand(-30, 30), vy: rand(-240, -160), grav: 1100, life: 0.9, size: 2.4, color: '#d9a441', vr: rand(-20, 20), solid: true }); break; }
      case 'efire': A.play('eshot'); this.add({ k: 'flash', x: d.x, y: d.y, life: 0.06, size: 14, color: '#ff8a6a', rot: d.ang }); break;
      case 'windup': if (d.boss) A.play('charge', 0.7); break;
      case 'slash': this.add({ k: 'slash', x: d.x, y: d.y, life: 0.17, size: d.reach, color: d.color, rot: d.ang, vr: 0 }); break;
      case 'bolt': { const pts = [], n = 7; for (let i = 0; i <= n; i++) { const f = i / n, j = i && i < n ? rand(-13, 13) : 0; pts.push([d.x0 + (d.x1 - d.x0) * f + j, d.y0 + (d.y1 - d.y0) * f + j]); } this.add({ k: 'bolt', x: d.x0, y: d.y0, pts, life: 0.1, size: d.big ? 5 : 2.6, color: d.color }); this.sparks(d.x1, d.y1, d.color, 2, 200); if (d.big) A.play('arc'); break; }
      case 'beam': this.add({ k: 'beam', ...d, x: d.x0, y: d.y0, life: 0.075, size: d.width, color: d.color }); if (Math.random() < 0.6) this.sparks(d.x1, d.y1, d.color, 1, 170); break;
      case 'lance': this.add({ k: 'beam', ...d, x: d.x0, y: d.y0, life: 0.28, size: 13, color: d.color, big: true }); this.sparks(d.x1, d.y1, d.color, 14, 420); break;
      case 'impact': this.sparks(d.x, d.y, d.color, d.wall ? 4 : 3, 210, d.ang + Math.PI, 1.8); break;
      case 'bounce': this.sparks(d.x, d.y, d.color, 4, 200); A.play('disc', 0.35); break;
      case 'hit': if (d.quiet) { if (Math.random() < 0.3) this.sparks(d.x, d.y, d.fire ? '#ff9a4a' : '#fff', 1, 120); this.number(d); break; }
        this.sparks(d.x, d.y, d.head ? '#fff6c9' : '#ffd9a0', d.head ? 7 : 3, d.head ? 360 : 230); A.bell((d.e.def.note ?? 0) + (d.head ? 12 : 0), d.head ? 0.15 : 0.055, d.head ? 0.7 : 0.25); this.number(d); break;
      case 'shield': A.play('shield'); this.sparks(d.x, d.y, '#cfeee2', 4, 230); if (d.broke) { A.play('break'); this.shards(d.x, d.y, '#cfeee2', '#3f5b58', 12, 0, -80); } break;
      case 'parry': A.play('parry'); this.sparks(d.x, d.y, '#9ff0e6', 8, 380); break;
      case 'kill': { const e = d.e, def = e.def; A.bell((def.note ?? 0) + Math.min(d.combo, 12), 0.24, 1.3); this.shards(e.x, e.y, def.body ?? '#d9a441', def.trim ?? '#5b2e2a', e.boss ? 40 : 7, d.vx, d.vy); this.add({ k: 'ring', x: e.x, y: e.y, life: 0.45, size: 60, color: '#ffe6b8' });
        if (def.ai === 'ground') this.add({ k: 'bell', x: e.x, y: e.y - e.hh * 0.8, vx: d.vx * 0.5 + rand(-140, 140), vy: d.vy * 0.4 - rand(200, 380), grav: 1100, life: 5, size: 10 * e.scale, vr: rand(-9, 9), color: def.body, trim: def.trim, solid: true, note: def.note }); this.shakeBy(e.type === 'bourdon' ? 7 : 2.5); break; }
      case 'explode': A.play('explode', Math.min(1.2, d.r / 110)); this.shakeBy(d.r / 13); this.add({ k: 'ring', x: d.x, y: d.y, life: 0.35, size: d.r * 1.2, color: d.color }); this.add({ k: 'ball', x: d.x, y: d.y, life: 0.2, size: d.r * 0.8, color: '#fff3d0' });
        this.burst(12, d.x, d.y, () => { const a = rand(TAU), s = rand(40, 200); return { k: 'smoke', vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: rand(0.4, 1), size: rand(0.16, 0.34) * d.r, color: Math.random() < 0.5 ? d.color : '#5a4650', drag: 3 }; }); this.sparks(d.x, d.y, '#ffe0a0', 14, 560); break;
      case 'break': A.play('break'); this.shards(d.x, d.y - 16, d.kind === 'crate' ? '#b87a4a' : '#c8433a', '#5b3a2a', 9, 0, -100); break;
      case 'jump': case 'jump2': A.play('jump'); this.puff(d, ev === 'jump2' ? 7 : 4); break;
      case 'land': A.play('land'); this.puff(d, 5); break;
      case 'dash': A.play('dash'); this.burst(9, d.x, d.y, () => ({ k: 'streak', y: d.y + rand(-24, 24), vx: -d.dashDir * rand(60, 200), life: rand(0.15, 0.32), size: rand(20, 56), color: '#fff3df' })); break;
      case 'pickup': if (d.kind === 'cinder') { A.play('coin'); break; } A.play(d.kind); this.sparks(d.x, d.y, d.kind === 'cache' ? '#ffd98a' : '#ff9a8a', 12, 240); break;
      case 'hurt': this.hurt = 1; this.shakeBy(3 + d.dmg * 0.14); A.play('hurt'); break;
      case 'die': A.play('die'); this.shakeBy(10); break; case 'respawn': case 'blink': this.add({ k: 'ring', x: d.x, y: d.y, life: 0.4, size: 70, color: '#d6fbff' }); this.sparks(d.x, d.y, '#d6fbff', 12, 280); break;
      case 'lull': A.play(d ? 'lull' : 'unlull'); break;
      case 'heal': this.add({ k: 'beam', x: d.a.x, y: d.a.y, x0: d.a.x, y0: d.a.y, x1: d.b.x, y1: d.b.y, life: 0.3, size: 3, color: '#a8f0b4' }); break;
      case 'gate': A.play('gate'); this.say(W.boss && !W.boss.dead && W.boss.zone === d.i ? W.boss.def.name : d.hold ? 'Hold your ground' : 'Locked in', W.boss ? '' : d.hold ? 'Keep fighting until the timer runs out' : 'Clear the room'); break;
      case 'gateOpen': A.play('gate', 0.5); break; case 'wave': A.bell(-7, 0.3, 1.4); break;
      case 'goal': A.play('goal'); this.say(d); break;
      case 'toll': A.bell(-12, 0.3, 1.6); this.add({ k: 'ring', x: d.x, y: d.y, life: 0.6, size: 200, color: '#ffd9a0' }); break;
      case 'stage': A.bell(-19, 0.5, 2.4); this.shakeBy(12); this.add({ k: 'ring', x: d.x, y: d.y, life: 0.8, size: 380, color: '#ff8a6a' }); break;
      case 'slam': A.play('explode', 0.7); this.shakeBy(10); this.puff({ x: d.x, y: d.y - 20, hh: 20 }, 16); break;
      case 'bossdown': A.bell(-19, 0.6, 4); A.bell(-12, 0.4, 3.5); this.white = 1; this.shakeBy(18); for (let i = 0; i < 6; i++) this.add({ k: 'ring', x: d.x + rand(-60, 60), y: d.y + rand(-60, 60), life: 0.5 + i * 0.15, size: 200 + i * 60, color: '#ffe6b8' }); this.add({ k: 'bell', x: d.x, y: d.y, vx: rand(-90, 90), vy: -460, grav: 900, life: 8, size: 30, vr: 5, color: '#d9a441', trim: '#5b2e2a', solid: true, note: -12 }); break;
      case 'spawn': this.add({ k: 'ring', x: d.x, y: d.y, life: 0.35, size: 46, color: '#ff9a7a' }); break;
      case 'splash': this.burst(12, d.x, d.y, () => ({ k: 'spark', vx: rand(-160, 160), vy: rand(-420, -140), grav: 1000, life: rand(0.3, 0.7), size: 3, color: '#fff' })); A.play('land'); break;
      case 'reload': case 'reloaded': case 'swap': case 'charge': A.play(ev); break;
    }
  }
  puff(d, n) { this.burst(n, d.x, d.y + d.hh, () => ({ k: 'smoke', vx: rand(-110, 110), vy: rand(-40, 0), life: rand(0.2, 0.45), size: rand(4, 9), color: '#f1dfc8', drag: 4 })); }
  number(d) { if (this.o.numbers === false) return; const l = this.numbers.find(n => n.e === d.e && n.t < 0.25 && n.head === d.head); if (l) { l.v += d.dmg; l.t = Math.min(l.t, 0.08); return; } this.numbers.push({ e: d.e, x: d.x + rand(-8, 8), y: d.y - 14, v: d.dmg, head: d.head, t: 0 }); }
  update(dt, W) {
    this.shake *= Math.exp(-9 * dt); this.kick.x *= Math.exp(-14 * dt); this.kick.y *= Math.exp(-14 * dt); this.hurt = Math.max(0, this.hurt - dt * 2.4); this.white = Math.max(0, this.white - dt * 1.3); if (this.banner && (this.banner.t += dt) > 3) this.banner = null;
    for (const q of this.p) {
      q.t += dt; q.vy += q.grav * dt; if (q.drag) { const k = Math.exp(-q.drag * dt); q.vx *= k; q.vy *= k; } q.rot += q.vr * dt; const nx = q.x + q.vx * dt, ny = q.y + q.vy * dt;
      if (q.solid && W?.level.solidPx(nx, ny + (q.k === 'bell' ? q.size * 0.8 : 0))) { if (q.k === 'bell' && Math.abs(q.vy) > 120) audio.bell((q.note ?? 0) + 5, 0.05, 0.4); if (W.level.solidPx(nx, q.y)) q.vx *= -0.4; else { q.vy *= -0.38; q.vx *= 0.7; q.vr *= 0.6; if (Math.abs(q.vy) < 40) { q.vy = 0; q.grav = 0; q.vx = 0; q.vr = 0; } } } else { q.x = nx; q.y = ny; }
    }
    this.p = this.p.filter(q => q.t < q.life); for (const n of this.numbers) { n.t += dt; n.y -= 46 * dt * (1 - n.t); } this.numbers = this.numbers.filter(n => n.t < 0.8);
  }
  /** Cloak physics: five points trailing from the shoulders. */
  updateCloak(p, dt) {
    const ax = p.x - p.face * 5, ay = p.y - 13; if (!this.cloak || Math.hypot(this.cloak[0].x - ax, this.cloak[0].y - ay) > 120) this.cloak = Array.from({ length: 6 }, (_, i) => ({ x: ax - p.face * i * 6, y: ay + i * 5, ox: ax - p.face * i * 6, oy: ay + i * 5 }));
    const C = this.cloak, wind = Math.sin(performance.now() / 420) * 0.1 - 0.12; C[0].x = ax; C[0].y = ay;
    for (let i = 1; i < 6; i++) { const q = C[i], vx = (q.x - q.ox) * 0.9, vy = (q.y - q.oy) * 0.9; q.ox = q.x; q.oy = q.y; q.x += vx + wind; q.y += vy + 0.32; }
    for (let k = 0; k < 4; k++) for (let i = 1; i < 6; i++) { const a = C[i - 1], b = C[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = (d - 7) / d; if (i === 1) { b.x -= dx * m; b.y -= dy * m; } else { a.x += dx * m * 0.5; a.y += dy * m * 0.5; b.x -= dx * m * 0.5; b.y -= dy * m * 0.5; } }
    this.glide = (this.glide ?? 0) + ((p.glide || p.draft && !p.ground ? 1 : 0) - (this.glide ?? 0)) * Math.min(1, dt * 14);
  }
  draw(c) {
    c.lineCap = 'round';
    for (const q of this.p) {
      const f = q.t / q.life, a = 1 - f; c.globalAlpha = a; c.fillStyle = c.strokeStyle = q.color;
      switch (q.k) {
        case 'spark': c.lineWidth = q.size * a + 0.5; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * 0.028, q.y - q.vy * 0.028); c.stroke(); break;
        case 'streak': c.lineWidth = 3; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x + Math.sign(q.vx) * q.size, q.y); c.stroke(); break;
        case 'smoke': c.globalAlpha = a * 0.75; c.beginPath(); c.arc(q.x, q.y, q.size * (0.6 + f * 0.8), 0, TAU); c.fill(); break;
        case 'ring': c.lineWidth = 7 * a + 0.5; c.beginPath(); c.arc(q.x, q.y, q.size * (1 - a * a), 0, TAU); c.stroke(); break;
        case 'ball': c.beginPath(); c.arc(q.x, q.y, q.size * (0.7 + f * 0.3), 0, TAU); c.fill(); break;
        case 'flash': c.save(); c.translate(q.x, q.y); c.rotate(q.rot); c.globalAlpha = 1; c.beginPath(); for (let i = 0; i < 10; i++) { const r = q.size * (i % 2 ? 0.35 : i ? 0.8 : 1.7), an = i / 10 * TAU; c.lineTo(Math.cos(an) * r, Math.sin(an) * r); } c.fill(); dot(c, 0, 0, q.size * 0.4, '#fff'); c.restore(); break;
        case 'shard': case 'shell': c.globalAlpha = Math.min(1, a * 3); c.save(); c.translate(q.x, q.y); c.rotate(q.rot); c.beginPath(); c.moveTo(-q.size, -q.size * 0.5); c.lineTo(q.size, -q.size * 0.3); c.lineTo(q.size * 0.4, q.size * 0.7); c.fill(); c.restore(); break;
        case 'bell': c.globalAlpha = Math.min(1, a * 4); bell(c, q.x, q.y, q.size, q.rot, q.color, q.trim, null); break;
        case 'slash': c.save(); c.translate(q.x, q.y); c.rotate(q.rot); c.beginPath(); c.arc(0, 0, q.size, -1.15, -1.15 + 2.3 * Math.min(1, f * 2.2)); c.arc(q.size * -0.25, 0, q.size * 0.92, -1.15 + 2.3 * Math.min(1, f * 2.2), -1.15, true); c.fill(); c.restore(); break;
        case 'bolt': for (const [w, col] of [[q.size * 3, q.color], [q.size, '#fff']]) { c.globalAlpha = w > q.size ? a * 0.4 : a; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (const p of q.pts) c.lineTo(...p); c.stroke(); } break;
        case 'beam': for (const [w, col, al] of [[q.size * 2.6, q.color, 0.35], [q.size, q.color, 0.9], [q.size * 0.4, '#fff', 1]]) { c.globalAlpha = al * a; c.strokeStyle = col; c.lineWidth = w * (q.big ? a : 1); c.beginPath(); c.moveTo(q.x0, q.y0); c.lineTo(q.x1, q.y1); c.stroke(); } break;
      }
    }
    c.globalAlpha = 1;
  }
  drawNumbers(c) { c.textAlign = 'center'; for (const n of this.numbers) { const k = n.t < 0.1 ? 0.6 + n.t * 6 : 1; c.globalAlpha = Math.min(1, (0.8 - n.t) * 4); c.font = `800 ${Math.round((n.head ? 21 : 15) * k)}px "Alegreya Sans", sans-serif`; c.lineWidth = 4; c.strokeStyle = 'rgba(28,20,34,.75)'; c.fillStyle = n.head ? '#ffd25e' : '#fff6e6'; const s = String(Math.max(1, Math.round(n.v))); c.strokeText(s, n.x, n.y); c.fillText(s, n.x, n.y); } c.globalAlpha = 1; }
  weather(c, kind, vw, vh, cam, dt, k = 1) {
    const N = this.o.reduced ? 14 : { pollen: 26, spores: 34, embers: 40, snow: 90, rain: 110 }[kind];
    while (this.air.length < N) this.air.push({ x: rand(vw), y: rand(vh), z: rand(0.4, 1), s: rand(TAU) }); this.air.length = Math.min(this.air.length, N);
    const dx = cam.x - (this.lcx ?? cam.x), dy = cam.y - (this.lcy ?? cam.y); this.lcx = cam.x; this.lcy = cam.y;
    for (const q of this.air) {
      q.s += dt; const v = { pollen: [-14, 4], spores: [6, -12], embers: [18, -58], snow: [-46, 74], rain: [-170, 900] }[kind]; q.x += (v[0] + Math.sin(q.s) * 12) * q.z * dt - dx * q.z; q.y += v[1] * q.z * dt - dy * q.z; q.x = (q.x % vw + vw) % vw; q.y = (q.y % vh + vh) % vh;
      if (kind === 'rain') { c.globalAlpha = 0.25 * q.z * k; c.strokeStyle = '#dcd2ff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x + 5, q.y - 26 * q.z); c.stroke(); }
      else { c.globalAlpha = { pollen: 0.6, spores: 0.6, embers: 0.8, snow: 0.85 }[kind] * (0.5 + 0.5 * Math.sin(q.s * 2 + q.z * 9) ** 2) * k; dot(c, q.x, q.y, { pollen: 2, spores: 2.4, embers: 2, snow: 3 }[kind] * q.z, { pollen: '#fff0c4', spores: '#f3f7b0', embers: '#ffb347', snow: '#fff' }[kind]); }
    }
    c.globalAlpha = 1;
  }
}
export { shade };
