import { TILE } from '../config.js';
import { CHUNKS } from '../data/chunks.js';
import { rng, pick } from './math.js';

export const T = { EMPTY: 0, SOLID: 1, ONEWAY: 2, SPIKES: 3, LIQUID: 4, GATE: 5, VENT: 6 };
const KIND = { solid: T.SOLID, oneway: T.ONEWAY, spikes: T.SPIKES, liquid: T.LIQUID };

function getChunk(name) {
  const mirror = name[0] === '~';
  const key = mirror ? name.slice(1) : name;
  if (!CHUNKS[key]) throw new Error('Unknown chunk ' + key);
  const c = CHUNKS[key](); c.name = name;
  if (mirror) {
    const f = x => c.w - 1 - x;
    c.g.reverse(); c.roofs.reverse();
    c.cells = c.cells.map(([x, h, k]) => [f(x), h, k]);
    c.items = c.items.map(i => ({ ...i, x: f(i.x) }));
    c.vents = c.vents.map(([x, w, h, r]) => [c.w - x - w, w, h, r]);
    if (c.gate) c.gate = [f(c.gate[1]), f(c.gate[0])];
  }
  return c;
}

export class Level {
  constructor(mission) {
    const r = rng(mission.seed ?? 7);
    const parts = mission.chunks.map(getChunk);
    let elev = 0, x = 0, lo = 0, hi = 0;
    for (const c of parts) {
      c.x0 = x; c.base = elev - c.g[0];
      for (let i = 0; i < c.w; i++) {
        lo = Math.min(lo, c.g[i] + c.base); hi = Math.max(hi, c.g[i] + c.base, (c.roofs[i] ?? 0) + c.base);
      }
      for (const [, h] of c.cells) hi = Math.max(hi, h + c.base + 1);
      elev = c.base + c.g[c.w - 1]; x += c.w;
    }
    this.w = x; this.h = hi - lo + 5 + 13; this.top = hi + 13;
    this.tiles = new Uint8Array(this.w * this.h);
    this.indoor = new Uint8Array(this.w * this.h);
    this.pw = this.w * TILE; this.ph = this.h * TILE;
    this.items = []; this.vents = []; this.zones = [];
    this.gateOpen = [];
    this.gateId = new Int16Array(this.w * this.h).fill(-1);
    parts.forEach((c, ci) => {
      const row = h => this.top - (h + c.base) - 1; // row of the tile occupying [h, h+1)
      const zone = { i: ci, name: c.name, x0: c.x0 * TILE, x1: (c.x0 + c.w) * TILE, gates: [], hold: null, spawnY: this.top * TILE - (c.base + c.g[0]) * TILE };
      for (let i = 0; i < c.w; i++) {
        for (let y = row(c.g[i] - 1); y < this.h; y++) this.set(c.x0 + i, y, T.SOLID);
        if (c.roofs[i] != null) {
          for (let y = row(c.roofs[i]); y >= 0; y--) this.set(c.x0 + i, y, T.SOLID);
          for (let y = row(c.roofs[i]) + 1; y <= row(c.g[i]); y++) this.indoor[y * this.w + c.x0 + i] = 1;
        }
      }
      for (const [cx, h, k] of c.cells) this.set(c.x0 + cx, row(h), KIND[k]);
      for (const [vx, vw, h, rise] of c.vents) {
        for (let i = 0; i < vw; i++) this.set(c.x0 + vx + i, row(h - 1), T.VENT);
        this.vents.push({ x0: (c.x0 + vx) * TILE, x1: (c.x0 + vx + vw) * TILE, y1: row(h - 1) * TILE, y0: (row(h - 1) - rise) * TILE });
      }
      if (c.gate) for (const gx of c.gate) {
        const id = this.gateOpen.length; this.gateOpen.push(true); zone.gates.push(id);
        for (let y = row(c.g[gx]); y >= 0 && this.get(c.x0 + gx, y) === T.EMPTY; y--) { this.set(c.x0 + gx, y, T.GATE); this.gateId[y * this.w + c.x0 + gx] = id; }
      }
      if (c.holdPoints) zone.hold = c.holdPoints.map(([hx, h]) => ({ x: (c.x0 + hx + 0.5) * TILE, y: row(h - 1) * TILE }));
      if (c.gate) { zone.lockX0 = (c.x0 + c.gate[0] + 1) * TILE; zone.lockX1 = (c.x0 + c.gate[1]) * TILE; }
      const roster = mission.roster ?? {};
      for (const it of c.items) {
        const o = { ...it, zone: ci, x: (c.x0 + it.x + 0.5) * TILE, y: row(it.h - 1) * TILE };
        if ('LMHFTK'.includes(it.t)) { const list = roster[it.t]; if (!list?.length) continue; o.enemy = pick(list, r); o.t = 'enemy'; o.ceiling = it.t === 'T'; }
        this.items.push(o);
      }
      this.zones.push(zone);
    });
    if (mission.signs) mission.signs.forEach(([zi, dx, text, touch]) => { const z = this.zones[zi]; this.items.push({ t: 'sign', x: z.x0 + dx * TILE, y: this.floorBelow(z.x0 + dx * TILE, z.spawnY - 3 * TILE), text, touch }); });
  }
  set(x, y, v) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.tiles[y * this.w + x] = v; }
  get(x, y) { if (x < 0 || x >= this.w || y >= this.h) return T.SOLID; if (y < 0) return T.EMPTY; return this.tiles[y * this.w + x]; }
  solid(x, y) {
    const t = this.get(x, y);
    return t === T.SOLID || t === T.VENT || (t === T.GATE && !this.gateOpen[this.gateId[y * this.w + x]]);
  }
  solidPx(x, y) { return this.solid(Math.floor(x / TILE), Math.floor(y / TILE)); }
  floorBelow(px, py) {
    const tx = Math.floor(px / TILE);
    for (let ty = Math.max(0, Math.floor(py / TILE)); ty < this.h; ty++) if (this.solid(tx, ty)) return ty * TILE;
    return this.ph;
  }
  /** Distance along the ray to the first solid tile, capped at max. */
  ray(x, y, ang, max) {
    if (!Number.isFinite(x + y + ang + max)) return 0;
    const dx = Math.cos(ang), dy = Math.sin(ang);
    let tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if (this.solid(tx, ty)) return 0;
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
    const ix = dx ? Math.abs(TILE / dx) : Infinity, iy = dy ? Math.abs(TILE / dy) : Infinity;
    let mx = dx ? ((dx > 0 ? (tx + 1) * TILE - x : x - tx * TILE) / Math.abs(dx)) : Infinity;
    let my = dy ? ((dy > 0 ? (ty + 1) * TILE - y : y - ty * TILE) / Math.abs(dy)) : Infinity;
    for (;;) {
      let d; if (mx < my) { d = mx; mx += ix; tx += sx; } else { d = my; my += iy; ty += sy; }
      if (d >= max) return max;
      if (this.solid(tx, ty)) return d;
    }
  }
  los(a, b) { const d = Math.hypot(b.x - a.x, b.y - a.y); return this.ray(a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), d) >= d - 1; }
  /** Moves an AABB body {x,y,vx,vy,hw,hh}, resolving tiles. Sets ground/wall/ceil flags. */
  move(b, dt) {
    b.wall = 0; b.ceil = false; const wasGround = b.ground; b.ground = false;
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(b.vx), Math.abs(b.vy)) * dt / (TILE * 0.45)));
    const h = dt / n, e = 0.01;
    for (let i = 0; i < n; i++) {
      if (b.vx) {
        b.x += b.vx * h;
        const s = Math.sign(b.vx), tx = Math.floor((b.x + s * b.hw) / TILE);
        for (let ty = Math.floor((b.y - b.hh + e) / TILE); ty <= Math.floor((b.y + b.hh - e) / TILE); ty++)
          if (this.solid(tx, ty)) { b.x = s > 0 ? tx * TILE - b.hw - e : (tx + 1) * TILE + b.hw + e; b.vx = 0; b.wall = s; break; }
      }
      const prev = b.y + b.hh; b.y += b.vy * h;
      const x0 = Math.floor((b.x - b.hw + e) / TILE), x1 = Math.floor((b.x + b.hw - e) / TILE);
      if (b.vy >= 0) {
        const ty = Math.floor((b.y + b.hh) / TILE);
        for (let tx = x0; tx <= x1; tx++) {
          const one = this.get(tx, ty) === T.ONEWAY && !(b.dropT > 0) && prev <= ty * TILE + 1;
          if (this.solid(tx, ty) || one) { b.y = ty * TILE - b.hh; b.landV = wasGround ? 0 : b.vy; b.vy = 0; b.ground = true; b.onOneway = one && !this.solid(tx, ty); break; }
        }
      } else {
        const ty = Math.floor((b.y - b.hh) / TILE);
        for (let tx = x0; tx <= x1; tx++) if (this.solid(tx, ty)) { b.y = (ty + 1) * TILE + b.hh + e; b.vy = 0; b.ceil = true; break; }
      }
    }
  }
  /** Hazard tile touching the body, if any. */
  hazard(b) {
    const x0 = Math.floor((b.x - b.hw * 0.6) / TILE), x1 = Math.floor((b.x + b.hw * 0.6) / TILE);
    for (let ty = Math.floor((b.y - b.hh) / TILE); ty <= Math.floor((b.y + b.hh - 1) / TILE); ty++)
      for (let tx = x0; tx <= x1; tx++) {
        const t = this.get(tx, ty);
        if ((t === T.SPIKES || t === T.LIQUID) && b.y + b.hh > ty * TILE + 14) return t;
      }
    return 0;
  }
  updraft(b) { for (const v of this.vents) if (b.x > v.x0 && b.x < v.x1 && b.y > v.y0 && b.y < v.y1) return v; return null; }
}
