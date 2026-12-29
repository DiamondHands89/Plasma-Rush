import { TILE } from '../config.js';
import { TAU, clamp, lerp } from '../sim/math.js';
import { muzzle } from '../sim/ai.js';
import { pose } from '../sim/pose.js';
import { automaton, bell, cloak, dot, gun, gunIcon, hero, limb, shade } from './art.js';
import { THEMES, TileLayer, drawLive, drawSky } from './scenery.js';
import { WEAPON } from '../data/weapons.js';
import { GOAL_TEXT, SPEAKER } from '../data/campaign.js';

const F = (s, w = 700) => `${w} ${s}px "Alegreya Sans", sans-serif`;
const ragPose = r => { const q = r.p; return { s: r.s, head: q[0], neck: q[1], hip: q[2], sh: q[1], elbows: [q[3], q[5]], grip: q[4], fore: q[6], knees: [q[7], q[9]], feet: [q[8], q[10]] }; };

export class Renderer {
  constructor(canvas) { this.cv = canvas; this.c = canvas.getContext('2d'); this.cam = { x: 0, y: 0 }; this.resize(); }
  resize() {
    const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Portrait phones get the picture on top and room for thumbs underneath.
    this.portrait = h > w * 1.1; const ch = this.portrait ? Math.round(Math.min(h * 0.62, w * 1.15)) : h; this.cv.style.height = ch + 'px'; this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(ch * dpr);
    this.scale = Math.max(this.cv.height / 720, this.cv.width / 1600); if (this.portrait) this.scale = this.cv.width / 760;
    this.vw = this.cv.width / this.scale; this.vh = this.cv.height / this.scale; this.px = this.scale / dpr;
  }
  toWorld(sx, sy) { return { x: sx / this.px + this.cam.x, y: sy / this.px + this.cam.y }; }
  begin(world) { this.W = world; this.tiles = new TileLayer(world.level, world.mission.act); this.cam.x = clamp(world.player.x - this.vw / 2, 0, Math.max(0, world.level.pw - this.vw)); this.cam.y = world.player.y - this.vh * 0.6; if (world.mission.id === 'bg') this.cam.x = Math.max(0, world.player.x - this.vw * (this.portrait ? 0.5 : 0.7)); }
  camera(W, dt) {
    const p = W.player, look = this.portrait ? 0.12 : 0.2, ax = clamp(W.aim.x - p.x, -500, 500), ay = clamp(W.aim.y - p.y, -330, 330);
    let tx = p.x + ax * look + p.vx * 0.12 - this.vw / 2, ty = p.y + ay * look - this.vh * (this.touch && !this.portrait ? 0.5 : 0.62) + clamp(p.vy, -200, 700) * 0.08;
    const z = W.level.zones.find(q => q.locked); if (z) { const w = z.lockX1 - z.lockX0 + 120; tx = w <= this.vw ? (z.lockX0 + z.lockX1) / 2 - this.vw / 2 : clamp(tx, z.lockX0 - 60, z.lockX1 + 60 - this.vw); if (W.boss && !W.boss.dead && !this.portrait) ty = Math.min(ty, z.spawnY - this.vh * 0.86); }
    if (this.menu) { tx = p.x - this.vw * (this.portrait ? 0.5 : 0.7); ty = p.y - this.vh * 0.6; }
    tx = clamp(tx, 0, Math.max(0, W.level.pw - this.vw)); ty = clamp(ty, 0, Math.max(0, W.level.ph - this.vh));
    const k = 1 - Math.exp(-7 * dt); this.cam.x = lerp(this.cam.x, tx, k); this.cam.y = lerp(this.cam.y, ty, k);
  }
  draw(W, fx, dt, o = {}) {
    const c = this.c, act = W.mission.act, t = THEMES[act], { vw, vh } = this; this.menu = W.mission.id === 'bg'; this.touch = !!o.touch; this.time = (this.time ?? 0) + dt;
    this.camera(W, dt); const sh = fx.shake, cam = { x: this.cam.x + (Math.random() - 0.5) * sh + fx.kick.x, y: this.cam.y + (Math.random() - 0.5) * sh + fx.kick.y };
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0); drawSky(c, act, cam, vw, vh, this.time, W.level.ph);
    c.save(); c.translate(-cam.x, -cam.y);
    this.tiles.draw(c, cam, vw, vh); drawLive(c, W, cam, vw, vh, this.time);
    const seen = (e, m = 120) => e.x > cam.x - m && e.x < cam.x + vw + m && e.y > cam.y - m && e.y < cam.y + vh + m;
    if (W.exit) this.flare(c, W);
    for (const s of W.signs) if (seen(s, 300)) this.sign(c, s, W.player);
    for (const p of W.props) if (seen(p)) this.prop(c, p);
    for (const r of W.ragdolls) if (seen(r)) { c.globalAlpha = clamp((9 - r.t) / 1.5, 0, 1); const q = ragPose(r), tilt = Math.atan2(q.head.y - q.neck.y, q.head.x - q.neck.x) + Math.PI / 2; if (r.isPlayer) hero(c, q, { face: r.face, tilt }); else automaton(c, q, { body: r.def.body, trim: r.def.trim, face: r.face, headless: true }); c.globalAlpha = 1; }
    for (const d of W.drops) if (seen(d)) this.drop(c, d);
    for (const s of W.shots) if (s.kind === 'cloud' || s.kind === 'well') this.shot(c, s);
    for (const e of W.enemies) if (seen(e, 260)) this.enemy(c, e, W);
    const p = W.player; if (!p.dead) this.player(c, p, W, fx, dt);
    for (const s of W.shots) if (s.kind !== 'cloud' && s.kind !== 'well' && seen(s)) this.shot(c, s);
    for (const l of W.lasers) this.laser(c, l);
    fx.draw(c); fx.drawNumbers(c); c.restore();
    const px = Math.floor(W.player.x / TILE), py = Math.floor(W.player.y / TILE), roofed = W.level.indoor[py * W.level.w + px]; this.open = lerp(this.open ?? 1, roofed && act > 2 ? 0 : 1, 0.05); // no rain or snow under a roof
    if (this.open > 0.03) fx.weather(c, t.air, vw, vh, cam, dt * (W.lull ? 0.35 : 1), this.open); this.grade(c, W, fx, t);
    if (!o.noHud) this.hud(c, W, fx, cam, o);
  }
  grade(c, W, fx, t) {
    const { vw, vh } = this, v = c.createRadialGradient(vw / 2, vh * 0.48, vh * 0.45, vw / 2, vh * 0.5, vw * 0.72); v.addColorStop(0, 'rgba(20,8,24,0)'); v.addColorStop(1, 'rgba(20,8,24,.42)'); c.fillStyle = v; c.fillRect(0, 0, vw, vh);
    this.lull = (this.lull ?? 0) + ((W.lull ? 1 : 0) - (this.lull ?? 0)) * 0.15; if (this.lull > 0.02) { c.globalCompositeOperation = 'color'; c.fillStyle = `rgba(110,190,205,${this.lull * 0.55})`; c.fillRect(0, 0, vw, vh); c.globalCompositeOperation = 'source-over'; }
    const low = W.player.hp / W.player.stats.hp < 0.3 && !W.player.dead ? 0.22 + 0.1 * Math.sin(this.time * 6) : 0, h = Math.max(fx.hurt * 0.45, low); if (h > 0) { const g = c.createRadialGradient(vw / 2, vh / 2, vh * 0.35, vw / 2, vh / 2, vw * 0.65); g.addColorStop(0, 'rgba(230,60,50,0)'); g.addColorStop(1, `rgba(230,60,50,${h})`); c.fillStyle = g; c.fillRect(0, 0, vw, vh); }
    if (fx.white > 0) { c.fillStyle = `rgba(255,246,226,${fx.white * 0.9})`; c.fillRect(0, 0, vw, vh); }
  }
  player(c, p, W, fx, dt) {
    fx.updateCloak(p, dt); if (p.inv > 0.1 && p.dashT <= 0 && Math.floor(this.time * 18) % 2) c.globalAlpha = 0.45;
    const q = pose(p); cloak(c, fx.cloak, fx.glide, p.face); if (p.dashT > 0) { c.globalAlpha = 0.25; c.save(); c.translate(-p.dashDir * 36, 0); hero(c, q, { face: p.face, aim: p.aim }); c.restore(); c.globalAlpha = 1; }
    const g = p.weapons[p.slot]; hero(c, q, { face: p.face, aim: p.aim, gun: g.id, lull: W.lull, tilt: clamp(Math.sin(p.aim) * 0.35, -0.4, 0.4) * p.face });
    if (g.charge > 0) { const k = 1 - g.charge / g.w.charge; dot(c, q.fore.x + Math.cos(p.aim) * 30, q.fore.y + Math.sin(p.aim) * 30, 4 + k * 11, '#fff6c9'); } c.globalAlpha = 1;
  }
  enemy(c, e, W) {
    if (e.boss) return this.boss(c, e, W);
    const d = e.def, hot = e.wind > 0 || e.left > 0, eye = e.stun > 0.2 ? '#7d8a93' : hot ? '#ff4f3f' : e.alert ? '#ffb02e' : '#fff0c0', body = e.flash > 0.45 ? '#ffffff' : e.chillT > 0 ? '#bfe9fa' : d.body;
    if (d.ai === 'ground') {
      const q = pose(e); automaton(c, q, { ...d, type: e.type, body, eye, face: e.face, aim: e.aim, tilt: Math.sin(e.t * 3) * 0.05 + e.vx * 0.0006, gun: d.gun });
      if (e.shield > 0) { c.save(); c.translate(e.x, e.y - 4); c.rotate(e.aim); c.lineCap = 'round'; c.strokeStyle = e.shieldHit > 0 ? '#ffffff' : '#cfeee2'; e.shieldHit = Math.max(0, (e.shieldHit ?? 0) - 0.016); c.lineWidth = 7; c.beginPath(); c.arc(-14, 0, 46, -0.72, 0.72); c.stroke(); c.strokeStyle = '#3f5b58'; c.lineWidth = 2.5; c.beginPath(); c.arc(-14, 0, 41, -0.66, 0.66); c.stroke(); c.restore(); }
      if (d.fire?.laser && e.wind > 0) { const m = muzzle(e), l = W.level.ray(m.x, m.y, e.aim, 1400), k = 1 - e.wind / d.fire.wind; c.globalAlpha = 0.25 + k * 0.65; c.strokeStyle = '#ff5a48'; c.lineWidth = 1 + k * 2.5; c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(m.x + Math.cos(e.aim) * l, m.y + Math.sin(e.aim) * l); c.stroke(); c.globalAlpha = 1; }
      else if (e.wind > 0) { const m = muzzle(e); c.globalAlpha = 0.8; dot(c, m.x, m.y, 3 + (1 - e.wind / d.fire.wind) * 7, '#ff7a5a'); c.globalAlpha = 1; }
    } else if (d.ai === 'fly') {
      const flap = Math.sin(e.t * 34) * 0.6; c.save(); c.translate(e.x, e.y + Math.sin(e.t * 4) * 3); c.rotate(clamp(e.vx * 0.0016, -0.4, 0.4)); const r = e.hw * 0.95;
      c.fillStyle = 'rgba(255,250,235,.7)'; for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.rotate(-0.5 + flap * 0.5); c.beginPath(); c.ellipse(r * 1.15, -r * 0.5, r * 0.95, r * 0.34, 0, 0, TAU); c.fill(); c.restore(); }
      c.scale(e.face, 1); bell(c, 0, 0, r, 0, body, d.trim, eye); if (d.healer) { c.fillStyle = '#3f6f5a'; c.fillRect(-r * 0.75, -r * 0.62, 9, 3); c.fillRect(-r * 0.75 + 3, -r * 0.62 - 3, 3, 9); } c.restore();
      if (e.wind > 0) dot(c, e.x + Math.cos(e.aim) * 20, e.y + Math.sin(e.aim) * 20, 3 + (1 - e.wind / d.fire.wind) * 5, '#ff7a5a');
    } else if (d.ai === 'roller') { c.save(); c.translate(e.x, e.y); c.rotate(e.phase); dot(c, 0, 0, e.hw, body); c.strokeStyle = d.trim; c.lineWidth = 3; c.beginPath(); c.moveTo(-e.hw, 0); c.lineTo(e.hw, 0); c.stroke(); dot(c, 0, e.hw * 0.45, 3.4, d.trim); dot(c, -5, -5, 3, 'rgba(255,255,255,.6)'); c.restore(); if (e.alert && Math.floor(e.t * 10) % 2) dot(c, e.x, e.y, 4, '#ff4f3f'); }
    else if (d.ai === 'turret') { const up = e.ceiling ? 1 : -1; c.strokeStyle = d.trim; c.lineWidth = 9; c.beginPath(); c.moveTo(e.x, e.y - up * e.hh * 1.2); c.lineTo(e.x, e.y); c.stroke(); gun(c, 'rifle', e.x + Math.cos(e.aim) * (6 - e.recoil), e.y + Math.sin(e.aim) * (6 - e.recoil), e.aim, 1.25); c.save(); c.translate(e.x, e.y); if (up > 0) c.scale(1, 1); bell(c, 0, 0, e.hw * 0.9, up > 0 ? 0 : Math.PI, body, d.trim, null); c.restore(); dot(c, e.x + Math.cos(e.aim) * 6, e.y + Math.sin(e.aim) * 6, 4, eye); }
    else if (e.type === 'relay') { const b = Math.sin(this.time * 7); c.fillStyle = d.trim; c.fillRect(e.x - 26, e.y + e.hh - 10, 52, 10); c.fillRect(e.x - 24, e.y - e.hh, 7, e.hh * 2); c.fillRect(e.x + 17, e.y - e.hh, 7, e.hh * 2); c.fillRect(e.x - 28, e.y - e.hh - 6, 56, 9); bell(c, e.x, e.y - 2, 19, b * 0.22, body, d.trim, '#ff6a4a'); for (let i = 0; i < 3; i++) { const f = (this.time * 0.7 + i / 3) % 1; c.globalAlpha = (1 - f) * 0.5; c.strokeStyle = '#ffd98a'; c.lineWidth = 3; c.beginPath(); c.arc(e.x, e.y, 24 + f * 74, 0, TAU); c.stroke(); } c.globalAlpha = 1; }
    if (e.burnT > 0) for (let i = 0; i < 3; i++) dot(c, e.x + Math.sin(e.t * 13 + i * 2) * e.hw * 0.7, e.y + e.hh * 0.4 - ((e.t * 70 + i * 17) % (e.hh * 1.6)), 4 - i, i ? '#ff8a3d' : '#ffd27a');
    if (e.hp < e.max) { const w = Math.max(30, e.hw * 2.1), y = e.y - e.hh - (d.ai === 'ground' ? 14 : 12) * (e.scale > 1.2 ? 1.6 : 1); c.fillStyle = 'rgba(28,20,34,.6)'; c.fillRect(e.x - w / 2, y, w, 4); c.fillStyle = '#ff7455'; c.fillRect(e.x - w / 2, y, w * clamp(e.hp / e.max, 0, 1), 4); }
  }
  boss(c, b, W) {
    const w = b.flash > 0.6, eye = b.asleep ? '#7a6a5a' : b.cur ? '#ff4f3f' : '#ffb02e', B = (col) => (w ? shade(col, 0.55) : col), t = this.time, wob = Math.sin(t * 2.2) * 0.05 + b.vx * 0.0007;
    if (b.winding > 0) { c.globalAlpha = 0.5 * (1 - b.winding) + 0.2; c.strokeStyle = '#ff7a5a'; c.lineWidth = 5; c.beginPath(); c.arc(b.x, b.y, Math.max(b.hw, b.hh) * (1.9 - b.winding * 0.8), 0, TAU); c.stroke(); c.globalAlpha = 1; }
    if (b.type === 'stillwater') { const q = pose(b); if (Math.abs(b.vx) > 420) { c.globalAlpha = 0.25; c.save(); c.translate(-Math.sign(b.vx) * 50, 0); automaton(c, q, { ...b.def, type: 'knell', face: b.face, aim: b.aim }); c.restore(); c.globalAlpha = 1; } c.fillStyle = '#7f8fc4'; c.beginPath(); c.moveTo(q.neck.x, q.neck.y); c.quadraticCurveTo(q.neck.x - b.face * 50 - b.vx * 0.05, q.neck.y + 30, q.hip.x - b.face * 34 - b.vx * 0.08, q.hip.y + 42 + Math.sin(t * 3) * 5); c.lineTo(q.hip.x, q.hip.y); c.fill(); automaton(c, q, { ...b.def, type: 'knell', body: B(b.def.body), eye, face: b.face, aim: b.aim, gun: 'long' }); return; }
    if (b.type === 'harbormaster') {
      const foot = b.y + b.hh, ph = b.phase2 ?? 0; for (let i = 0; i < 4; i++) { const s = i < 2 ? -1 : 1, o = i % 2 ? 1 : 0.55, a = ph + i * Math.PI / 2, fx = b.x + s * (44 + o * 40) + Math.cos(a) * 16, fy = foot - Math.max(0, Math.sin(a)) * 18, k = { x: b.x + s * (56 + o * 26), y: b.y - 40 - o * 16 }; limb(c, { x: b.x + s * 24, y: b.y }, k, { x: fx, y: fy }, 13, i % 2 ? '#4b3a44' : '#35293a', 9); dot(c, k.x, k.y, 8, '#d9a441'); }
      c.fillStyle = B('#8a4f3a'); c.beginPath(); c.roundRect(b.x - 46, b.y - 22, 92, 42, 14); c.fill(); c.strokeStyle = '#d9a441'; c.lineWidth = 5; c.beginPath(); c.moveTo(b.x - 40, b.y); c.lineTo(b.x + 40, b.y); c.stroke();
      const jib = { x: b.x + b.face * 92, y: b.y - 96 }; c.strokeStyle = '#4b3a44'; c.lineWidth = 9; c.beginPath(); c.moveTo(b.x, b.y - 20); c.lineTo(jib.x, jib.y); c.stroke(); c.strokeStyle = '#cbb89a'; c.lineWidth = 2; c.beginPath(); c.moveTo(jib.x, jib.y); c.lineTo(jib.x + Math.sin(t * 2) * 8, jib.y + 46); c.stroke(); dot(c, jib.x + Math.sin(t * 2) * 8, jib.y + 50, 7, '#d9a441');
      c.save(); c.translate(b.x, b.y - 46); c.scale(b.face, 1); bell(c, 0, 0, 36, wob, B('#e0a94c'), '#5b2e2a', eye); c.restore(); return;
    }
    if (b.type === 'trellis') {
      const top = W.level.ray(b.x, b.y, -Math.PI / 2, 900); c.strokeStyle = '#3f6f5a'; c.lineWidth = 7; c.beginPath(); c.moveTo(b.x, b.y - top); c.quadraticCurveTo(b.x + Math.sin(t) * 26, b.y - top / 2, b.x, b.y - 30); c.stroke();
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 0.25, r = 62 + Math.sin(t * 2 + i) * 6, x = b.x + Math.cos(a) * r, y = b.y + Math.sin(a) * r * 0.8; c.strokeStyle = '#2f5a4c'; c.lineWidth = 5; c.beginPath(); c.moveTo(b.x, b.y); c.quadraticCurveTo(b.x + Math.cos(a + 0.6) * r * 0.7, b.y + Math.sin(a + 0.6) * r * 0.6, x, y); c.stroke(); c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = B(i % 2 ? '#ff8f7a' : '#ffc27a'); for (let k = 0; k < 5; k++) { c.rotate(TAU / 5); c.beginPath(); c.ellipse(9, 0, 8, 5, 0, 0, TAU); c.fill(); } dot(c, 0, 0, 5, '#fff3c4'); c.restore(); }
      bell(c, b.x, b.y, 44, wob * 1.6, B('#9cc7a1'), '#2f5a4c', null); dot(c, b.x + Math.cos(b.aim) * 12, b.y + Math.sin(b.aim) * 8, 9, eye); return;
    }
    if (b.type === 'crucible') {
      const up = W.level.ray(b.x, b.y - b.hh, -Math.PI / 2, 700); for (const s of [-1, 1]) { c.strokeStyle = '#6b4038'; c.lineWidth = 7; c.setLineDash([12, 6]); c.beginPath(); c.moveTo(b.x + s * 46, b.y - b.hh - up); c.lineTo(b.x + s * 52, b.y - 30); c.stroke(); c.setLineDash([]); } c.fillStyle = '#d9a441'; c.fillRect(b.x - 70, b.y - b.hh - up, 140, 10);
      c.save(); c.translate(b.x, b.y); c.rotate(wob); c.fillStyle = B('#5a3038'); c.beginPath(); c.moveTo(-66, -40); c.lineTo(66, -40); c.quadraticCurveTo(62, 54, 0, 56); c.quadraticCurveTo(-62, 54, -66, -40); c.fill(); c.fillStyle = '#ffab3d'; c.beginPath(); c.ellipse(0, -40, 60, 13, 0, 0, TAU); c.fill(); c.fillStyle = '#fff0b0'; c.beginPath(); c.ellipse(Math.sin(t * 2) * 10, -41, 36, 7, 0, 0, TAU); c.fill(); c.fillStyle = '#d9683b'; c.fillRect(-68, -48, 136, 9); for (const s of [-1, 1]) { c.fillStyle = eye; c.beginPath(); c.moveTo(s * 12, 4); c.lineTo(s * 38, -8); c.lineTo(s * 34, 12); c.fill(); } c.fillStyle = eye; for (let i = -2; i <= 2; i++) c.fillRect(i * 12 - 3, 26, 6, 12); c.restore(); return;
    }
    const top = W.level.ray(b.x, b.y - b.hh, -Math.PI / 2, 900); c.strokeStyle = '#a87a3a'; c.lineWidth = 11; c.beginPath(); c.moveTo(b.x, b.y - b.hh - top); c.lineTo(b.x, b.y - 90); c.stroke();
    for (let i = 0; i < 3; i++) { c.strokeStyle = i % 2 ? '#ffd98a' : '#c08bff'; c.globalAlpha = 0.65; c.lineWidth = 4; c.beginPath(); c.ellipse(b.x, b.y, 118 + i * 17, 34 + i * 7, t * (0.5 + i * 0.2) * (i % 2 ? 1 : -1), 0, TAU); c.stroke(); } c.globalAlpha = 1;
    bell(c, b.x, b.y, 88, wob * (b.cur ? 3 : 1.2), B(['#e2b355', '#d98f4a', '#c9604a'][b.stage]), '#4a2f55', null, Math.sin(t * 5) * 6); c.strokeStyle = 'rgba(74,47,85,.55)'; c.lineWidth = 3; for (const r of [0.05, 0.3]) { c.beginPath(); c.ellipse(b.x, b.y + 88 * r, 62 + r * 14, 9, 0, 0, Math.PI); c.stroke(); } dot(c, b.x + Math.cos(b.aim) * 16, b.y - 14 + Math.sin(b.aim) * 10, 15, '#2b1d38'); dot(c, b.x + Math.cos(b.aim) * 20, b.y - 14 + Math.sin(b.aim) * 13, 8, eye);
  }
  shot(c, s) {
    const a = Math.atan2(s.vy, s.vx); c.lineCap = 'round';
    if (s.team === 1) {
      if (s.kind === 'wave') { c.fillStyle = '#ff7a5a'; c.beginPath(); c.moveTo(s.x - 20, s.y + 16); c.quadraticCurveTo(s.x + Math.sign(s.vx) * 6, s.y - 40, s.x + Math.sign(s.vx) * 20, s.y + 16); c.fill(); c.fillStyle = '#ffe2c4'; c.beginPath(); c.moveTo(s.x - 9, s.y + 16); c.quadraticCurveTo(s.x + Math.sign(s.vx) * 5, s.y - 16, s.x + Math.sign(s.vx) * 10, s.y + 16); c.fill(); return; }
      if (s.kind === 'shell') { c.save(); c.translate(s.x, s.y); c.rotate(s.t * 8); bell(c, 0, 0, 9, 0, '#ff8b4a', '#5b2e2a', null); c.restore(); return; }
      c.strokeStyle = s.color; c.globalAlpha = 0.4; c.lineWidth = s.r * 1.5; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - Math.cos(a) * 20, s.y - Math.sin(a) * 20); c.stroke(); c.globalAlpha = 1; dot(c, s.x, s.y, s.r + 1.5, s.color); dot(c, s.x, s.y, s.r * 0.55, '#fff'); return; // coral ring, white core: always "dodge this"
    }
    switch (s.kind) {
      case 'flame': c.globalAlpha = clamp(s.life * 2.4, 0, 0.8); dot(c, s.x, s.y, s.r, s.life > 0.25 ? '#ffd27a' : '#ff7a3d'); c.globalAlpha = 1; break;
      case 'grenade': dot(c, s.x, s.y, 8, '#7f5a86'); dot(c, s.x, s.y, 4, Math.floor(s.t * 12) % 2 ? '#fff' : '#ff7455'); break;
      case 'rocket': c.save(); c.translate(s.x, s.y); c.rotate(a); c.globalAlpha = 0.6; dot(c, -14 - Math.random() * 5, 0, s.r * 1.1, '#ffd27a'); c.globalAlpha = 0.3; dot(c, -26, 0, s.r * 1.4, '#fff'); c.globalAlpha = 1; c.fillStyle = s.color; c.beginPath(); c.moveTo(-9, -s.r * 0.7); c.lineTo(6, -s.r * 0.7); c.lineTo(14, 0); c.lineTo(6, s.r * 0.7); c.lineTo(-9, s.r * 0.7); c.fill(); c.restore(); break;
      case 'disc': c.save(); c.translate(s.x, s.y); c.rotate(s.t * 30); c.fillStyle = s.color; c.beginPath(); for (let i = 0; i < 12; i++) { const r = i % 2 ? 8 : 13; c.lineTo(Math.cos(i / 12 * TAU) * r, Math.sin(i / 12 * TAU) * r); } c.fill(); dot(c, 0, 0, 3.5, '#1c3a36'); c.restore(); break;
      case 'crane': { const f = Math.sin(s.t * 16) * 7; c.save(); c.translate(s.x, s.y); c.rotate(a); if (Math.cos(a) < 0) c.scale(1, -1); c.fillStyle = '#fff6e6'; c.beginPath(); c.moveTo(14, -3); c.lineTo(0, 3); c.lineTo(-13, -2); c.lineTo(-2, -1); c.fill(); c.fillStyle = '#f1cdb0'; c.beginPath(); c.moveTo(4, 0); c.lineTo(-3, -10 - f); c.lineTo(-7, 1); c.fill(); dot(c, 13, -3, 1.6, '#c8433a'); c.restore(); break; }
      case 'comet': for (let i = 5; i >= 0; i--) { c.globalAlpha = 0.5 - i * 0.07; dot(c, s.x - Math.cos(a) * i * 13, s.y - Math.sin(a) * i * 13, s.r * (1 - i * 0.13), s.color); } c.globalAlpha = 1; dot(c, s.x, s.y, s.r * 0.7, '#fff'); break;
      case 'well': if (!s.open) { dot(c, s.x, s.y, 9, s.color); break; } for (let i = 0; i < 4; i++) { c.globalAlpha = 0.7 - i * 0.15; c.strokeStyle = s.color; c.lineWidth = 5; c.beginPath(); const o = -s.t * (5 - i) + i, r = 20 + i * s.blast * 0.24; c.arc(s.x, s.y, r, o, o + 3.6); c.stroke(); } c.globalAlpha = 1; dot(c, s.x, s.y, 15, '#1c1230'); break;
      case 'cloud': { const k = s.open ? 1 : 0.4; c.globalAlpha = Math.min(1, s.life * 2); for (const [x, y, r, col] of [[-26, 4, 18, '#7d87b5'], [24, 5, 17, '#7d87b5'], [-8, -7, 24, '#a9b3dc'], [14, -5, 20, '#c9d4ff'], [0, 8, 20, '#8d97c4']]) dot(c, s.x + x * k, s.y + y * k + Math.sin(s.t * 3) * 3, r * k, col); c.globalAlpha = 1; break; }
      default: { const l = Math.min(46, Math.hypot(s.vx, s.vy) * 0.022, Math.hypot(s.x - s.px, s.y - s.py) + 14); c.strokeStyle = s.color; c.globalAlpha = 0.55; c.lineWidth = s.r * 1.3; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - Math.cos(a) * l, s.y - Math.sin(a) * l); c.stroke(); c.globalAlpha = 1; c.strokeStyle = '#fff'; c.lineWidth = s.r * 0.65; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - Math.cos(a) * l * 0.5, s.y - Math.sin(a) * l * 0.5); c.stroke(); }
    }
  }
  laser(c, l) {
    const x1 = l.x + Math.cos(l.ang) * l.len, y1 = l.y + Math.sin(l.ang) * l.len; c.lineCap = 'butt';
    if (!l.on) { const k = l.t / l.tele; c.globalAlpha = 0.3 + 0.5 * k; c.strokeStyle = '#ff6a5c'; c.lineWidth = 2 + k * 3; c.setLineDash([14, 9]); c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]); if (l.icicle) { c.fillStyle = '#e8f6ff'; c.globalAlpha = 1; c.beginPath(); c.moveTo(l.x - 9, l.y - 6); c.lineTo(l.x + 9, l.y - 6); c.lineTo(l.x, l.y + 26 * k); c.fill(); } }
    else for (const [w, col, a] of [[l.width * 1.7, l.icicle ? '#9fdcf5' : '#ff6a5c', 0.35], [l.width, l.icicle ? '#d3f1ff' : '#ff8a6a', 0.9], [l.width * 0.4, '#fff', 1]]) { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w * (0.9 + Math.random() * 0.2); c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(x1, y1); c.stroke(); } c.globalAlpha = 1;
  }
  prop(c, p) { const s = p.shake ? Math.sin(this.time * 60) * p.shake * 2 : 0; p.shake = Math.max(0, (p.shake ?? 0) - 0.08); const x = p.x + s, y = p.y; if (p.kind === 'crate') { c.fillStyle = '#b87a4a'; c.fillRect(x - 16, y - 32, 32, 32); c.fillStyle = '#d99a63'; c.fillRect(x - 16, y - 32, 32, 5); c.strokeStyle = '#7d4a2c'; c.lineWidth = 3; c.strokeRect(x - 14.5, y - 30.5, 29, 29); c.beginPath(); c.moveTo(x - 14, y - 30); c.lineTo(x + 14, y - 2); c.stroke(); } else { c.fillStyle = '#c8433a'; c.beginPath(); c.roundRect(x - 13, y - 36, 26, 36, 5); c.fill(); c.fillStyle = '#ffd98a'; c.fillRect(x - 13, y - 25, 26, 10); c.fillStyle = '#5b1f22'; c.beginPath(); c.moveTo(x, y - 25); c.lineTo(x + 5, y - 16); c.lineTo(x - 5, y - 16); c.fill(); c.fillRect(x - 13, y - 36, 26, 4); } }
  drop(c, d) {
    const b = Math.sin(this.time * 4 + d.x) * 3; if (d.kind === 'cinder') { c.globalAlpha = d.t > 22 ? 0.4 : 1; c.save(); c.translate(d.x, d.y); c.rotate(d.t * 3); c.fillStyle = '#ff9a3d'; c.fillRect(-4, -4, 8, 8); c.fillStyle = '#ffe9a8'; c.fillRect(-2, -2, 4, 4); c.restore(); c.globalAlpha = 1; return; }
    if (d.kind === 'health') { const k = d.small ? 0.7 : 1; c.save(); c.translate(d.x, d.y + (d.fixed ? b : 0)); c.scale(k, k); c.fillStyle = '#fff3df'; c.beginPath(); c.roundRect(-12, -11, 24, 24, 6); c.fill(); c.fillStyle = '#e4523f'; c.fillRect(-3, -7, 6, 16); c.fillRect(-8, -2, 16, 6); c.restore(); return; }
    c.save(); c.translate(d.x, d.y + b); c.globalAlpha = 0.35; dot(c, 0, 0, 24 + b, '#ffd98a'); c.globalAlpha = 1; c.fillStyle = '#2f8f88'; c.beginPath(); c.roundRect(-10, -11, 20, 22, 5); c.fill(); c.fillStyle = '#ffd25e'; c.beginPath(); c.roundRect(-7, -7, 14, 14, 3); c.fill(); c.strokeStyle = '#d9a441'; c.lineWidth = 3; c.beginPath(); c.arc(0, -12, 6, Math.PI, 0); c.stroke(); c.restore();
  }
  flare(c, W) { const { x, y } = W.exit, on = W.done, t = this.time; c.fillStyle = '#4b3a44'; c.fillRect(x - 3, y - 74, 6, 74); c.fillStyle = '#5b4552'; c.fillRect(x - 14, y - 6, 28, 6); const col = on ? '#ff9a4a' : '#8a7f86'; if (on) { const g = c.createLinearGradient(0, y - 620, 0, y - 70); g.addColorStop(0, 'rgba(255,180,90,0)'); g.addColorStop(1, 'rgba(255,190,110,.5)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 6, y - 76); c.lineTo(x - 46, y - 620); c.lineTo(x + 46, y - 620); c.lineTo(x + 6, y - 76); c.fill(); for (let i = 0; i < 5; i++) { const f = (t * 0.8 + i / 5) % 1; c.globalAlpha = 1 - f; dot(c, x + Math.sin(t * 3 + i * 2) * 9, y - 80 - f * 90, 7 * (1 - f) + 2, '#ffd27a'); } c.globalAlpha = 1; } dot(c, x, y - 80, 11, col); dot(c, x, y - 80, 5, on ? '#fff' : '#b5aab0'); }
  sign(c, s, p) { const near = clamp(1.5 - Math.abs(p.x - s.x) / 260, 0, 1); c.fillStyle = '#6b4a35'; c.fillRect(s.x - 3, s.y - 34, 6, 34); c.fillStyle = '#d99a63'; c.beginPath(); c.roundRect(s.x - 17, s.y - 50, 34, 20, 4); c.fill(); c.fillStyle = '#6b4a35'; c.fillRect(s.x - 11, s.y - 44, 22, 2.5); c.fillRect(s.x - 11, s.y - 39, 15, 2.5); if (near <= 0) return; c.globalAlpha = near; this.note(c, this.touch && s.touch || s.text, s.x, s.y - 78, 290, 'center'); c.globalAlpha = 1; }
  wrap(c, text, w) { const out = []; let l = ''; for (const k of text.split(' ')) { if (c.measureText(l + k).width > w && l) { out.push(l.trim()); l = ''; } l += k + ' '; } out.push(l.trim()); return out; }
  note(c, text, x, y, w) { c.font = F(17, 500); const L = this.wrap(c, text, w), h = L.length * 21 + 18; c.fillStyle = '#fbeed3'; c.beginPath(); c.roundRect(x - w / 2 - 14, y - h, w + 28, h, 10); c.fill(); c.beginPath(); c.moveTo(x - 9, y - 1); c.lineTo(x, y + 11); c.lineTo(x + 9, y - 1); c.fill(); c.fillStyle = '#2c2333'; c.textAlign = 'center'; L.forEach((l, i) => c.fillText(l, x, y - h + 24 + i * 21)); }

  hud(c, W, fx, cam, o) {
    const { vw, vh } = this, p = W.player, M = W.mission, pad = this.portrait ? 14 : 24, inset = o.touch ? 66 / this.px : 0, ink = 'rgba(30,20,36,.72)', cream = '#fbeed3'; c.textBaseline = 'alphabetic';
    const bar = (x, y, w, h, f, col, back) => { c.fillStyle = ink; c.beginPath(); c.roundRect(x - 3, y - 3, w + 6, h + 6, (h + 6) / 2); c.fill(); if (back) { c.fillStyle = back; c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.fill(); } if (f > 0.01) { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, Math.max(h, w * f), h, h / 2); c.fill(); } };
    this.hpv = lerp(this.hpv ?? 1, p.hp / p.stats.hp, 0.12); const by = o.touch && !this.portrait ? pad + 62 : vh - pad - 34; bar(pad + (o.touch && !this.portrait ? inset : 0), by, 230, 17, this.hpv, '#ff7455'); bar(pad + (o.touch && !this.portrait ? inset : 0), by + 25, 172, 9, p.gale / p.stats.gale, p.gale < 25 ? '#8a9aa0' : '#7fe3d8'); c.font = F(15, 800); c.textAlign = 'left'; c.fillStyle = cream; c.fillText(Math.ceil(p.hp), pad + 10 + (o.touch && !this.portrait ? inset : 0), by + 14);
    // weapon
    const g = p.weapons[p.slot], wx = vw - pad, wy = o.touch && !this.portrait ? pad + 100 : vh - pad; c.textAlign = 'right'; c.font = F(17, 700); c.fillStyle = cream; c.shadowColor = ink; c.shadowBlur = 6; c.fillText(W_NAME(g), wx, wy - 46); c.font = F(34, 800); c.fillText(g.w.mag ? g.ammo : '∞', wx - (g.w.mag ? 44 : 0), wy - 8); if (g.w.mag) { c.font = F(19, 500); c.fillText('/ ' + g.w.mag, wx, wy - 8); } c.shadowBlur = 0;
    if (g.reloadT > 0) bar(wx - 130, wy + 2, 130, 5, 1 - g.reloadT / g.w.reload, '#ffd25e');
    if (p.weapons.length > 1) p.weapons.forEach((q, i) => { const x = wx - 190 - (p.weapons.length - 1 - i) * 62, y = wy - 40; c.globalAlpha = i === p.slot ? 1 : 0.62; c.fillStyle = i === p.slot ? '#fbeed3' : ink; c.beginPath(); c.roundRect(x, y, 56, 34, 8); c.fill(); const im = icon(q.id); c.drawImage(im, x + 5, y + 5, 46, 24); c.font = F(12, 800); c.textAlign = 'left'; c.fillStyle = i === p.slot ? '#2c2333' : cream; c.fillText(i + 1, x + 4, y + 12); c.globalAlpha = 1; });
    // objective
    c.textAlign = 'left'; c.shadowColor = ink; c.shadowBlur = 6; c.fillStyle = cream; const left = W.relaysTotal - W.enemies.filter(e => e.type === 'relay').length; const line = W.done ? 'Reach the signal flare' : M.goal === 'relays' ? `Chime relays ${left}/${W.relaysTotal}` : M.goal === 'purge' ? `Automatons left: ${W.foes()}` : M.goal === 'hold' ? (W.holdLeft != null && W.level.zones.some(z => z.locked && z.hold) ? (M.endless ? `Held for ${fmt(W.holdT)}` : `Hold: ${fmt(W.holdLeft)}`) : M.endless ? 'Step into the boathouse' : 'Reach the holding point') : M.goal === 'boss' ? `${GOAL_TEXT.boss} ${W.boss.def.name}` : GOAL_TEXT[M.goal]; const tx = pad + inset; c.font = F(20, 800); c.fillText(line, tx, pad + 16); c.font = F(16, 500); c.fillText(`${M.name}   ${fmt(W.clock)}`, tx, pad + 38);
    c.textAlign = 'right'; c.font = F(22, 800); c.fillText(Math.round(W.earned).toLocaleString('en-US'), vw - pad - 24, pad + 17); c.shadowBlur = 0; c.save(); c.translate(vw - pad - 9, pad + 10); c.rotate(0.78); c.fillStyle = '#ff9a3d'; c.fillRect(-7, -7, 14, 14); c.fillStyle = '#ffe9a8'; c.fillRect(-3, -3, 6, 6); c.restore();
    if (W.combo > 2) { c.globalAlpha = clamp(W.comboT, 0, 1); c.font = `700 32px "Grenze Gotisch", serif`; c.fillStyle = '#ffd25e'; c.fillText(`${W.combo} in a row`, vw - pad, pad + 56); c.globalAlpha = 1; }
    // boss
    const b = W.boss; if (b && !b.asleep && !b.dead) { const w = Math.min(520, vw * 0.46), x = vw / 2 - w / 2, y = this.portrait ? 84 : 54; c.textAlign = 'center'; c.font = `700 30px "Grenze Gotisch", serif`; c.fillStyle = cream; c.shadowColor = ink; c.shadowBlur = 8; c.fillText(b.def.name, vw / 2, y - 12); c.shadowBlur = 0; bar(x, y, w, 12, b.hp / b.max, '#ff7455'); c.fillStyle = ink; for (let i = 1; i < b.def.phases.length; i++) c.fillRect(x + w * i / b.def.phases.length - 1, y, 3, 12); }
    this.pointer(c, W, cam);
    // radio
    const r = W.radio[0]; if (r) { const a = clamp(Math.min(r.t * 4, 3), 0, 1), w = Math.min(520, vw - pad * 2), x = vw / 2 - w / 2, y = this.portrait ? 110 : b && !b.asleep && !b.dead ? 96 : 74; c.globalAlpha = a; c.font = F(18, 500); const L = this.wrap(c, r.text, w - 96); c.fillStyle = cream; c.beginPath(); c.roundRect(x, y, w, 40 + L.length * 22, 12); c.fill(); face(c, r.who, x + 36, y + 20 + L.length * 11); c.textAlign = 'left'; c.fillStyle = '#b4432f'; c.font = F(16, 800); c.fillText(SPEAKER[r.who], x + 76, y + 24); c.fillStyle = '#2c2333'; c.font = F(18, 500); L.forEach((l, i) => c.fillText(l, x + 76, y + 46 + i * 22)); c.globalAlpha = 1; }
    if (fx.banner) { const f = fx.banner, a = Math.min(1, f.t * 5, (3 - f.t) * 2), y = vh * 0.36; c.globalAlpha = clamp(a, 0, 1); c.textAlign = 'center'; c.shadowColor = 'rgba(30,16,36,.8)'; c.shadowBlur = 16; c.fillStyle = cream; const s = this.portrait ? 40 : 56; c.font = `700 ${s}px "Grenze Gotisch", serif`; const w = c.measureText(f.text).width; if (w > vw * 0.9) c.font = `700 ${Math.floor(s * vw * 0.9 / w)}px "Grenze Gotisch", serif`; c.fillText(f.text, vw / 2, y); if (f.sub) { c.font = F(20, 500); c.fillText(f.sub, vw / 2, y + 32); } c.shadowBlur = 0; c.globalAlpha = 1; }
    if (p.dead) { c.fillStyle = 'rgba(30,16,36,.45)'; c.fillRect(0, 0, vw, vh); c.textAlign = 'center'; c.fillStyle = cream; c.font = `700 58px "Grenze Gotisch", serif`; c.fillText('Blown over', vw / 2, vh * 0.42); c.font = F(20, 500); c.fillText(M.endless ? 'The storm has you' : 'Getting back up at the last checkpoint', vw / 2, vh * 0.42 + 34); }
    if (o.mouse && !p.dead) { const { x, y } = o.mouse, k = 9 + p.recoil * 1.3 + g.w.spread * 40; c.lineCap = 'round'; for (const [w, col] of [[5, ink], [2.4, g.reloadT > 0 ? '#ffd25e' : cream]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; c.moveTo(x + Math.cos(a) * k, y + Math.sin(a) * k); c.lineTo(x + Math.cos(a) * (k + 7), y + Math.sin(a) * (k + 7)); } c.stroke(); } dot(c, x, y, 2, cream); }
  }
  /** Edge arrow toward whatever the mission wants next. */
  pointer(c, W, cam) {
    const p = W.player; let t = null, bd = 1e9; if (W.done || W.mission.goal === 'reach' || W.mission.goal === 'boss' || W.mission.goal === 'hold') t = W.done || W.mission.goal === 'reach' ? { x: W.exit.x, y: W.exit.y - 60 } : null; else for (const e of W.enemies) if (W.mission.goal === 'purge' || e.type === 'relay') { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; t = e; } }
    if (!t) return; const x = t.x - cam.x, y = t.y - cam.y, m = 46; if (x > m && x < this.vw - m && y > m && y < this.vh - m) return; const px = clamp(x, m, this.vw - m), py = clamp(y, this.touch && !this.portrait ? 190 : m + 60, this.vh - m - 70); c.save(); c.translate(px, py); c.rotate(Math.atan2(y - py, x - px)); const s = 1 + Math.sin(this.time * 5) * 0.12; c.scale(s, s); c.fillStyle = 'rgba(30,20,36,.72)'; c.beginPath(); c.arc(0, 0, 19, 0, TAU); c.fill(); c.fillStyle = '#ffb35c'; c.beginPath(); c.moveTo(12, 0); c.lineTo(-5, -9); c.lineTo(-1, 0); c.lineTo(-5, 9); c.fill(); c.restore();
  }
}
const W_NAME = g => WEAPON[g.id].name;
const icons = new Map(); const icon = id => { if (!icons.has(id)) { const cv = document.createElement('canvas'); cv.width = 138; cv.height = 72; gunIcon(cv, id); icons.set(id, cv); } return icons.get(id); };
export const fmt = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
/** Small portraits for dialogue. */
export function face(c, who, x, y, k = 1) {
  c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = { J: '#2f8f88', O: '#e58a5a', B: '#4a2f55' }[who]; c.beginPath(); c.arc(0, 0, 24, 0, TAU); c.fill(); c.clip();
  if (who === 'B') bell(c, 0, 1, 16, 0, '#e2b355', '#a87a3a', '#ff4f3f');
  else if (who === 'J') { c.fillStyle = '#ff6f4f'; c.fillRect(-14, 13, 28, 12); c.fillStyle = '#f6e3c2'; c.beginPath(); c.ellipse(-1, -2, 16, 18, 0, 0, TAU); c.fill(); dot(c, 3, 3, 10.5, '#a9674a'); c.fillStyle = '#d9a441'; c.beginPath(); c.roundRect(-9, -6, 24, 10, 5); c.fill(); c.fillStyle = '#ff8f5f'; c.beginPath(); c.roundRect(-5, -4, 8, 6, 3); c.roundRect(5, -4, 8, 6, 3); c.fill(); }
  else { c.fillStyle = '#5a3a63'; c.fillRect(-18, 14, 36, 12); dot(c, 0, 2, 13, '#f0c7a4'); c.fillStyle = '#e9e4e0'; c.beginPath(); c.arc(0, -3, 14, Math.PI, 0); c.quadraticCurveTo(10, -6, 0, -5); c.quadraticCurveTo(-10, -6, -14, -3); c.fill(); dot(c, 11, -14, 6, '#e9e4e0'); dot(c, -5, 2, 1.8, '#2c2333'); dot(c, 5, 2, 1.8, '#2c2333'); c.strokeStyle = '#2c2333'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 6, 4, 0.2, Math.PI - 0.2); c.stroke(); }
  c.restore();
}
