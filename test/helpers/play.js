import test from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS } from '../../public/js/data/campaign.js';
import { WEAPONS, STATS } from '../../public/js/data/weapons.js';
import { playMission } from './bot.js';

// Rough stand-in for what a player owns by each act.
export const kit = act => ({ loadout: [['wick'], ['wick', 'longline'], ['longline', 'potluck'], ['avalanche', 'longline'], ['avalanche', 'frostline']][act].slice(-1),
  stats: Object.fromEntries(STATS.map(s => [s.id, Math.min(6, act + 1)])), ups: Object.fromEntries(WEAPONS.map(w => [w.id, { power: act + 1, action: act, reserve: act }])) });

/** One file per act, so node runs them side by side. */
export const playAct = act => { for (const m of MISSIONS.filter(q => q.act === act)) test(`mission ${m.id + 1} "${m.name}" objective completes`, () => {
  const { w, res } = playMission({ mission: m, difficulty: 'breeze', ...kit(m.act) });
  assert.equal(w.state, 'won', `ended in zone ${w.zone}, ${w.foes()} foes left, done=${w.done}, deaths=${res.deaths}`);
  if (process.env.V) console.log(m.id + 1, m.goal, `t=${Math.round(res.time)} par=${m.par} deaths=${res.deaths} kills=${res.kills} cinders=${res.earned} pay=${m.pay}`);
}); };
