import { ik } from './math.js';
/** Joint positions for a two-legged figure. Used for drawing and to seed ragdolls. */
export function pose(e) {
  const s = e.scale ?? 1, f = e.face, foot = e.y + e.hh, run = Math.min(1, Math.abs(e.vx) / 200);
  const lean = (e.vx / 290) * 4 * s, bob = e.ground ? Math.abs(Math.sin(e.phase)) * 2.5 * run * s : 0;
  const hip = { x: e.x - lean * 0.3, y: foot - 25 * s - bob + (e.crouch ?? 0) };
  const neck = { x: hip.x + lean + f * 1 * s, y: hip.y - 19 * s };
  const head = { x: neck.x + Math.cos(e.aim) * 2.5 * s, y: neck.y - 9 * s };
  const feet = [0, Math.PI].map((o, i) => {
    if (!e.ground) return { x: hip.x + f * (i ? -9 : 5) * s - e.vx * 0.012, y: hip.y + (i ? 20 : 15) * s };
    const a = e.phase + o, dir = Math.sign(e.vx) || f;
    return { x: hip.x + (Math.cos(a) * 14 * run * dir + (1 - run) * (i ? -6 : 6)) * s, y: foot - Math.max(0, Math.sin(a)) * 10 * run * s };
  });
  const knees = feet.map(t => ik(hip.x, hip.y, t.x, t.y, 13.5 * s, 13.5 * s, -f));
  const sh = { x: neck.x, y: neck.y + 3 * s }, rc = e.recoil ?? 0, ca = Math.cos(e.aim), sa = Math.sin(e.aim);
  const grip = { x: sh.x + ca * (15 * s - rc) , y: sh.y + sa * (15 * s - rc) + 2 * s };
  const fore = { x: grip.x + ca * 11 * s, y: grip.y + sa * 11 * s };
  const elbows = [grip, fore].map(h => ik(sh.x, sh.y, h.x, h.y, 11 * s, 12 * s, f));
  return { s, hip, neck, head, sh, feet, knees, grip, fore, elbows };
}
const NAMES = ['head', 'neck', 'hip', 'e0', 'h0', 'e1', 'h1', 'k0', 'f0', 'k1', 'f1'];
const LINKS = [[0, 1], [1, 2], [1, 3], [3, 4], [1, 5], [5, 6], [2, 7], [7, 8], [2, 9], [9, 10], [0, 2]];
export class Ragdoll {
  constructor(e, ix, iy) {
    const p = pose(e); this.look = e.look ?? null; this.def = e.def; this.s = p.s; this.t = 0; this.isPlayer = e.team === 0 && !e.def; this.face = e.face;
    const src = [p.head, p.neck, p.hip, p.elbows[0], p.grip, p.elbows[1], p.fore, p.knees[0], p.feet[0], p.knees[1], p.feet[1]];
    this.p = src.map((q, i) => { const k = (i < 3 ? 1 : 0.7) + Math.random() * 0.4; return { x: q.x, y: q.y, ox: q.x - (e.vx * 0.6 + ix * k) / 60, oy: q.y - (e.vy * 0.6 + iy * k) / 60 }; });
    this.links = LINKS.map(([a, b]) => [a, b, Math.hypot(src[a].x - src[b].x, src[a].y - src[b].y)]);
    this.x = e.x; this.y = e.y;
  }
  update(level, dt) {
    this.t += dt; if (this.still > 1.2) return;
    const k = dt * 60; let mv = 0;
    for (const q of this.p) {
      const vx = (q.x - q.ox) * 0.992, vy = (q.y - q.oy) * 0.992; q.ox = q.x; q.oy = q.y;
      const nx = q.x + vx * k, ny = q.y + vy * k + 0.46 * k * k; mv += Math.abs(vx) + Math.abs(vy);
      if (!level.solidPx(nx, q.y)) q.x = nx; else q.ox = q.x + vx * 0.3;
      if (!level.solidPx(q.x, ny + 2)) q.y = ny; else { q.oy = q.y + vy * 0.25; q.ox = q.x - vx * 0.7; }
    }
    for (let n = 0; n < 5; n++) for (const [a, b, l] of this.links) {
      const A = this.p[a], B = this.p[b], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, m = (d - l) / d / 2;
      const ax = A.x + dx * m, ay = A.y + dy * m, bx = B.x - dx * m, by = B.y - dy * m;
      if (!level.solidPx(ax, ay)) { A.x = ax; A.y = ay; } if (!level.solidPx(bx, by)) { B.x = bx; B.y = by; }
    }
    this.x = this.p[2].x; this.y = this.p[2].y;
    this.still = mv < 6 ? (this.still ?? 0) + dt : 0;
  }
  push(x, y, r, f) { for (const q of this.p) { const d = Math.hypot(q.x - x, q.y - y); if (d < r) { q.ox -= (q.x - x) / d * f * (1 - d / r); q.oy -= (q.y - y) / d * f * (1 - d / r); this.still = 0; } } }
}
export { NAMES };
