// Every weapon is data. `kind` picks the behaviour in sim/combat.js.
// dmg is per projectile, rof is shots per second, spread and angles are radians.
// `need` = missions cleared before it appears in the workshop. `sku` = sold in the shop for real money instead.
// mastery unlocks once all three tracks reach 3; `add` and `mul` change the base numbers.
const W = (id, name, cls, o) => ({ id, name, cls, kind: 'shot', count: 1, spread: 0.02, speed: 1300, auto: true, recoil: 3, shake: 1, r: 4, life: 1.1, tier: 1, need: 0, price: 0, color: '#ffd98a', snd: 'shot', ...o });
export const WEAPONS = [
  W('wick', 'Wick', 'Sidearm', { dmg: 13, rof: 5, mag: 14, reload: 0.9, desc: 'Lamp-lighter\'s pistol. Honest, quick, always yours.', mastery: { text: 'Rounds pass through one target', add: { pierce: 1 } } }),
  W('chatterbox', 'Chatterbox', 'Rapid', { dmg: 7.5, rof: 14, mag: 42, reload: 1.3, spread: 0.075, price: 350, need: 1, recoil: 2, snd: 'smg', desc: 'Never lets anyone else finish a sentence.', mastery: { text: '+35% rate of fire', mul: { rof: 1.35 } } }),
  W('doorknocker', 'Doorknocker', 'Scatter', { dmg: 9, count: 8, rof: 1.6, mag: 6, reload: 1.5, spread: 0.17, speed: 1150, life: 0.42, price: 500, need: 2, recoil: 12, shake: 5, auto: false, snd: 'shotgun', desc: 'Eight pellets. One question: anybody home?', mastery: { text: '+4 pellets', add: { count: 4 } } }),
  W('magpie', 'Magpie', 'Sidearm', { dmg: 44, rof: 2.4, mag: 6, reload: 1.2, speed: 1700, spread: 0.008, price: 650, need: 3, auto: false, recoil: 9, shake: 4, r: 5, crit: 0.5, snd: 'heavy', color: '#e8f1ff', desc: 'Heavy revolver with an eye for shiny heads.', mastery: { text: 'Head hits deal +50% more', add: { crit: 0.5 } } }),
  W('longline', 'Longline', 'Rifle', { dmg: 15, rof: 8, mag: 30, reload: 1.5, spread: 0.03, speed: 1600, price: 900, need: 4, tier: 1.4, snd: 'rifle', desc: 'Harbour patrol rifle. Steady at any distance.', mastery: { text: 'Rounds pass through one target', add: { pierce: 1 } } }),
  W('tidecutter', 'Tidecutter', 'Blade', { kind: 'melee', dmg: 48, rof: 2.8, mag: 0, reload: 0, reach: 92, price: 800, need: 4, tier: 1.3, color: '#9ff0e6', recoil: 0, shake: 2, snd: 'slash', desc: 'Salvaged keel-blade. Swats shots back where they came from.', mastery: { text: '+30% reach', mul: { reach: 1.3 } } }),
  W('potluck', 'Potluck', 'Explosive', { kind: 'grenade', dmg: 62, blast: 105, rof: 1.5, mag: 5, reload: 1.8, speed: 820, grav: 1100, bounce: 3, life: 1.6, r: 7, price: 1000, need: 5, tier: 1.5, auto: false, recoil: 7, shake: 3, color: '#ffb066', snd: 'thump', desc: 'Lobs bouncing canisters. Everyone gets some.', mastery: { text: '+35% blast radius', mul: { blast: 1.35 } } }),
  W('stitcher', 'Stitcher', 'Rapid', { dmg: 11, rof: 11, mag: 36, reload: 1.4, spread: 0.045, speed: 1150, grav: 260, pierce: 1, price: 1200, need: 6, tier: 1.5, color: '#d6e2ea', snd: 'nail', desc: 'Pneumatic rivet gun that sews two targets together.', mastery: { text: 'Pierces two more', add: { pierce: 2 } } }),
  W('coil', 'Static Coil', 'Storm', { kind: 'arc', dmg: 13, rof: 9, mag: 50, reload: 1.6, reach: 330, chain: 2, price: 1500, need: 7, tier: 1.7, color: '#a9c8ff', recoil: 1, snd: 'arc', desc: 'Lightning that hops to whoever is standing too close.', mastery: { text: 'Chains to two more targets', add: { chain: 2 } } }),
  W('twinwick', 'Twinwick', 'Sidearm', { dmg: 17, rof: 7.5, count: 2, parallel: 9, mag: 32, reload: 1.4, spread: 0.025, price: 1600, need: 8, tier: 1.6, snd: 'shot', desc: 'Two Wicks, one trigger, no regrets.', mastery: { text: 'A third barrel', add: { count: 1 } } }),
  W('furnace', 'Furnace', 'Storm', { kind: 'flame', dmg: 6, rof: 24, mag: 110, reload: 2, spread: 0.13, speed: 560, life: 0.5, r: 9, pierce: 9, burn: 9, price: 1800, need: 10, tier: 1.8, color: '#ff8a3d', recoil: 0.6, shake: 0.4, snd: 'flame', desc: 'Foundry torch. Targets keep burning after you leave.', mastery: { text: '+60% burn damage', mul: { burn: 1.6 } } }),
  W('needle', 'Needle', 'Precision', { dmg: 125, rof: 0.95, mag: 4, reload: 1.9, speed: 3200, spread: 0, pierce: 2, crit: 0.4, price: 2000, need: 11, tier: 1.9, auto: false, recoil: 15, shake: 7, r: 5, color: '#ffffff', snd: 'sniper', desc: 'Survey rifle. Measures exact distances, permanently.', mastery: { text: '+40% rate of fire', mul: { rof: 1.4 } } }),
  W('skipper', 'Skipper', 'Trick', { kind: 'disc', dmg: 34, rof: 3, mag: 12, reload: 1.4, speed: 900, bounce: 5, pierce: 3, life: 2.2, r: 9, price: 2200, need: 12, tier: 1.9, color: '#7fe3c4', snd: 'disc', desc: 'Throws razor discs that skip off every wall.', mastery: { text: '+4 bounces', add: { bounce: 4 } } }),
  W('avalanche', 'Avalanche', 'Scatter', { dmg: 9.5, count: 7, rof: 4.2, mag: 16, reload: 2, spread: 0.2, speed: 1150, life: 0.42, price: 2600, need: 13, tier: 2.1, recoil: 7, shake: 4, snd: 'shotgun', desc: 'Automatic scattergun for clearing drifts and hallways.', mastery: { text: '+3 pellets', add: { count: 3 } } }),
  W('frostline', 'Frostline', 'Storm', { kind: 'beam', dmg: 7, rof: 20, mag: 90, reload: 1.7, reach: 620, chill: 0.55, price: 2800, need: 15, tier: 2.1, color: '#bdf3ff', recoil: 0, shake: 0.3, snd: 'frost', desc: 'A line of winter. Slows whatever it touches.', mastery: { text: 'Beam passes through targets', add: { pierce: 9 } } }),
  W('kettle', 'Kettle', 'Explosive', { kind: 'rocket', dmg: 115, blast: 140, rof: 1.1, mag: 4, reload: 2.2, speed: 780, life: 2.4, r: 8, price: 3000, need: 16, tier: 2.3, auto: false, recoil: 13, shake: 6, color: '#ff9d5c', snd: 'rocket', desc: 'You will hear it whistle. So will they.', mastery: { text: '+30% blast radius', mul: { blast: 1.3 } } }),
  W('hornetbox', 'Hornet Box', 'Explosive', { kind: 'rocket', dmg: 26, blast: 60, count: 4, rof: 1.7, mag: 20, reload: 2.1, speed: 620, spread: 0.5, homing: 7, life: 2.2, r: 5, price: 3400, need: 18, tier: 2.4, recoil: 5, shake: 3, color: '#ffd35c', snd: 'swarm', desc: 'Opens the lid. Hornets do the rest.', mastery: { text: '+2 hornets per shot', add: { count: 2 } } }),
  W('sunlance', 'Sunlance', 'Precision', { kind: 'lance', dmg: 150, rof: 1.25, mag: 5, reload: 2, reach: 1400, pierce: 99, charge: 0.28, price: 4000, need: 20, tier: 2.7, auto: false, recoil: 14, shake: 8, color: '#fff1a8', snd: 'lance', desc: 'Bottled daylight. Goes through everything in the row.', mastery: { text: '+35% damage', mul: { dmg: 1.35 } } }),
  W('undertow', 'Undertow', 'Trick', { kind: 'well', dmg: 16, rof: 0.8, mag: 3, reload: 2.2, speed: 640, life: 1.1, r: 10, blast: 190, wellT: 2.4, price: 4500, need: 21, tier: 2.8, auto: false, recoil: 8, shake: 3, color: '#b79bff', snd: 'well', desc: 'Opens a hungry little tide and drags the room into it.', mastery: { text: 'Well lasts 40% longer', mul: { wellT: 1.4 } } }),
  // Shop exclusives: unusual to use, tuned level with late workshop weapons rather than above them.
  W('ruler', 'Gilded Rule', 'Shop exclusive', { dmg: 38, rof: 3.4, mag: 10, reload: 1.5, speed: 1600, seek: 3, spread: 0.01, tier: 1.8, sku: 'w_ruler', auto: false, recoil: 7, shake: 3, r: 5, crit: 0.25, color: '#ffe07a', snd: 'heavy', desc: 'Lever-action. Each round glances off a target toward the next one.', mastery: { text: 'Glances twice more', add: { seek: 2 } } }),
  W('cranes', 'Paper Cranes', 'Shop exclusive', { kind: 'crane', dmg: 24, count: 3, rof: 2.4, mag: 18, reload: 1.7, speed: 520, spread: 1.1, homing: 9, life: 3, r: 8, tier: 1.8, sku: 'w_cranes', recoil: 2, color: '#fff6e6', snd: 'crane', desc: 'Folded birds that find their own way to trouble.', mastery: { text: '+1 crane per fold', add: { count: 1 } } }),
  W('comet', 'Comet Leash', 'Shop exclusive', { kind: 'comet', dmg: 22, rof: 1.2, mag: 4, reload: 1.8, speed: 760, life: 3.2, r: 16, blast: 110, pierce: 99, tier: 1.9, sku: 'w_comet', auto: false, recoil: 6, shake: 3, color: '#ff9ecb', snd: 'comet', desc: 'Fires a small comet that follows your cursor until it bursts.', mastery: { text: 'Comet flies 40% longer', mul: { life: 1.4 } } }),
  W('thunderhead', 'Thunderhead', 'Shop exclusive', { kind: 'cloud', dmg: 30, rof: 0.7, mag: 2, reload: 2.4, speed: 520, life: 5, r: 14, reach: 380, tier: 2, sku: 'w_thunderhead', auto: false, recoil: 5, shake: 3, color: '#c9d4ff', snd: 'well', desc: 'Releases a grumpy pocket storm that strikes on its own.', mastery: { text: 'Storm lasts 40% longer', mul: { life: 1.4 } } }),
  W('aurora', 'Aurora Harp', 'Shop exclusive', { kind: 'harp', dmg: 6, count: 5, rof: 16, mag: 80, reload: 1.9, reach: 520, spread: 0.34, tier: 2, sku: 'w_aurora', recoil: 0, shake: 0.3, color: '#9dffd8', snd: 'harp', desc: 'Five strings of light that narrow the longer you play.', mastery: { text: '+2 strings', add: { count: 2 } } }),
];
export const WEAPON = Object.fromEntries(WEAPONS.map(w => [w.id, w]));
export const TRACKS = [
  { id: 'power', name: 'Power', per: '+12% damage' },
  { id: 'action', name: 'Action', per: '+6% rate, faster reload' },
  { id: 'reserve', name: 'Reserve', per: '+15% magazine' },
];
export const MAX_TRACK = 5;
export const masteryReady = up => TRACKS.every(t => (up[t.id] ?? 0) >= 3);
export function weaponStats(id, up = {}) {
  const w = { pierce: 0, bounce: 0, grav: 0, crit: 0, ...WEAPON[id] };
  if (up.mastery && w.mastery) {
    for (const [k, v] of Object.entries(w.mastery.add ?? {})) w[k] = (w[k] ?? 0) + v;
    for (const [k, v] of Object.entries(w.mastery.mul ?? {})) w[k] *= v;
  }
  const p = up.power ?? 0, a = up.action ?? 0, m = up.reserve ?? 0;
  w.dmg *= 1 + 0.12 * p; if (w.burn) w.burn *= 1 + 0.12 * p;
  w.rof *= 1 + 0.06 * a; w.reload *= 1 - 0.07 * a; w.mag = Math.round(w.mag * (1 + 0.15 * m));
  // Blades have no magazine, so Reserve buys reach instead.
  if (w.kind === 'melee') w.reach *= 1 + 0.06 * m;
  return w;
}
export const trackCost = (id, level) => Math.round(WEAPON[id].tier * (70 + 60 * Math.pow(level, 1.5)) / 10) * 10;
export const masteryCost = id => Math.round(WEAPON[id].tier * 60) * 10;

export const STATS = [
  { id: 'vitality', name: 'Vitality', per: '+15 health', desc: 'Take more before you go down.' },
  { id: 'plating', name: 'Lining', per: '−6% damage taken', desc: 'Ceramic plates sewn into the coat.' },
  { id: 'capacity', name: 'Lungs', per: '+20 gale', desc: 'A deeper reserve for dashes and Lull.' },
  { id: 'recharge', name: 'Second Wind', per: '+22% gale recovery', desc: 'Gale comes back sooner.' },
  { id: 'stride', name: 'Stride', per: '+4% speed', desc: 'Run faster, clear wider gaps.' },
  { id: 'steady', name: 'Steady Hands', per: '−14% spread, +4% head damage', desc: 'Tighter grouping, meaner accuracy.' },
  { id: 'mender', name: 'Mender', per: '+1.6 health/s out of danger', desc: 'Heals after four quiet seconds.' },
  { id: 'scavenger', name: 'Scavenger', per: '+10% cinders', desc: 'A better eye for salvage.' },
];
export const MAX_STAT = 6;
export const statCost = level => Math.round((120 + 95 * Math.pow(level, 1.55)) / 10) * 10;
export function playerStats(s = {}) {
  const v = id => s[id] ?? 0;
  return {
    hp: 100 + 15 * v('vitality'), resist: 1 - 0.06 * v('plating'), gale: 100 + 20 * v('capacity'), regen: 16 * (1 + 0.22 * v('recharge')),
    speed: 290 * (1 + 0.04 * v('stride')), spread: 1 - 0.14 * v('steady'), crit: 0.04 * v('steady'), mend: 1.6 * v('mender'), scav: 1 + 0.1 * v('scavenger'),
  };
}
