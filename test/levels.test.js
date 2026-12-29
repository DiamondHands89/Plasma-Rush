// Proves every mission can be crossed from start to exit using the real movement code.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS } from '../public/js/data/campaign.js';
import { CHUNKS } from '../public/js/data/chunks.js';
import { Level } from '../public/js/sim/level.js';
import { makePlayer, movePlayer } from '../public/js/sim/player.js';
import { playerStats } from '../public/js/data/weapons.js';

const stats = playerStats({});
const ACTIONS = [[1, 0, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1], [-1, 0, 0], [-1, 1, 1], [-1, 1, 0], [0, 1, 0], [0, 0, 0]];
const KEYS = ['x', 'y', 'vx', 'vy', 'ground', 'jumps', 'coyote', 'buffer', 'dropT', 'onOneway'];

/** Greedy-ish search over real physics. No dashes and no upgrades, so real players always have slack. */
export function crossable(level, from, goal, limit = 160000) {
  const p = makePlayer(from.x, from.y, stats);
  const snap = () => Object.fromEntries(KEYS.map(k => [k, p[k]]));
  const buckets = new Map(); let min = 0, count = 0;
  const cost = () => Math.max(0, Math.floor((Math.abs(goal.x - p.x) + Math.abs(goal.y - p.y) * 0.4) / 20));
  const push = (s, c) => { if (!buckets.has(c)) buckets.set(c, []); buckets.get(c).push(s); if (c < min) min = c; };
  min = cost(); push(snap(), min);
  const seen = new Set(); let best = p.x;
  while (buckets.size && count < limit) {
    while (!buckets.has(min)) min++;
    const list = buckets.get(min), s = list.pop(); if (!list.length) buckets.delete(min);
    for (const [dir, jump, press] of ACTIONS) {
      Object.assign(p, s); count++;
      let dead = false;
      for (let i = 0; i < 8 && !dead; i++) {
        movePlayer(level, p, { left: dir < 0, right: dir > 0, jump: !!jump, jumpP: press && i === 0 }, 1 / 60);
        if (level.hazard(p)) dead = true;
        if (Math.abs(p.x - goal.x) < 30 && Math.abs(p.y - goal.y) < 60) return { ok: true, count };
      }
      if (dead) continue;
      best = Math.max(best, p.x);
      const key = `${Math.round(p.x / 14)},${Math.round(p.y / 14)},${Math.round(p.vy / 220)},${p.jumps},${p.ground ? 1 : 0}`;
      if (seen.has(key)) continue; seen.add(key); push(snap(), cost());
    }
  }
  return { ok: false, count, best };
}

for (const m of MISSIONS) test(`mission ${m.id + 1} "${m.name}" can be crossed`, () => {
  const L = new Level(m);
  const start = L.items.find(i => i.t === 'P');
  // Each chunk is its own leg, so a failure names the chunk at fault.
  let at = { x: start.x, y: start.y };
  for (const z of L.zones.slice(1)) {
    const goal = { x: z.x0 + 20, y: z.spawnY - 28 };
    const r = crossable(L, at, goal);
    assert.ok(r.ok, `stuck before ${z.name} (after ${L.zones[z.i - 1].name}), got to ${((r.best - z.x0) / 40).toFixed(1)} tiles from it`);
    at = { x: goal.x, y: z.spawnY };
  }
});

test('every pickup, relay and spawn stands in open space on a floor', () => {
  for (const [name] of Object.entries(CHUNKS)) for (const n of [name, '~' + name]) {
    const L = new Level({ chunks: ['start', n, 'end'], roster: { L: ['toller'], M: ['dome'], H: ['bourdon'], F: ['ting'], T: ['yoke'], K: ['knell'] } });
    for (const it of L.items) {
      const tx = Math.floor(it.x / 40), ty = it.y / 40;
      const air = it.enemy === 'ting' || it.t === 'BOSS' || it.t === '*'; // caches may hang over a jump
      assert.ok(!L.solid(tx, ty - 1), `${n}: ${it.t} ${it.enemy ?? ''} at ${it.x / 40 - 16},${it.h} is inside a wall`);
      if (it.ceiling) assert.ok(L.solid(tx, ty - 2), `${n}: turret at h${it.h} has no ceiling`);
      else if (!air) assert.ok(L.solid(tx, ty) || L.get(tx, ty) === 2, `${n}: ${it.t} at ${it.x / 40 - 16},h${it.h} floats`);
    }
  }
});

test('every cache, relay and health pickup is reachable', () => {
  for (const [name] of Object.entries(CHUNKS)) {
    if (['start', 'end'].includes(name)) continue;
    const L = new Level({ chunks: ['start', name, 'end'], roster: {} });
    const s = L.items.find(i => i.t === 'P');
    for (const it of L.items.filter(i => '*R+'.includes(i.t))) {
      const r = crossable(L, s, { x: it.x, y: it.y - 28 });
      assert.ok(r.ok, `${name}: ${it.t} at x${it.x / 40 - 16.5} h${it.h} unreachable`);
    }
  }
});
