// Everything on screen is drawn from shapes in this file and scenery.js. No image assets.
import { TAU } from '../sim/math.js';
const INK = '#1c1a26';
// Weapon silhouettes. Grip sits at 0,0 and the barrel points along +x.
// r: rect [x,y,w,h,colour,round]  c: circle [x,y,r,colour]  p: polygon [colour, x,y, x,y, ...]  l: line [colour,width,x0,y0,x1,y1]
const brass = '#d9a441', wood = '#8a4f2d', steel = '#8fa3ad', dark = '#3b3f4d', cream = '#f3e4c4', teal = '#2f8f88', coral = '#ff7455', glow = '#ffd98a';
const GUNS = {
  wick: [['p', wood, -3, 0, 4, 0, 2, 10, -5, 9], ['r', -4, -6, 20, 7, brass, 2], ['r', 14, -5, 9, 4, dark, 1], ['c', 3, -8, 3.4, glow]],
  twinwick: [['p', wood, -3, 0, 4, 0, 2, 10, -5, 9], ['r', -5, -9, 21, 5, brass, 2], ['r', -5, -2, 21, 5, brass, 2], ['r', 14, -8, 11, 3, dark, 1], ['r', 14, -1, 11, 3, dark, 1], ['c', 2, -11, 3, glow], ['c', 7, -11, 3, glow]],
  magpie: [['p', dark, -3, 0, 5, 0, 2, 12, -7, 10], ['r', -5, -7, 12, 8, '#e9eef2', 2], ['c', 7, -3, 5.5, steel], ['r', 10, -7, 21, 5, '#e9eef2', 1], ['r', 10, -2, 16, 3, dark, 1]],
  chatterbox: [['r', -14, -4, 12, 5, wood, 2], ['p', wood, -3, 0, 4, 0, 2, 9, -4, 9], ['r', -4, -7, 22, 8, coral, 3], ['r', 8, 0, 6, 13, dark, 2], ['r', 17, -5, 12, 4, dark, 1], ['r', 0, -10, 10, 3, cream, 1]],
  longline: [['p', wood, -16, -5, -3, -5, -3, 2, -16, 6], ['p', wood, -2, 0, 4, 0, 2, 9, -4, 9], ['r', -4, -7, 22, 8, teal, 2], ['r', 9, 0, 6, 10, dark, 1], ['r', 17, -6, 24, 4, dark, 1], ['r', 18, -2, 12, 4, wood, 2], ['r', 2, -12, 10, 4, brass, 2]],
  doorknocker: [['p', wood, -17, -4, -3, -6, -3, 1, -17, 6], ['r', -4, -7, 14, 8, brass, 2], ['r', 9, -8, 27, 4, dark, 1], ['r', 9, -4, 27, 4, steel, 1], ['r', 16, 0, 12, 5, wood, 2]],
  avalanche: [['p', dark, -17, -5, -3, -7, -3, 2, -17, 7], ['r', -4, -9, 20, 11, '#dfe9f2', 3], ['c', 9, 6, 8, dark], ['c', 9, 6, 4, steel], ['r', 15, -9, 22, 7, dark, 2], ['r', 34, -10, 5, 9, coral, 1]],
  stitcher: [['p', wood, -3, 0, 4, 0, 2, 10, -5, 9], ['r', -8, -8, 24, 9, '#6c8f6a', 3], ['c', -6, 3, 6, steel], ['r', 15, -6, 16, 3, steel, 1], ['r', 15, -2, 11, 2, cream, 0], ['r', 4, -13, 8, 5, dark, 1]],
  needle: [['p', dark, -20, -4, -3, -6, -3, 1, -14, 2, -20, 7], ['r', -4, -6, 20, 6, cream, 2], ['r', 15, -5, 40, 3, steel, 1], ['r', -2, -13, 18, 5, dark, 2], ['c', 16, -10.5, 3, '#9fe8ff'], ['l', dark, 2, 26, 0, 22, 10]],
  sunlance: [['r', -16, -6, 14, 8, wood, 3], ['r', -4, -8, 18, 10, brass, 3], ['p', '#fff1a8', 14, -8, 46, -4, 46, 0, 14, 3], ['l', brass, 2, 14, -9, 44, -9], ['c', 5, -3, 4.5, '#fffbe0']],
  potluck: [['p', wood, -14, -3, -3, -5, -3, 2, -14, 6], ['r', -4, -8, 13, 10, '#7f5a86', 3], ['c', 7, 0, 8, dark], ['c', 7, 0, 5, coral], ['r', 13, -9, 17, 10, '#7f5a86', 3], ['r', 28, -10, 4, 12, brass, 1]],
  kettle: [['r', -20, -10, 48, 12, '#b5523b', 5], ['r', 26, -12, 6, 16, brass, 2], ['p', dark, -24, -12, -18, -8, -18, 0, -24, 4], ['p', wood, -2, 2, 5, 2, 3, 11, -4, 11], ['l', brass, 2.5, 2, -11, 12, -16], ['l', brass, 2.5, 12, -16, 18, -11]],
  hornetbox: [['r', -8, -13, 32, 17, '#e5b23c', 3], ['r', -8, -8, 32, 3, INK, 0], ['r', -8, -1, 32, 3, INK, 0], ['c', 25, -10, 2.6, INK], ['c', 25, -4.5, 2.6, INK], ['c', 25, 1, 2.6, INK], ['p', wood, -3, 4, 4, 4, 2, 12, -4, 12]],
  coil: [['p', wood, -3, 0, 4, 0, 2, 10, -5, 9], ['r', -8, -7, 16, 8, '#4a5a86', 3], ['r', 8, -4, 22, 3, steel, 1], ['r', 11, -9, 3, 13, brass, 1], ['r', 17, -8, 3, 11, brass, 1], ['r', 23, -7, 3, 9, brass, 1], ['c', 32, -2.5, 4, '#a9c8ff']],
  furnace: [['c', -8, 2, 8, '#a24b3c'], ['r', -6, -7, 20, 8, dark, 2], ['p', wood, -1, 1, 5, 1, 3, 10, -3, 10], ['r', 13, -6, 18, 5, steel, 1], ['p', brass, 30, -9, 37, -11, 37, 5, 30, 2], ['c', 35, -3, 2.6, '#ffb347']],
  frostline: [['r', -12, -6, 26, 9, '#dff4fb', 4], ['c', -4, -8, 5, '#8fdcf2'], ['r', 13, -5, 16, 5, '#6f9fc0', 2], ['p', '#bdf3ff', 29, -8, 38, -2.5, 29, 3], ['p', dark, -3, 3, 4, 3, 2, 11, -4, 11]],
  skipper: [['p', wood, -3, 0, 4, 0, 2, 10, -5, 9], ['r', -6, -6, 20, 7, teal, 2], ['c', 18, -4, 10, '#7fe3c4'], ['c', 18, -4, 4, dark], ['r', 14, -2, 16, 2, dark, 0]],
  undertow: [['r', -12, -7, 24, 10, '#4b3a78', 4], ['p', wood, -3, 3, 4, 3, 2, 11, -4, 11], ['p', brass, 11, -11, 24, -15, 24, 11, 11, 6], ['c', 25, -2, 7, '#b79bff'], ['c', 25, -2, 3, '#1c1230']],
  tidecutter: [['r', -8, -2, 10, 4, wood, 2], ['r', 1, -7, 4, 14, brass, 1], ['p', '#9ff0e6', 5, -5, 46, -10, 58, -6, 40, 3, 5, 4], ['l', '#ffffff', 1.5, 8, 2, 40, 1]],
  ruler: [['p', '#5b2b20', -18, -4, -3, -6, -3, 2, -18, 7], ['r', -4, -7, 18, 8, '#ffd25e', 2], ['r', 13, -7, 28, 4, '#ffe9a8', 1], ['r', 13, -3, 20, 3, '#5b2b20', 1], ['l', '#ffd25e', 2, 0, 2, 6, 8], ['l', INK, 1, 20, -7, 20, -4], ['l', INK, 1, 27, -7, 27, -4], ['l', INK, 1, 34, -7, 34, -4]],
  cranes: [['p', '#c8433a', -6, -2, 8, -2, 4, 11, -4, 11], ['p', '#fff6e6', -6, -4, 14, -14, 22, -2, 6, 3], ['p', '#f1d9c0', 14, -14, 34, -8, 22, -2], ['p', '#c8433a', 34, -8, 29, -9, 29, -6]],
  comet: [['p', wood, -3, 0, 4, 0, 2, 10, -5, 9], ['r', -8, -6, 18, 7, '#5a3466', 3], ['l', '#ff9ecb', 2, 9, -8, 28, -12], ['l', '#ff9ecb', 2, 9, 1, 28, 6], ['c', 24, -3, 7, '#ff9ecb'], ['c', 22, -5, 2.5, '#fff']],
  thunderhead: [['r', -8, -3, 14, 6, wood, 2], ['l', brass, 3, 4, 0, 16, -8], ['c', 16, -8, 7, '#8d97bf'], ['c', 25, -11, 9, '#b3bce0'], ['c', 33, -7, 7, '#c9d4ff'], ['p', '#ffe27a', 24, -2, 29, -2, 26, 4, 30, 4, 23, 12, 25, 6, 22, 6]],
  aurora: [['p', '#3a2a5c', -4, -4, 6, -8, 26, -22, 32, -18, 14, 2, 24, 12, 18, 15, 0, 6], ['l', '#9dffd8', 1.4, 8, -3, 29, -17], ['l', '#8fd3ff', 1.4, 9, -1, 28, -8], ['l', '#ff9ecb', 1.4, 9, 1, 26, 1], ['l', '#ffe27a', 1.4, 9, 3, 23, 9]],
  // Automaton arms
  rifle: [['r', -8, -4, 22, 7, dark, 2], ['r', 13, -3, 16, 4, steel, 1], ['r', 3, 2, 5, 8, brass, 1]], scatter: [['r', -8, -5, 18, 9, '#5b2e2a', 2], ['p', brass, 10, -5, 28, -9, 28, 7, 10, 4]], pistol: [['r', -3, -5, 18, 7, dark, 2], ['r', 14, -4, 6, 4, steel, 1]],
  long: [['r', -14, -4, 24, 6, '#3b3654', 2], ['r', 9, -3, 40, 3, '#f0c36a', 1], ['r', 0, -9, 10, 4, '#f0c36a', 1]], mortar: [['r', -6, -8, 14, 13, '#3d3a26', 3], ['r', 7, -9, 17, 14, '#8a9a5b', 3], ['r', 22, -10, 4, 16, brass, 1]], rotary: [['r', -14, -9, 24, 16, '#2f1c22', 4], ['r', 9, -8, 24, 3, steel, 0], ['r', 9, -3, 26, 3, steel, 0], ['r', 9, 2, 24, 3, steel, 0], ['r', 27, -9, 4, 16, brass, 1]],
};
export function shapes(c, list) {
  for (const s of list) {
    if (s[0] === 'r') { c.fillStyle = s[5]; c.beginPath(); c.roundRect(s[1], s[2], s[3], s[4], s[6] ?? 0); c.fill(); }
    else if (s[0] === 'c') { c.fillStyle = s[4]; c.beginPath(); c.arc(s[1], s[2], s[3], 0, TAU); c.fill(); }
    else if (s[0] === 'p') { c.fillStyle = s[1]; c.beginPath(); for (let i = 2; i < s.length; i += 2) c.lineTo(s[i], s[i + 1]); c.fill(); }
    else { c.strokeStyle = s[1]; c.lineWidth = s[2]; c.beginPath(); c.moveTo(s[3], s[4]); c.lineTo(s[5], s[6]); c.stroke(); }
  }
}
export function gun(c, id, x, y, ang, k = 1) { c.save(); c.translate(x, y); c.rotate(ang); c.scale(k, Math.cos(ang) < 0 ? -k : k); shapes(c, GUNS[id] ?? GUNS.rifle); c.restore(); }
/** Draws a weapon to fit a menu canvas. */
export function gunIcon(canvas, id) {
  const w = canvas.width, h = canvas.height, c = canvas.getContext('2d'); c.clearRect(0, 0, w, h);
  let x0 = 99, x1 = -99, y0 = 99, y1 = -99; const add = (x, y) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
  for (const s of GUNS[id]) { if (s[0] === 'r') { add(s[1], s[2]); add(s[1] + s[3], s[2] + s[4]); } else if (s[0] === 'c') { add(s[1] - s[3], s[2] - s[3]); add(s[1] + s[3], s[2] + s[3]); } else for (let i = s[0] === 'p' ? 2 : 3; i < s.length; i += 2) add(s[i], s[i + 1]); }
  const k = Math.min(w * 0.86 / (x1 - x0), h * 0.8 / (y1 - y0)); c.save(); c.translate(w / 2 - (x0 + x1) / 2 * k, h / 2 - (y0 + y1) / 2 * k); c.scale(k, k); shapes(c, GUNS[id]); c.restore();
}
const limb = (c, a, m, b, w, col, w2 = w) => { c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = w; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(m.x, m.y); c.stroke(); c.lineWidth = w2; c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(b.x, b.y); c.stroke(); };
const dot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
export function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }

/** A bell: mouth at the bottom, crown on top. */
export function bell(c, x, y, r, rot, body, trim, eye, open = 0) {
  c.save(); c.translate(x, y); c.rotate(rot);
  dot(c, 0, r * 0.95 + open, r * 0.24, trim);
  c.fillStyle = body; c.beginPath(); c.moveTo(-r, r * 0.8); c.bezierCurveTo(-r * 0.62, r * 0.4, -r * 0.78, -r * 0.9, 0, -r); c.bezierCurveTo(r * 0.78, -r * 0.9, r * 0.62, r * 0.4, r, r * 0.8); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(-r * 0.3, -r * 0.3, r * 0.13, r * 0.42, 0.2, 0, TAU); c.fill();
  c.fillStyle = trim; c.beginPath(); c.roundRect(-r * 1.05, r * 0.66, r * 2.1, r * 0.24, r * 0.1); c.fill(); c.beginPath(); c.roundRect(-r * 0.2, -r * 1.25, r * 0.4, r * 0.34, r * 0.1); c.fill();
  if (eye) { c.fillStyle = eye; c.beginPath(); c.roundRect(-r * 0.1, -r * 0.12, r * 0.72, r * 0.26, r * 0.13); c.fill(); }
  c.restore();
}
/** Juniper, or anything standing on two legs. */
export function hero(c, q, o) {
  const s = q.s, f = o.face, coat = '#1f7f7b', coatD = '#155b5c', trouser = '#40304a', boot = '#8a4a2e';
  limb(c, q.sh, q.elbows[1], q.fore, 6 * s, coatD, 5 * s);
  limb(c, q.hip, q.knees[1], q.feet[1], 7.5 * s, '#33263c', 6 * s); dot(c, q.feet[1].x + f * 2, q.feet[1].y - 3, 4.4 * s, '#6b3823');
  limb(c, q.hip, q.knees[0], q.feet[0], 7.5 * s, trouser, 6 * s); dot(c, q.feet[0].x + f * 2, q.feet[0].y - 3, 4.6 * s, boot);
  c.strokeStyle = coat; c.lineWidth = 13 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(q.hip.x, q.hip.y - 1); c.lineTo(q.neck.x, q.neck.y + 6 * s); c.stroke();
  c.strokeStyle = '#d9a441'; c.lineWidth = 2.6 * s; c.beginPath(); c.moveTo(q.hip.x - 6.5 * s, q.hip.y - 3 * s); c.lineTo(q.hip.x + 6.5 * s, q.hip.y - 3 * s); c.stroke();
  const h = q.head; // hood, face, goggles
  c.save(); c.translate(h.x, h.y); c.rotate(o.tilt ?? 0); c.scale(f * s, s);
  c.fillStyle = '#f6e3c2'; c.beginPath(); c.moveTo(-9, 8); c.bezierCurveTo(-13, -6, -6, -13, 1, -12); c.bezierCurveTo(9, -12, 10, -3, 7, 8); c.closePath(); c.fill();
  c.fillStyle = '#a9674a'; c.beginPath(); c.ellipse(4, 1, 5.4, 6.4, 0, 0, TAU); c.fill();
  c.fillStyle = '#d9a441'; c.beginPath(); c.roundRect(-3, -5, 13.5, 6.4, 3); c.fill(); c.fillStyle = o.lull ? '#c9f6ff' : '#ff8f5f'; c.beginPath(); c.roundRect(1.5, -3.8, 7.6, 4, 2); c.fill();
  c.restore();
  c.strokeStyle = '#ff6f4f'; c.lineWidth = 6 * s; c.beginPath(); c.moveTo(q.neck.x - 5 * s, q.neck.y + 1); c.lineTo(q.neck.x + 5 * s, q.neck.y + 2); c.stroke();
  if (o.gun) gun(c, o.gun, q.grip.x, q.grip.y, o.aim, s);
  limb(c, q.sh, q.elbows[0], q.grip, 6.5 * s, coat, 5.4 * s); dot(c, q.grip.x, q.grip.y, 3.3 * s, '#6b3823');
}
/** Kite-cloak: a strip of verlet points that opens into a sail while gliding. */
export function cloak(c, pts, glide, face) {
  c.fillStyle = '#ffb35c'; c.beginPath(); const n = pts.length;
  if (glide > 0.05) { const a = pts[0], w = 40 * glide, y = a.y - 26 * glide; c.moveTo(a.x, a.y); c.quadraticCurveTo(a.x - w, y - 6, a.x - w * 1.25, y + 16); c.quadraticCurveTo(a.x, y - 20, a.x + w * 1.25, y + 16); c.quadraticCurveTo(a.x + w, y - 6, a.x, a.y); c.fill(); c.strokeStyle = '#c8593f'; c.lineWidth = 2; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(a.x - w * 1.25, y + 16); c.moveTo(a.x, a.y); c.lineTo(a.x + w * 1.25, y + 16); c.moveTo(a.x, a.y); c.lineTo(a.x, y - 4); c.stroke(); if (glide > 0.6) return; }
  const L = [], R = []; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[Math.min(n - 1, i + 1)], o = pts[Math.max(0, i - 1)], a = Math.atan2(q.y - o.y, q.x - o.x) + Math.PI / 2, w = 3 + i * 2.3; L.push([p.x + Math.cos(a) * w, p.y + Math.sin(a) * w]); R.unshift([p.x - Math.cos(a) * w, p.y - Math.sin(a) * w]); }
  c.fillStyle = '#ffb35c'; c.beginPath(); for (const p of [...L, ...R]) c.lineTo(...p); c.fill();
  c.strokeStyle = '#c8593f'; c.lineWidth = 3; c.beginPath(); c.moveTo(...L[n - 1]); c.lineTo(...R[0]); c.stroke(); void face;
}
export function automaton(c, q, o) {
  const s = q.s, { body, trim } = o, d = shade(trim, -0.25), eye = o.eye;
  limb(c, q.sh, q.elbows[1], q.fore, 4.5 * s, d, 4 * s);
  limb(c, q.hip, q.knees[1], q.feet[1], 5 * s, d, 4.4 * s); dot(c, q.knees[1].x, q.knees[1].y, 3.2 * s, d);
  limb(c, q.hip, q.knees[0], q.feet[0], 5 * s, trim, 4.4 * s); dot(c, q.knees[0].x, q.knees[0].y, 3.4 * s, body);
  for (const t of q.feet) { c.fillStyle = trim; c.beginPath(); c.ellipse(t.x + o.face * 2 * s, t.y - 2 * s, 6 * s, 3 * s, 0, 0, TAU); c.fill(); }
  const a = Math.atan2(q.hip.y - q.neck.y, q.hip.x - q.neck.x) - Math.PI / 2, w = (o.type === 'bourdon' ? 14 : o.type === 'clapper' ? 11 : 9.5) * s, L = Math.hypot(q.hip.x - q.neck.x, q.hip.y - q.neck.y);
  c.save(); c.translate(q.neck.x, q.neck.y); c.rotate(a); c.fillStyle = shade(body, -0.14); c.beginPath(); c.moveTo(-w, 1); c.quadraticCurveTo(-w * 1.15, L * 0.55, -w * 0.55, L + 2 * s); c.lineTo(w * 0.55, L + 2 * s); c.quadraticCurveTo(w * 1.15, L * 0.55, w, 1); c.quadraticCurveTo(0, -4 * s, -w, 1); c.fill();
  c.strokeStyle = trim; c.lineWidth = 2.2 * s; c.beginPath(); c.moveTo(-w * 0.95, L * 0.45); c.quadraticCurveTo(0, L * 0.6, w * 0.95, L * 0.45); c.stroke(); c.fillStyle = eye ?? trim; c.beginPath(); c.arc(0, L * 0.25, 2.3 * s, 0, TAU); c.fill(); c.restore();
  if (o.headless) return;
  const r = (o.type === 'dome' ? 12.5 : o.type === 'knell' ? 8.5 : o.type === 'bourdon' ? 12 : 10.5) * s;
  c.save(); c.translate(q.head.x, q.head.y); c.scale(o.face, 1); bell(c, 0, 0, r, (o.tilt ?? 0) * o.face, body, trim, eye); c.restore();
  if (o.gun) gun(c, o.gun, q.grip.x, q.grip.y, o.aim, s * (o.type === 'bourdon' ? 0.95 : 1));
  limb(c, q.sh, q.elbows[0], q.grip, 5 * s, trim, 4.6 * s); dot(c, q.sh.x, q.sh.y, 5 * s, body); dot(c, q.grip.x, q.grip.y, 3 * s, body);
}
export { dot, limb, INK };
