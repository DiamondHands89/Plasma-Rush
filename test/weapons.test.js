import test from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS, ENDLESS } from '../public/js/data/campaign.js';
import { WEAPONS } from '../public/js/data/weapons.js';
import { World } from '../public/js/sim/world.js';

test('every weapon can defeat a target', () => {
  for (const def of WEAPONS) {
    const w = new World({ mission: { ...MISSIONS[0], chunks: ['start', 'bossA', 'end'], roster: {}, boss: 'harbormaster', goal: 'reach', radio: [], signs: [] }, loadout: [def.id], ups: {}, stats: {} });
    const p = w.player, reach = def.kind === 'melee' ? 60 : def.life < 0.6 && def.kind !== 'cloud' ? 160 : 260;
    const e = w.spawn('toller', p.x + reach, w.level.floorBelow(p.x + reach, p.y - 60), { alert: false }); e.def = { ...e.def, ai: 'static' };
    let f = 0; for (; f < 60 * 14 && !e.dead; f++) w.update(1 / 60, { aim: { x: e.x, y: e.y - 14 }, fire: true, fireP: f % 6 === 0 });
    assert.ok(e.dead, `${def.name} did not finish a Toller in 14s (hp ${e.hp})`);
    if (process.env.V) console.log(def.name.padEnd(14), (f / 60).toFixed(2) + 's');
  }
});
test('stormwatch keeps escalating and ends on defeat', () => {
  const w = new World({ mission: ENDLESS(0), loadout: ['wick'], stats: {}, ups: {} }); const z = w.level.zones[1];
  Object.assign(w.player, { x: (z.lockX0 + z.lockX1) / 2 }); w.player.y = w.level.floorBelow(w.player.x, z.spawnY - 60) - 30;
  for (let f = 0; f < 60 * 300 && w.state === 'play'; f++) w.update(1 / 60, { aim: { x: 0, y: 0 } });
  assert.equal(w.state, 'won'); assert.ok(w.result().holdT > 3);
});
