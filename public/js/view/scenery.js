import { TILE } from '../config.js';
import { T } from '../sim/level.js';
import { TAU, rng } from '../sim/math.js';
import { bell, shade } from './art.js';

export const THEMES = [
  { sky: ['#2f6f7d', '#e79a80', '#ffdda6'], sun: ['#fff0c4', 0.68, 0.62, 74], far: '#d3917f', mid: '#93626b', near: '#54465c', fill: '#2d3442', deep: '#1f2530', cap: '#e0a95c', cap2: '#b9743f', wall: '#4a4152', wall2: '#3d3646', liquid: '#4fa89d', plank: '#a8653f', air: 'pollen', accent: '#ffb35c' },
  { sky: ['#1d6457', '#8cc9a0', '#f6f0bd'], sun: ['#fffbd9', 0.3, 0.42, 60], far: '#86bd9b', mid: '#4c8b78', near: '#2b5f57', fill: '#213f3a', deep: '#162c29', cap: '#bdd05b', cap2: '#7c9a3e', wall: '#2f5a50', wall2: '#274c44', liquid: '#d3dc58', plank: '#6f9c86', air: 'spores', accent: '#e8f08a' },
  { sky: ['#2b1022', '#96352c', '#ffa552'], sun: ['#ffd27a', 0.5, 0.86, 130], far: '#8a3530', mid: '#5a212a', near: '#381620', fill: '#23141c', deep: '#160c12', cap: '#d9683b', cap2: '#8c3528', wall: '#442026', wall2: '#371a20', liquid: '#ff8a2e', plank: '#8f5340', air: 'embers', accent: '#ffb347' },
  { sky: ['#4f68a6', '#b7c6e8', '#fdebe6'], sun: ['#ffffff', 0.76, 0.34, 42], far: '#b1bcde', mid: '#808dba', near: '#566294', fill: '#37426a', deep: '#273052', cap: '#f8fcff', cap2: '#c3d4ee', wall: '#4c5887', wall2: '#414c78', liquid: '#7fd6ec', plank: '#6a5a7a', air: 'snow', accent: '#ffd0c2' },
  { sky: ['#17112f', '#5d3a82', '#e88ea0'], sun: ['#ffd9e0', 0.4, 0.3, 54], far: '#63468a', mid: '#432e67', near: '#2b1d49', fill: '#211837', deep: '#150f26', cap: '#dcac4c', cap2: '#94692e', wall: '#372860', wall2: '#2d2050', liquid: '#b872ff', plank: '#8a6a3c', air: 'rain', accent: '#ffd98a' },
];
const W = 2400, H = 900;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/** Paints one wrapping silhouette strip. Anything crossing the right edge is drawn again on the left. */
function strip(act, depth, col, seed) {
  const cv = mk(W, H), c = cv.getContext('2d'), r = rng(seed), tmp = mk(W, H), g = tmp.getContext('2d'); g.fillStyle = g.strokeStyle = col; g.lineCap = 'round';
  const R = (a, b) => a + r() * (b - a), base = [560, 620, 690][depth], k = [0.7, 1, 1.4][depth], hole = shade(col, 0.32);
  const wrap = (x, w, fn) => { for (const o of [0, -W]) if (o === 0 || x + w > W) { g.save(); g.translate(x + o, 0); fn(); g.restore(); } };
  const box = (x, y, w, h) => g.fillRect(x, y, w, h), tri = (...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); };
  // rolling ground line, periodic in W
  const gy = x => base + Math.sin(x / W * TAU * 2 + seed) * 26 + Math.sin(x / W * TAU * 5 + seed * 2) * 12;
  g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 12) g.lineTo(x, act === 3 ? gy(x) - [150, 70, 0][depth] * Math.abs(((x / 400 + depth * 0.4) % 2) - 1) : gy(x)); g.lineTo(W, H); g.fill();
  const every = [170, 230, 330][depth];
  for (let x = R(0, 80); x < W - 60; x += every * R(0.7, 1.3)) {
    const y = gy(x), kind = r(), u = k * R(0.8, 1.25);
    wrap(x, 260 * k, () => {
      if (act === 0) {
        if (kind < 0.4) { box(0, y - 190 * u, 6 * u, 230 * u); g.lineWidth = 3 * u; g.beginPath(); g.moveTo(-46 * u, y - 140 * u); g.lineTo(50 * u, y - 140 * u); g.moveTo(3, y - 188 * u); g.lineTo(-46 * u, y - 140 * u); g.moveTo(3, y - 188 * u); g.lineTo(50 * u, y - 140 * u); g.stroke(); tri(8 * u, y - 180 * u, 8 * u, y - 60 * u, 74 * u, y - 60 * u); }
        else if (kind < 0.7) { for (const p of [0, 40, 80]) box(p * u, y - 60 * u, 7 * u, 90 * u); box(-12 * u, y - 112 * u, 112 * u, 54 * u); tri(-24 * u, y - 110 * u, 44 * u, y - 168 * u, 112 * u, y - 110 * u); g.fillStyle = hole; box(14 * u, y - 96 * u, 16 * u, 20 * u); box(56 * u, y - 96 * u, 16 * u, 20 * u); g.fillStyle = col; }
        else { box(0, y - 230 * u, 14 * u, 270 * u); box(-50 * u, y - 236 * u, 170 * u, 13 * u); tri(0, y - 236 * u, 7 * u, y - 280 * u, 14 * u, y - 236 * u); g.lineWidth = 2; g.beginPath(); g.moveTo(104 * u, y - 226 * u); g.lineTo(104 * u, y - 130 * u); g.stroke(); bell(g, 104 * u, y - 116 * u, 15 * u, 0, col, col); }
      } else if (act === 1) {
        if (kind < 0.6) { const w = 200 * u, h = 150 * u; g.beginPath(); g.moveTo(0, y + 30); g.lineTo(0, y - 40 * u); g.bezierCurveTo(0, y - h * 1.2, w, y - h * 1.2, w, y - 40 * u); g.lineTo(w, y + 30); g.fill(); g.strokeStyle = hole; g.lineWidth = 2 * u; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(w * i / 6, y + 10); g.lineTo(w * i / 6, y - 40 * u); g.quadraticCurveTo(w * (i / 6 * 0.6 + 0.2), y - h * 0.85, w / 2, y - h * 0.98); g.stroke(); } g.beginPath(); g.moveTo(0, y - 40 * u); g.lineTo(w, y - 40 * u); g.stroke(); g.strokeStyle = col; }
        else { box(0, y - 130 * u, 12 * u, 170 * u); for (const [a, b, q] of [[6, -150, 52], [-34, -120, 36], [44, -116, 40]]) { g.beginPath(); g.arc(a * u, y + b * u, q * u, 0, TAU); g.fill(); } }
      } else if (act === 2) {
        if (kind < 0.6) { const h = R(180, 330) * u; tri(0, y + 30, 8 * u, y - h, 40 * u, y - h, 50 * u, y + 30); box(3 * u, y - h - 10 * u, 42 * u, 14 * u); g.fillStyle = hole; for (let i = 0; i < 3; i++) box(20 * u, y - h * 0.7 + i * 34 * u, 9 * u, 14 * u); g.globalAlpha = 0.28; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc((24 + i * 24) * u, y - h - (30 + i * 26) * u, (16 + i * 9) * u, 0, TAU); g.fill(); } g.globalAlpha = 1; g.fillStyle = col; }
        else { box(0, y - 110 * u, 170 * u, 140 * u); for (let i = 0; i < 4; i++) tri(i * 42 * u, y - 108 * u, i * 42 * u, y - 146 * u, (i + 1) * 42 * u, y - 108 * u); g.fillStyle = hole; for (let i = 0; i < 4; i++) box((14 + i * 40) * u, y - 84 * u, 20 * u, 30 * u); g.fillStyle = col; }
      } else if (act === 3) {
        if (kind < 0.55) { const h = 220 * u; g.lineWidth = 5 * u; g.beginPath(); g.moveTo(0, y + 30); g.lineTo(26 * u, y - h); g.lineTo(52 * u, y + 30); for (let i = 0; i < 4; i++) { const t = i / 4, t2 = (i + 1) / 4; g.moveTo(26 * u * t, y - h * t); g.lineTo((52 - 26 * t2) * u, y - h * t2); } g.moveTo(-26 * u, y - h * 0.86); g.lineTo(78 * u, y - h * 0.86); g.moveTo(-14 * u, y - h * 0.68); g.lineTo(66 * u, y - h * 0.68); g.stroke(); g.lineWidth = 1.6; g.beginPath(); g.moveTo(78 * u, y - h * 0.86); g.quadraticCurveTo(170 * u, y - h * 0.6, 262 * u, y - h * 0.8); g.stroke(); }
        else for (let i = 0; i < 4; i++) { const q = i * 34 * u, h = R(60, 120) * u; for (let j = 0; j < 3; j++) tri(q - (26 - j * 6) * u, y + 20 - j * h * 0.32, q, y - h * 0.55 - j * h * 0.32, q + (26 - j * 6) * u, y + 20 - j * h * 0.32); }
      } else {
        const h = R(220, 400) * u, w = 90 * u; box(0, y - h, w, h + 40); tri(-8 * u, y - h, w / 2, y - h - 110 * u, w + 8 * u, y - h); g.fillStyle = hole; g.beginPath(); g.arc(w / 2, y - h + 52 * u, 26 * u, Math.PI, 0); g.lineTo(w / 2 + 26 * u, y - h + 96 * u); g.lineTo(w / 2 - 26 * u, y - h + 96 * u); g.fill(); g.fillStyle = col; bell(g, w / 2, y - h + 66 * u, 16 * u, 0, col, col);
        if (kind < 0.5) { g.lineWidth = 12 * u; g.beginPath(); g.moveTo(w, y - h * 0.5); g.quadraticCurveTo(w + 80 * u, y - h * 0.66, w + 160 * u, y - h * 0.3); g.stroke(); }
      }
    });
  }
  // The cut-paper look: each strip casts a soft shadow on the one behind it.
  c.shadowColor = 'rgba(20,10,30,.38)'; c.shadowBlur = 22; c.shadowOffsetY = -5; c.drawImage(tmp, 0, 0);
  return cv;
}
const cache = new Map();
function layers(act) { if (!cache.has(act)) { if (cache.size > 1) cache.delete(cache.keys().next().value); const t = THEMES[act]; cache.set(act, [strip(act, 0, t.far, 11 + act), strip(act, 1, t.mid, 23 + act), strip(act, 2, t.near, 37 + act)]); } return cache.get(act); }

export function drawSky(c, act, cam, vw, vh, time, ph) {
  const t = THEMES[act], g = c.createLinearGradient(0, 0, 0, vh); g.addColorStop(0, t.sky[0]); g.addColorStop(0.55, t.sky[1]); g.addColorStop(0.95, t.sky[2]); c.fillStyle = g; c.fillRect(0, 0, vw, vh);
  const [sc, sx, sy, sr] = t.sun, X = sx * vw - cam.x * 0.015, Y = sy * vh; c.fillStyle = sc; for (const [k, a] of [[2.6, 0.1], [1.7, 0.16], [1, 1]]) { c.globalAlpha = a; c.beginPath(); c.arc(X, Y, sr * k, 0, TAU); c.fill(); } c.globalAlpha = 1;
  // slow paper clouds
  c.fillStyle = shade(t.sky[1], 0.35); c.globalAlpha = 0.5;
  for (let i = 0; i < 6; i++) { const w = 190 + i * 37, x = ((i * 367 + time * (5 + i * 1.5) - cam.x * 0.03) % (vw + 500) + vw + 500) % (vw + 500) - 260, y = 60 + (i * 97) % 230; c.beginPath(); c.roundRect(x, y, w, 20, 10); c.roundRect(x + w * 0.2, y - 13, w * 0.5, 26, 13); c.fill(); } c.globalAlpha = 1;
  const down = (cam.y + vh - ph) ; // lower when climbing, so height reads
  layers(act).forEach((im, i) => { const p = [0.08, 0.2, 0.38][i], off = ((cam.x * p) % W + W) % W, y = vh - 720 + [10, 30, 60][i] - Math.max(-260, Math.min(120, down * p * 0.35)); for (let x = -off; x < vw; x += W) c.drawImage(im, x, y); c.fillStyle = [t.far, t.mid, t.near][i]; if (y + H < vh) c.fillRect(0, y + H - 2, vw, vh - y - H + 2); });
}

const CH = 16, Q = 1.5;
/** Static tiles, baked in blocks so a frame draws a handful of images rather than thousands of tiles. */
export class TileLayer {
  constructor(level, act) { this.L = level; this.t = THEMES[act]; this.act = act; this.blocks = new Map(); }
  draw(c, cam, vw, vh) {
    const S = CH * TILE;
    for (let by = Math.floor(cam.y / S); by <= Math.floor((cam.y + vh) / S); by++) for (let bx = Math.floor(cam.x / S); bx <= Math.floor((cam.x + vw) / S); bx++) {
      const k = bx + ',' + by; let b = this.blocks.get(k); if (!b) { b = this.bake(bx, by); if (this.blocks.size > 26) this.blocks.delete(this.blocks.keys().next().value); } else this.blocks.delete(k); this.blocks.set(k, b);
      c.drawImage(b, bx * S, by * S, S, S);
    }
  }
  bake(bx, by) {
    const { L, t, act } = this, cv = mk(CH * TILE * Q, CH * TILE * Q), c = cv.getContext('2d'); c.scale(Q, Q); c.translate(-bx * CH * TILE, -by * CH * TILE);
    const hard = (x, y) => { const v = L.get(x, y); return v === T.SOLID || v === T.VENT; }, x0 = bx * CH, y0 = by * CH, each = (pad, fn) => { for (let y = y0 - pad; y < y0 + CH + pad; y++) for (let x = x0 - pad; x < x0 + CH + pad; x++) fn(x, y, rng(x * 7349 + y * 9151)); };
    each(1, (x, y) => { // back wall of indoor areas
      if (x < 0 || y < 0 || x >= L.w || y >= L.h || !L.indoor[y * L.w + x]) return; const X = x * TILE, Y = y * TILE; c.fillStyle = t.wall; c.fillRect(X - 0.5, Y - 0.5, TILE + 1, TILE + 1);
      c.fillStyle = t.wall2; if (x % 8 === 0) c.fillRect(X + 6, Y - 0.5, 28, TILE + 1); if (y % 5 === 0) c.fillRect(X - 0.5, Y, TILE + 1, 6);
    });
    each(4, (x, y) => { if (x < 0 || y < 0 || x >= L.w || y >= L.h || !L.indoor[y * L.w + x] || x % 8 !== 4 || y % 5 !== 2) return; const X = x * TILE - 24, Y = y * TILE - 14; let clear = true; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (!L.indoor[(y + j) * L.w + x + i]) clear = false; if (!clear) return; // windows onto the sky
      const g = c.createLinearGradient(0, Y, 0, Y + 78); g.addColorStop(0, t.sky[1]); g.addColorStop(1, t.sky[2]); c.fillStyle = t.wall2; c.beginPath(); c.roundRect(X - 6, Y - 6, 100, 90, act === 2 ? 4 : [50, 50, 4, 4]); c.fill(); c.fillStyle = g; c.beginPath(); c.roundRect(X, Y, 88, 78, act === 2 ? 2 : [44, 44, 2, 2]); c.fill(); c.fillStyle = t.wall2; c.fillRect(X + 41, Y, 6, 78); c.fillRect(X, Y + 40, 88, 5); });
    each(1, (x, y, r) => {
      const X = x * TILE, Y = y * TILE, v = L.get(x, y);
      if (hard(x, y)) {
        let depth = 5; for (let d = 1; d < 5; d++) if (!hard(x, y - d) || !hard(x, y + d) || !hard(x - d, y) || !hard(x + d, y)) { depth = d; break; }
        c.fillStyle = depth > 3 ? t.deep : t.fill; c.fillRect(X - 0.5, Y - 0.5, TILE + 1, TILE + 1);
        if (depth <= 3 && r() < 0.5) { c.fillStyle = shade(t.fill, r() < 0.5 ? 0.07 : -0.16); c.beginPath(); c.roundRect(X + r() * 14, Y + 8 + r() * 14, 12 + r() * 16, 8 + r() * 8, 3); c.fill(); }
      }
      if (v === T.VENT) { c.fillStyle = '#3a3140'; c.fillRect(X, Y, TILE, 16); c.fillStyle = '#d9a441'; c.fillRect(X, Y, TILE, 5); for (let i = 0; i < 4; i++) c.fillRect(X + 4 + i * 10, Y + 5, 4, 11); }
      if (v === T.SPIKES) { c.fillStyle = shade(t.cap, -0.3); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(X + i * 13.3, Y + TILE); c.lineTo(X + 6.7 + i * 13.3, Y + 10 + (i % 2) * 5); c.lineTo(X + 13.3 + i * 13.3, Y + TILE); c.fill(); } c.fillStyle = '#fff3df'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(X + 4 + i * 13.3, Y + 22); c.lineTo(X + 6.7 + i * 13.3, Y + 10 + (i % 2) * 5); c.lineTo(X + 9.4 + i * 13.3, Y + 22); c.fill(); } }
    });
    each(1, (x, y, r) => { // edges and caps go last so they overlap their neighbours like glued paper
      const X = x * TILE, Y = y * TILE, v = L.get(x, y);
      if (v === T.ONEWAY) { c.fillStyle = 'rgba(15,8,20,.3)'; c.fillRect(X, Y + 11, TILE, 5); c.fillStyle = t.plank; c.fillRect(X, Y, TILE, 11); c.fillStyle = shade(t.plank, 0.25); c.fillRect(X, Y, TILE, 3); c.fillStyle = shade(t.plank, -0.35); c.fillRect(X + 38, Y, 2, 11); if (L.get(x - 1, y) !== T.ONEWAY || L.get(x + 1, y) !== T.ONEWAY) { const s = L.get(x - 1, y) !== T.ONEWAY ? 1 : -1, q = X + (s > 0 ? 6 : 34); c.beginPath(); c.moveTo(q, Y + 11); c.lineTo(q, Y + 30); c.lineTo(q + s * 18, Y + 11); c.fill(); } }
      if (!hard(x, y) || v === T.VENT) return;
      if (!hard(x - 1, y) && x > 0) { c.fillStyle = shade(t.fill, 0.13); c.fillRect(X, Y, 3, TILE); } if (!hard(x + 1, y) && x < L.w - 1) { c.fillStyle = shade(t.fill, -0.3); c.fillRect(X + TILE - 3, Y, 3, TILE); } if (!hard(x, y + 1)) { c.fillStyle = shade(t.fill, -0.35); c.fillRect(X, Y + TILE - 5, TILE, 5); }
      const up = L.get(x, y - 1); if (hard(x, y - 1) || y === 0 || up === T.LIQUID) return;
      const h = 9 + r() * 3; c.fillStyle = t.cap2; c.beginPath(); c.moveTo(X - 1, Y); c.lineTo(X + TILE + 1, Y); c.lineTo(X + TILE + 1, Y + h); for (let i = 3; i >= 0; i--) c.lineTo(X + i * 13, Y + h + (i % 2 ? 6 : 0) * r()); c.fill(); c.fillStyle = t.cap; c.fillRect(X - 1, Y - 1, TILE + 2, 6);
      if (up !== T.EMPTY) return;
      if (act < 2 && r() < 0.6) { c.strokeStyle = t.cap; c.lineWidth = 2.4; c.lineCap = 'round'; const bx2 = X + 6 + r() * 24; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(bx2 + i * 3, Y); c.quadraticCurveTo(bx2 + i * 4, Y - 8, bx2 + i * 8 + 2, Y - 10 - r() * 7); c.stroke(); } }
      else if (act === 3 && r() < 0.5) { c.fillStyle = t.cap; c.beginPath(); c.ellipse(X + 20, Y, 13 + r() * 9, 5 + r() * 3, 0, Math.PI, 0); c.fill(); }
      else if (act === 2 && r() < 0.35 || act === 4 && r() < 0.3) { c.fillStyle = t.cap; for (const q of [8, 32]) { c.beginPath(); c.arc(X + q, Y + 3, 2.6, 0, TAU); c.fill(); } }
    });
    return cv;
  }
}
/** Moving parts of the level: liquid, updrafts, gates. */
export function drawLive(c, W, cam, vw, vh, time) {
  const L = W.level, t = THEMES[W.mission.act], x0 = Math.floor(cam.x / TILE), x1 = Math.ceil((cam.x + vw) / TILE), y0 = Math.max(0, Math.floor(cam.y / TILE)), y1 = Math.ceil((cam.y + vh) / TILE);
  for (let y = y0; y <= y1; y++) for (let x = Math.max(0, x0); x <= x1 && x < L.w; x++) {
    const v = L.get(x, y), X = x * TILE, Y = y * TILE;
    if (v === T.LIQUID) { c.fillStyle = t.liquid; c.beginPath(); c.moveTo(X, Y + TILE); for (let i = 0; i <= 4; i++) { const px = X + i * 10; c.lineTo(px, Y + 12 + Math.sin(px * 0.045 + time * 2.4) * 4); } c.lineTo(X + TILE + 0.5, Y + TILE); c.fill(); c.strokeStyle = shade(t.liquid, 0.5); c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i <= 4; i++) { const px = X + i * 10; c.lineTo(px, Y + 12 + Math.sin(px * 0.045 + time * 2.4) * 4); } c.stroke(); }
    else if (v === T.GATE && !L.gateOpen[L.gateId[y * L.w + x]]) { const a = 0.6 + 0.25 * Math.sin(time * 6 + y); c.fillStyle = `rgba(255,106,92,${a * 0.35})`; c.fillRect(X + 4, Y, 32, TILE); c.fillStyle = `rgba(255,214,170,${a})`; for (const q of [9, 18.5, 28]) c.fillRect(X + q + Math.sin(time * 9 + y * 0.8 + q) * 1.6, Y, 3, TILE); }
  }
  c.lineCap = 'round';
  for (const v of L.vents) { if (v.x1 < cam.x || v.x0 > cam.x + vw) continue; const h = v.y1 - v.y0; for (let i = 0; i < 16; i++) { const f = (time * 0.55 + i * 0.137) % 1, x = v.x0 + ((i * 53) % (v.x1 - v.x0 - 12)) + 6, y = v.y1 - f * h; c.globalAlpha = Math.sin(f * Math.PI) * 0.5; c.strokeStyle = '#fff6e0'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.sin(time * 3 + i) * 7, y - 16, x, y - 34); c.stroke(); } c.globalAlpha = 1; }
}
