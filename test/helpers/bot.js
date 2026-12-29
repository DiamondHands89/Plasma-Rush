// A crude player: walks toward the goal, jumps when blocked, shoots what it can see. Used headlessly by tests and for balancing.
import { World } from '../../public/js/sim/world.js';
export class Bot {
  constructor(world, rnd = Math.random) { this.w = world; this.r = rnd; this.stuck = 0; this.lx = 0; this.t = 0; }
  input() {
    const { w } = this, p = w.player; this.t++;
    const inp = { aim: { x: p.x + 200, y: p.y } }; if (p.dead) return inp;
    let foe = null, fd = 760; for (const e of w.enemies) { if (e.asleep) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < fd && w.level.los({ x: p.x, y: p.y - 16 }, e)) { foe = e; fd = d; } }
    if (foe) { const g = p.weapons[p.slot].w, tt = fd / (g.speed || 3000); inp.aim = { x: foe.x + foe.vx * tt, y: foe.y - (foe.def.ai === 'ground' ? foe.hh * 0.55 : 0) + foe.vy * tt * 0.5 }; inp.fire = true; inp.fireP = this.t % 5 === 0; }
    return Object.assign(inp, this.move(foe, fd));
  }
  move(foe, fd) {
    const p = this.w.player; let dir = foe && fd < 330 ? (Math.floor(this.t / 40) % 2 ? 1 : -1) : 0;
    const danger = this.w.shots.some(s => s.team === 1 && Math.hypot(s.x - p.x, s.y - p.y) < 120);
    if (danger && this.t % 14 === 0) this.jump = 14;
    if (this.jump > 0) this.jump--;
    return { right: dir > 0, left: dir < 0, jump: this.jump > 0, jumpP: this.jump === 13, dashP: danger && this.t % 50 === 0 };
  }
}
/** Plays with checkpoints: when the zone is calm the bot is carried to the next one, so this measures fights, not platforming. */
export function playMission(o, maxT = 420) {
  const events = {}; const w = new World({ ...o, emit: k => { events[k] = (events[k] ?? 0) + 1; } }); const bot = new Bot(w);
  const p = w.player; let zi = 0, calm = 0, zoneT = 0;
  const go = (x, y) => { p.x = x; p.y = y; p.vx = p.vy = 0; p.safe = { x, y }; };
  /** Move to a safe floor spot that can see the target. */
  const stand = e => {
    for (const dx of [-170, 170, -90, 90, -260, 260, -40, 40, 0]) for (const up of [20, -60, -140, -220]) {
      const x = e.x + dx, y0 = e.y - up; if (w.level.solidPx(x, y0)) continue;
      const y = w.level.floorBelow(x, y0) - 30, b = { x, y, hw: 11, hh: 28 };
      if (!w.level.hazard({ ...b, y: y + 6 }) && !w.level.solidPx(x, y - 26) && w.level.los({ x, y: y - 16 }, e)) return go(x, y);
    }
    go(e.x, e.y + 50);
  };
  for (let f = 0; f < maxT * 60 && w.state === 'play'; f++) {
    w.update(1 / 60, bot.input()); zoneT++;
    if (!Number.isFinite(p.x + p.y + p.hp)) throw new Error('player state broke');
    const z = w.level.zones[zi], left = w.enemies.filter(e => e.zone === zi && !e.dead && e !== w.boss); calm = left.length ? 0 : calm + 1;
    if (p.dead || z.locked) { if (z.locked && left.length && zoneT % 480 === 479) { const e = left[0]; e.x = Math.min(Math.max(p.x + 200, z.lockX0 + 40), z.lockX1 - 40); } continue; }
    if (left.length && zoneT % 150 === 149) stand(left[Math.floor(zoneT / 150) % left.length]);
    if (calm > 20 || zoneT > 60 * 90) {
      if (!z.cleared) { go((z.lockX0 + z.lockX1) / 2, w.level.floorBelow((z.lockX0 + z.lockX1) / 2, z.spawnY - 60) - 30); continue; }
      if (zi < w.level.zones.length - 1) { zi++; zoneT = 0; calm = 0; const n = w.level.zones[zi]; go(n.x0 + 30, n.spawnY - 30); }
      else if (w.done) go(w.exit.x, w.exit.y - 30);
      else { const e = w.enemies.find(q => !q.dead); if (e && zoneT % 150 === 149) stand(e); }
    }
  }
  return { w, events, res: w.result() };
}
