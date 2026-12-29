import { GAME, STEP } from './config.js';
import { account } from './account.js';
import { ENDLESS, MISSIONS } from './data/campaign.js';
import { fresh, loadSave, merge, writeSave } from './save.js';
import { World } from './sim/world.js';
import { UI } from './ui.js';
import { audio } from './view/audio.js';
import { Fx } from './view/fx.js';
import { Input } from './view/input.js';
import { Renderer } from './view/render.js';

const canvas = document.getElementById('game'), touch = document.getElementById('touch');
const game = {
  save: loadSave(), mode: 'menu', world: null, acc: 0,
  begin(mission, loadout, extra = {}) {
    this.fx = new Fx(this.save.settings); this.args = [mission, loadout, extra];
    this.world = new World({ mission, difficulty: this.save.difficulty, stats: this.save.stats, ups: this.save.ups, loadout, emit: (k, d) => this.fx.on(k, d) });
    this.fx.world = this.world; ren.begin(this.world); audio.act = mission.act; this.acc = 0;
  },
  start(m) { this.run(m, this.loadout()); }, startStorm(act) { this.run(ENDLESS(act), this.loadout()); },
  range(id) { this.run({ id: 'range', act: 0, name: 'Practice range', goal: 'reach', chunks: ['start', 'arenaSmall', 'end'], roster: { L: ['toller'], M: ['clapper'], F: ['ting'] }, seed: 3, par: 0, pay: 0, brief: [], outro: '' }, [id]); },
  loadout() { const l = this.save.loadout.filter(id => ui.owns(id)); return l.length ? l : ['wick']; },
  run(m, loadout) { this.begin(m, loadout); this.mode = 'play'; ui.hide(); input.clear(); input.on = true; document.body.classList.add('playing'); this.touchUi(); audio.playing = true; this.fx.say(m.name, m.endless || m.id === 'range' ? '' : `Mission ${m.id + 1}`); },
  touchUi() { touch.hidden = !(this.mode === 'play' && (input.touch || matchMedia('(pointer: coarse)').matches)); if (!touch.hidden) input.touch = true; },
  stop() { input.on = false; document.body.classList.remove('playing'); touch.hidden = true; },
  pause() { if (this.mode !== 'play' || this.world.state !== 'play') return; this.mode = 'pause'; this.stop(); ui.pause(); },
  resume() { this.mode = 'play'; ui.hide(); input.clear(); input.on = true; document.body.classList.add('playing'); this.touchUi(); },
  restart() { this.run(this.args[0], this.args[1]); },
  leave() { const m = this.args[0], kept = m.id === 'range' ? 0 : Math.round(this.world.earned / 2); this.save.earned += kept; this.persist(); this.toMenu(m.id === 'range' ? ui.tab : 'campaign'); if (kept) ui.toast(`You kept ${kept} cinders, half of what you found`); },
  toMenu(tab) { this.mode = 'menu'; this.stop(); this.bg = null; ui.go(tab); this.backdrop(ui.act ?? 0); },
  /** The menus sit over a live, empty scene from the current act. */
  backdrop(act) { if (this.mode === 'play' || this.bg === act) return; this.mode = 'menu'; this.bg = act; this.begin({ id: 'bg', act, name: '', goal: 'reach', chunks: ['start', 'flats', 'stairsUp', 'end'], roster: {}, seed: act + 3, par: 0, pay: 0 }, this.loadout().slice(0, 1)); const p = this.world.player, L = this.world.level; p.x = 27 * 40; p.y = L.floorBelow(p.x, p.y - 200) - 30; p.inv = 0; this.world.signs = []; this.world.radio = []; ren.begin(this.world); audio.heat = 0; },
  finish() {
    const m = this.args[0], r = this.world.result(); this.mode = 'done'; this.stop(); if (m.id === 'range') return this.toMenu(ui.tab);
    const lines = [['Cinders collected', r.earned]]; let total = r.earned;
    if (m.endless) { const v = Math.round(r.holdT * 3); lines.push(['Time bonus', v]); total += v; this.save.storm[m.act] = Math.max(this.save.storm[m.act] ?? 0, Math.floor(r.holdT)); }
    else { const old = this.save.stars[m.id], v = Math.round(m.pay * (old ? 0.4 : 1)); lines.push([old ? 'Replay pay' : 'First clear', v]); total += v; const add = r.stars.filter((s, i) => s && !old?.[i]).length * (80 + 30 * m.act); if (add) { lines.push(['New stars', add]); total += add; } this.save.stars[m.id] = r.stars.map((s, i) => s || !!old?.[i]); }
    this.save.earned += total; this.persist(true); this.bg = null; ui.result(r, { lines, total }, m);
  },
  persist(cloud) { writeSave(this.save); clearTimeout(this.pt); this.pt = setTimeout(() => account.pushSave(this.save), cloud ? 0 : 1500); },
  applySettings() { const s = this.save.settings; audio.vol = { sfx: s.sfx, music: s.music }; audio.setVol(); if (this.fx) this.fx.o = s; },
  async syncDown(force) { const s = await account.pullSave(); if (s && (force || s.updated > this.save.updated)) { this.save = merge(s); writeSave(this.save); this.applySettings(); return true; } return false; },
  wipe() { const s = this.save.settings; this.save = fresh(); this.save.settings = s; this.persist(true); this.bg = null; this.backdrop(0); },
};
const ren = new Renderer(canvas), input = new Input(canvas, ren), ui = new UI(game);
input.onPause = () => game.pause();
addEventListener('resize', () => { ren.resize(); game.touchUi(); });
addEventListener('pointerdown', () => audio.unlock()); addEventListener('keydown', e => { audio.unlock(); if (e.key === 'Escape') { if (game.mode === 'play') game.pause(); else if (game.mode === 'pause') game.resume(); } });
addEventListener('blur', () => game.pause()); document.addEventListener('visibilitychange', () => { if (document.hidden) game.pause(); });

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000); last = now; const W = game.world; if (!W) return;
  if (game.mode === 'play') {
    game.acc += dt; let n = 0;
    while (game.acc >= STEP && n < 5) { W.update(STEP, input.read(W.player)); game.acc -= STEP; n++; } if (n === 5) game.acc = 0;
    audio.heat += ((W.boss && !W.boss.asleep && !W.boss.dead ? 1 : W.enemies.some(e => e.alert && !e.dead) ? 0.75 : 0) - audio.heat) * 0.02;
    if (W.state === 'won' && W.endT > (W.mission.endless ? 0.4 : 1.4)) game.finish();
  } else if (game.mode === 'menu') { const t = now / 1000, p = W.player; W.update(dt, { aim: { x: p.x + 300, y: p.y - 40 + Math.sin(t * 0.5) * 40 } }); audio.heat = 0; }
  if (game.mode !== 'pause') game.fx.update(dt * (W.lull ? 0.5 : 1), W);
  ren.draw(W, game.fx, game.mode === 'pause' ? 0 : dt, { noHud: game.mode === 'menu' || game.mode === 'done', touch: !touch.hidden, mouse: game.mode === 'play' && !input.touch ? { x: input.mouse.x / ren.px, y: input.mouse.y / ren.px } : null });
}
async function boot() {
  document.title = GAME.title; game.applySettings(); game.backdrop(MISSIONS[Math.min(ui.cleared, 24)].act); ui.title(); requestAnimationFrame(frame);
  const q = new URLSearchParams(location.search), was = +(q.get('orders') ?? -1);
  await account.init(); await game.syncDown();
  if (q.has('purchase')) {
    history.replaceState(null, '', location.pathname); ui.go('shop');
    if (q.get('purchase') === 'done') { ui.toast('Checking your payment…'); const ok = await account.settle(was).catch(() => false); if (ok) ui.granted(q.get('sku')); else ui.dialog('<h2>Your payment is still processing</h2><p>Some payments take a few minutes to confirm. Your purchase will appear here by itself once they do.</p><button class="btn" data-do="close">Close</button>'); }
    else ui.toast('Checkout cancelled. Nothing was charged.');
  } else if (ui.view === 'title') ui.title(); else if (ui.view === 'menu') ui.render();
}
boot();
if (/^(localhost|127\.)/.test(location.hostname)) window.__game = { game, ren, ui, input, account }; // handle for browser tests
