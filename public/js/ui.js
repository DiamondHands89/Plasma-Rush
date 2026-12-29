import { DIFFICULTY, GAME } from './config.js';
import { account } from './account.js';
import { CATALOG, SKU, price } from './data/catalog.js';
import { ACTS, GOAL_TEXT, MISSIONS, SPEAKER } from './data/campaign.js';
import { MAX_STAT, MAX_TRACK, STATS, TRACKS, WEAPON, WEAPONS, masteryCost, masteryReady, playerStats, statCost, trackCost, weaponStats } from './data/weapons.js';
import { audio } from './view/audio.js';
import { gunIcon } from './view/art.js';
import { face, fmt } from './view/render.js';

const $ = s => document.querySelector(s), num = n => Math.round(n).toLocaleString('en-US'), cin = n => `<span class="cost"><i class="cin"></i>${num(n)}</span>`;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const stars = a => `<span class="stars" aria-label="${(a ?? []).filter(Boolean).length} of 3 stars">${[0, 1, 2].map(i => `<i class="${a?.[i] ? 'on' : ''}"></i>`).join('')}</span>`;
const pips = (n, m) => `<span class="pips" aria-label="Level ${n} of ${m}">${Array.from({ length: m }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
const TABS = [['campaign', 'Campaign'], ['workshop', 'Workshop'], ['outfit', 'Outfit'], ['shop', 'Shop'], ['settings', 'Settings']];

export class UI {
  constructor(game) { this.g = game; this.tab = 'campaign'; this.weapon = 'wick';
    for (const root of [$('#ui'), $('#modal')]) root.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; audio.unlock(); audio.play('click'); this[b.dataset.do]?.(b.dataset.v, b); });
    $('#ui').addEventListener('input', e => { const k = e.target.dataset.set; if (!k) return; this.save.settings[k] = e.target.type === 'checkbox' ? e.target.checked : +e.target.value; this.g.applySettings(); this.g.persist(); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) this.close(); });
  }
  get save() { return this.g.save; }
  get cash() { return Math.max(0, Math.floor(this.save.earned + account.cinders - this.save.spent)); }
  get cleared() { return MISSIONS.filter(m => this.save.stars[m.id]).length; }
  owns(id) { return this.save.owned.includes(id) || account.weapons.includes(id); }
  open(i) { return i === 0 || !!this.save.stars[i - 1]; }
  toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('on'), 2600); }
  html(h) { $('#ui').innerHTML = h; this.paint($('#ui')); }
  paint(root) { for (const c of root.querySelectorAll('canvas[data-gun]')) gunIcon(c, c.dataset.gun); for (const c of root.querySelectorAll('canvas[data-face]')) face(c.getContext('2d'), c.dataset.face, 48, 48, 2); }
  gunCv(id, k = 1) { return `<canvas data-gun="${id}" width="${230 * k}" height="${120 * k}"></canvas>`; }
  hide() { $('#ui').innerHTML = ''; }
  dialog(h) { const m = $('#modal'); m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${h}</div>`; m.hidden = false; this.paint(m); m.querySelector('button')?.focus({ preventScroll: true }); }
  close() { $('#modal').hidden = true; $('#modal').innerHTML = ''; }

  title() { this.view = 'title'; const n = this.cleared; this.html(`<section class="title"><h1>${esc(GAME.title)}</h1><p>${esc(GAME.tagline)}</p><div class="row"><button class="btn go" data-do="play">${n ? `Continue: mission ${Math.min(n + 1, 25)}` : 'Start the campaign'}</button><button class="btn quiet" data-do="go" data-v="campaign">${n ? 'Mission map' : 'Look around first'}</button></div></section>`); }
  play() { const i = Math.min(this.cleared, MISSIONS.length - 1); if (!this.cleared) return this.g.start(MISSIONS[0]); this.act = MISSIONS[i].act; this.sel = i; this.go('campaign'); }
  go(tab) { this.tab = tab; this.render(); }
  render() {
    this.view = 'menu'; const old = $('#ui main'), top = old && this.lastTab === this.tab ? old.scrollTop : 0; this.lastTab = this.tab;
    this.html(`<header class="bar"><button class="name" data-do="title">${esc(GAME.title)}</button><nav aria-label="Main">${TABS.map(([k, n]) => `<button data-do="go" data-v="${k}" ${k === this.tab ? 'aria-current="page"' : ''}>${n}</button>`).join('')}</nav><span class="purse" title="Cinders"><i class="cin"></i>${num(this.cash)}</span></header><main><div class="wrap">${this[this.tab + 'Tab']()}</div></main>`); $('#ui main').scrollTop = top;
  }

  campaignTab() {
    const next = Math.min(this.cleared, 24); this.act ??= MISSIONS[next].act; if (this.sel == null || MISSIONS[this.sel].act !== this.act) this.sel = MISSIONS.find(m => m.act === this.act && !this.save.stars[m.id] && this.open(m.id))?.id ?? this.act * 5; this.g.backdrop(this.act);
    const a = ACTS[this.act], m = MISSIONS[this.sel], storm = !!this.save.stars[this.act * 5 + 3];
    return `<div class="acts">${ACTS.map((x, i) => `<button data-do="pickAct" data-v="${i}" aria-pressed="${i === this.act}" ${this.open(i * 5) ? '' : 'disabled'}>${x.name}</button>`).join('')}</div>
    <div class="split"><section class="sheet detail"><div><h2>${a.name}</h2><p>${a.blurb}</p></div><div class="missions">${MISSIONS.filter(q => q.act === this.act).map(q => `<button class="mission" data-do="pickMission" data-v="${q.id}" aria-pressed="${q.id === this.sel && !this.storm}" ${this.open(q.id) ? '' : 'disabled'}><b>${q.id + 1}</b><span>${q.name}<small>${{ reach: 'Reach the flare', relays: 'Destroy the relays', purge: 'Clear every automaton', hold: `Hold for ${q.holdTime} seconds`, boss: 'Boss' }[q.goal]}</small></span>${stars(this.save.stars[q.id])}</button>`).join('')}
      <button class="mission" data-do="pickStorm" aria-pressed="${!!this.storm}" ${storm ? '' : 'disabled'}><b>∞</b><span>Stormwatch<small>${storm ? `Survive as long as you can. Best ${fmt(this.save.storm[this.act] ?? 0)}` : `Opens after mission ${this.act * 5 + 4}`}</small></span></button></div></section>
    <section class="sheet detail">${this.storm ? `<h2>Stormwatch</h2><p>Endless waves that keep getting heavier. You keep every cinder you collect, plus three for each second you last.</p>` : `<h2>${m.name}</h2><div class="talk">${m.brief.map(([w, t]) => `<div><canvas data-face="${w}" width="96" height="96"></canvas><p><b>${SPEAKER[w]}</b>${esc(t)}</p></div>`).join('')}</div>
      <div class="facts"><div><small>Goal</small><b>${m.goal === 'boss' ? 'Defeat the boss' : GOAL_TEXT[m.goal]}</b></div><div><small>Par time</small><b>${fmt(m.par)}</b></div><div><small>${this.save.stars[m.id] ? 'Replay pay' : 'First clear'}</small><b>${cin(m.pay * (this.save.stars[m.id] ? 0.4 : 1))}</b></div></div>`}
      <div class="detail" style="gap:8px"><h3>Loadout</h3><div class="loadout">${[0, 1, 2, 3].map(i => { const id = this.save.loadout[i]; return id ? `<button class="slot" data-do="slot" data-v="${i}">${this.gunCv(id)}${WEAPON[id].name}</button>` : `<button class="slot empty" data-do="slot" data-v="${i}">Add a weapon</button>`; }).join('')}</div></div>
      <div class="row"><span class="seg" role="group" aria-label="Difficulty">${Object.entries(DIFFICULTY).map(([k, d]) => `<button data-do="diff" data-v="${k}" aria-pressed="${k === this.save.difficulty}" title="${d.note}">${d.name}</button>`).join('')}</span><button class="btn go" style="flex:1" data-do="launch">Set out</button></div></section></div>`;
  }
  pickAct(v) { this.act = +v; this.sel = null; this.storm = false; this.render(); } pickMission(v) { this.sel = +v; this.storm = false; this.render(); } pickStorm() { this.storm = true; this.render(); } diff(v) { this.save.difficulty = v; this.g.persist(); this.render(); }
  launch() { this.storm ? this.g.startStorm(this.act) : this.g.start(MISSIONS[this.sel]); }
  slot(v) { const own = WEAPONS.filter(w => this.owns(w.id)); this.dialog(`<h2>Slot ${+v + 1}</h2><div class="guns">${own.map(w => `<button class="gun" data-do="equip" data-v="${v}:${w.id}" aria-pressed="${this.save.loadout[v] === w.id}">${this.gunCv(w.id)}${w.name}<small>${w.cls}</small></button>`).join('')}</div><div class="row">${this.save.loadout.length > 1 && this.save.loadout[v] ? `<button class="btn quiet" data-do="unequip" data-v="${v}">Leave empty</button>` : ''}<button class="btn quiet" data-do="close">Close</button></div>`); }
  equip(v) { const [i, id] = v.split(':'), L = this.save.loadout, at = L.indexOf(id); if (at >= 0 && L[+i]) L[at] = L[+i]; else if (at >= 0) L.splice(at, 1); if (+i < L.length) L[+i] = id; else L.push(id); this.g.persist(); this.close(); this.render(); }
  unequip(v) { this.save.loadout.splice(+v, 1); this.g.persist(); this.close(); this.render(); }

  workshopTab() {
    const id = this.weapon, w = WEAPON[id], own = this.owns(id), up = this.save.ups[id] ?? {}, s = weaponStats(id, up), open = this.cleared >= w.need, dps = s.dmg * s.count * s.rof / (s.mag ? 1 + s.reload * s.rof / s.mag : 1);
    const meter = (n, v, max, t) => `<div class="meter"><span>${n}</span><u><i style="width:${Math.min(100, v / max * 100)}%"></i></u><b>${t}</b></div>`;
    return `<div class="split"><section class="sheet detail"><h2>Workshop</h2><div class="guns">${WEAPONS.map(q => { const o = this.owns(q.id), un = this.cleared >= q.need; return `<button class="gun ${o || un ? '' : 'locked'}" data-do="pickGun" data-v="${q.id}" aria-pressed="${q.id === id}">${this.gunCv(q.id)}${q.name}<small>${o ? '<span class="has">Owned</span>' : q.sku ? 'Shop' : un ? cin(q.price) : `Mission ${q.need}`}</small></button>`; }).join('')}</div></section>
    <section class="sheet detail"><div class="big">${this.gunCv(id, 2)}</div><div><h2>${w.name}</h2><p><b>${w.cls}.</b> ${esc(w.desc)}</p></div><div class="detail" style="gap:6px">${meter('Damage', s.dmg * (['shot'].includes(s.kind) ? s.count : 1), 160, `${num(s.dmg * 10) / 10}${s.count > 1 ? ` ×${s.count}` : ''}`)}${meter('Rate', s.rof, 16, `${s.rof.toFixed(1)}/s`)}${meter(s.mag ? 'Magazine' : 'Reach', s.mag || s.reach, s.mag ? 60 : 160, s.mag || Math.round(s.reach / 40 * 10) / 10 + ' m')}${meter('Sustained', dps, 260, `${num(dps)}/s`)}</div>
    ${own ? TRACKS.map(t => { const l = up[t.id] ?? 0, c = trackCost(id, l), per = t.id === 'reserve' && w.kind === 'melee' ? '+6% reach' : t.per; return `<div class="up"><div><b>${t.name}</b><small>${per} per level</small>${pips(l, MAX_TRACK)}</div>${l >= MAX_TRACK ? '<b>Full</b>' : `<button class="btn" data-do="upgrade" data-v="${t.id}" ${this.cash < c ? 'disabled' : ''}>${cin(c)}</button>`}</div>`; }).join('') + `<div class="up"><div><b>Mastery</b><small>${w.mastery.text}. Needs level 3 in every track.</small></div>${up.mastery ? '<b>Earned</b>' : `<button class="btn go" data-do="master" ${masteryReady(up) && this.cash >= masteryCost(id) ? '' : 'disabled'}>${cin(masteryCost(id))}</button>`}</div>`
      : `<p class="fine">Mastery: ${w.mastery.text}.</p><div class="row">${w.sku ? `<button class="btn go" data-do="go" data-v="shop">See it in the shop</button>` : open ? `<button class="btn go" data-do="buyGun" ${this.cash < w.price ? 'disabled' : ''}>Buy for ${cin(w.price)}</button>` : `<button class="btn" disabled>Clear mission ${w.need} to unlock</button>`}<button class="btn quiet" data-do="tryGun" data-v="${id}">Try it on the range</button></div>`}</section></div>`;
  }
  pickGun(v) { this.weapon = v; this.render(); if (innerWidth < 820) $('#ui .split').children[1].scrollIntoView({ block: 'start' }); } tryGun(v) { this.g.range(v); }
  pay(c) { if (this.cash < c) { audio.play('deny'); return false; } this.save.spent += c; audio.play('buy'); return true; }
  buyGun() { const w = WEAPON[this.weapon]; if (this.owns(w.id) || w.sku || this.cleared < w.need || !this.pay(w.price)) return; this.save.owned.push(w.id); if (this.save.loadout.length < 4) this.save.loadout.push(w.id); this.g.persist(); this.render(); this.toast(`${w.name} is yours`); }
  upgrade(t) { const u = (this.save.ups[this.weapon] ??= {}), l = u[t] ?? 0; if (l >= MAX_TRACK || !this.pay(trackCost(this.weapon, l))) return; u[t] = l + 1; this.g.persist(); this.render(); }
  master() { const u = this.save.ups[this.weapon] ?? {}; if (u.mastery || !masteryReady(u) || !this.pay(masteryCost(this.weapon))) return; u.mastery = true; this.g.persist(); this.render(); this.toast(WEAPON[this.weapon].mastery.text); }

  outfitTab() {
    const S = this.save.stats, p = playerStats(S), n = STATS.reduce((a, s) => a + (S[s.id] ?? 0), 0);
    return `<section class="sheet detail"><div><h2>Outfit</h2><p>${n} of ${STATS.length * MAX_STAT} alterations sewn in.</p></div><div class="facts"><div><small>Health</small><b>${p.hp}</b></div><div><small>Damage taken</small><b>${Math.round(p.resist * 100)}%</b></div><div><small>Gale</small><b>${p.gale}</b></div><div><small>Gale recovery</small><b>${p.regen.toFixed(0)}/s</b></div><div><small>Speed</small><b>${Math.round(p.speed / 2.9)}%</b></div><div><small>Cinders</small><b>${Math.round(p.scav * 100)}%</b></div></div>
    <div class="statgrid">${STATS.map(s => { const l = S[s.id] ?? 0, c = statCost(l); return `<div class="up"><div><b>${s.name}</b><small>${s.desc} ${s.per} per level.</small>${pips(l, MAX_STAT)}</div>${l >= MAX_STAT ? '<b>Full</b>' : `<button class="btn" data-do="alter" data-v="${s.id}" ${this.cash < c ? 'disabled' : ''}>${cin(c)}</button>`}</div>`; }).join('')}</div></section>`;
  }
  alter(id) { const l = this.save.stats[id] ?? 0; if (l >= MAX_STAT || !this.pay(statCost(l))) return; this.save.stats[id] = l + 1; this.g.persist(); this.render(); }

  shopTab() {
    const demo = account.mode === 'demo', off = account.mode === 'off', b = SKU.b_collector, left = b.weapons.filter(w => !account.weapons.includes(w)), loose = CATALOG.filter(c => c.type === 'weapon').reduce((a, c) => a + c.amount, 0);
    const buy = (c, label) => `<button class="btn go" data-do="ask" data-v="${c.sku}" ${off ? 'disabled' : ''}>${label ?? price(c)}</button>`;
    return `${demo ? '<p class="notice"><b>Store preview.</b> Purchases here are pretend: nothing is charged and no payment details are asked for.</p>' : off ? '<p class="notice">The shop can\'t be reached right now. Everything you earn in missions still works.</p>' : ''}
    <section class="sheet detail"><div><h2>Shop exclusives</h2><p>Five odd weapons, tuned level with the late workshop ones. The whole campaign can be finished without them, and you can try each on the range first.</p></div>
    <div class="goods">${CATALOG.filter(c => c.type === 'weapon').map(c => { const w = WEAPON[c.weapons[0]], o = account.weapons.includes(w.id); return `<article class="good">${this.gunCv(w.id)}<div><h3>${w.name}</h3><p>${esc(w.desc)}</p></div><div class="row"><button class="btn quiet" data-do="tryGun" data-v="${w.id}">Try</button>${o ? '<b>Owned</b>' : buy(c)}</div></article>`; }).join('')}
    ${left.length === b.weapons.length ? `<article class="good wide"><div><h3>${b.name}</h3><p>All five exclusives for ${price(b)}. Bought one at a time they come to ${price({ amount: loose })}.</p></div>${buy(b)}</article>` : ''}</div></section>
    <section class="sheet detail"><div><h2>Cinders</h2><p>The same cinders you earn in missions, for weapons, tracks and alterations.</p></div><div class="goods">${CATALOG.filter(c => c.type === 'cinders').map(c => `<article class="good"><div class="amt"><i class="cin" style="width:20px;height:20px;border-width:5px"></i>${num(c.cinders)}</div><p>${c.name}</p>${buy(c)}</article>`).join('')}</div>
    <p class="fine">One-time purchases in US dollars, no subscriptions and no random boxes. Ask whoever pays the bills before buying. Bought items are tied to your restore code, found in Settings.</p></section>`;
  }
  ask(sku) { const c = SKU[sku], demo = account.mode === 'demo'; this.dialog(`<h2>${c.name}</h2><p>${c.cinders ? `${num(c.cinders)} cinders, added to your purse right away.` : c.weapons.map(w => WEAPON[w].name).join(', ') + (c.weapons.length > 1 ? ', yours to keep.' : ', yours to keep and upgrade.')}</p><p style="font-size:26px"><b>${price(c)}</b> once${demo ? ', if this were a real purchase' : ', plus any local tax'}</p>${demo ? '<p class="notice">Preview only. No money will change hands.</p>' : '<p class="fine">You will pay on Stripe\'s checkout page. This game never sees your card details.</p>'}<div class="row"><button class="btn go" data-do="confirm" data-v="${sku}">${demo ? 'Simulate purchase' : 'Go to checkout'}</button><button class="btn quiet" data-do="close">Not now</button></div>`); }
  async confirm(sku, btn) { btn.disabled = true; btn.textContent = 'One moment…'; try { this.g.persist(); const r = await account.buy(sku); if (r.done) { this.close(); this.granted(sku); } } catch (e) { this.dialog(`<h2>That didn't go through</h2><p>${esc(e.message)}</p><p class="fine">You have not been charged.</p><button class="btn" data-do="close">Close</button>`); } }
  granted(sku) { const c = SKU[sku]; for (const w of c?.weapons ?? []) if (this.save.loadout.length < 4 && !this.save.loadout.includes(w)) this.save.loadout.push(w); this.g.persist(); audio.play('buy'); this.render(); this.toast(c ? `${c.name} delivered` : 'Purchase delivered'); }

  settingsTab() {
    const s = this.save.settings, sl = (k, n, max = 1) => `<label class="set">${n}<input type="range" id="set-${k}" min="0" max="${max}" step="0.05" value="${s[k]}" data-set="${k}"></label>`, ck = (k, n) => `<label class="set">${n}<input type="checkbox" id="set-${k}" ${s[k] ? 'checked' : ''} data-set="${k}"></label>`;
    return `<div class="split"><section class="sheet"><h2>Settings</h2>${sl('sfx', 'Effects volume')}${sl('music', 'Music volume')}${sl('shake', 'Screen shake', 1.5)}${ck('numbers', 'Show damage numbers')}${ck('reduced', 'Fewer particles and flashes')}</section>
    <section class="sheet detail"><h2>Controls</h2>${this.keys()}</section>
    <section class="sheet detail"><h2>Purchases and saves</h2>${account.local || account.mode === 'off' ? '<p>Your progress is saved in this browser.</p>' : account.token ? `<p>This code brings your purchases and progress to another device. Anyone who has it can use them, so keep it private.</p><p class="code">${esc(account.token)}</p>` : '<p>Your progress is saved in this browser. A restore code appears here after your first purchase.</p>'}${account.local || account.mode === 'off' ? '' : `<label>Have a code from another device?<input type="text" id="restore" autocomplete="off" spellcheck="false"></label><button class="btn" data-do="restore">Restore</button>`}</section>
    <section class="sheet detail"><h2>Start over</h2><p>Erases missions, earned cinders and upgrades. Shop purchases stay.</p><button class="btn quiet" data-do="wipe">Erase progress</button></section></div>`;
  }
  keys() { return `<div class="keys"><b>A D</b><span>Run</span><b>W or Space</b><span>Jump, then again in the air. Hold to glide.</span><b>S</b><span>Drop through a plank</span><b>Mouse</b><span>Aim and fire</span><b>Shift, right click</b><span>Dash. You can't be hurt mid-dash.</span><b>Q</b><span>Lull: slow the world while gale lasts</span><b>R</b><span>Reload</span><b>1 to 4, E, wheel</b><span>Change weapon</span><b>Esc</b><span>Pause</span></div>`; }
  async restore() { const v = $('#restore').value; if (!v.trim()) return; const ok = await account.restore(v); if (!ok) return this.toast('That code was not recognised'); await this.g.syncDown(true); this.render(); this.toast('Restored'); }
  wipe() { this.dialog(`<h2>Erase your progress?</h2><p>This can't be undone.</p><div class="row"><button class="btn go" data-do="wipeYes">Erase it</button><button class="btn quiet" data-do="close">Keep it</button></div>`); } wipeYes() { this.g.wipe(); this.close(); this.act = this.sel = null; this.title(); }

  pause() { this.view = 'pause'; this.html(`<section class="sheet center"><h2>Paused</h2>${this.keys()}<div class="row"><button class="btn go" data-do="resume">Keep going</button><button class="btn quiet" data-do="restart">Restart</button><button class="btn quiet" data-do="leave">Leave mission</button></div></section>`); }
  resume() { this.g.resume(); } restart() { this.g.restart(); } leave() { this.g.leave(); }
  result(r, pay, m) {
    this.view = 'result'; const last = m.id === 24, st = m.endless ? '' : `<div class="bigstars">${stars(this.save.stars[m.id])}</div>`;
    this.html(`<section class="sheet center"><h2>${m.endless ? `You lasted ${fmt(r.holdT)}` : last ? 'The bells are quiet' : `${m.name}: done`}</h2>${st}${m.outro ? `<p style="font-size:19px">${esc(m.outro)}</p>` : ''}
    <div class="tally">${m.endless ? '' : `<div><span>Time (par ${fmt(m.par)})</span><b>${fmt(r.time)}</b></div><div><span>Caches found</span><b>${r.caches} of ${r.cachesTotal}</b></div>`}<div><span>Automatons silenced</span><b>${r.kills}</b></div><div><span>Times blown over</span><b>${r.deaths}</b></div>${pay.lines.map(([n, v]) => `<div><span>${n}</span><b>${cin(v)}</b></div>`).join('')}<div class="sum"><span>Total</span><b>${cin(pay.total)}</b></div></div>
    <div class="row">${m.endless || last ? '' : `<button class="btn go" data-do="nextMission" data-v="${m.id + 1}">Next: ${MISSIONS[m.id + 1].name}</button>`}<button class="btn quiet" data-do="go" data-v="workshop">Workshop</button><button class="btn quiet" data-do="restart">Play again</button><button class="btn quiet" data-do="go" data-v="campaign">Missions</button></div></section>`);
  }
  nextMission(v) { this.sel = +v; this.act = MISSIONS[this.sel].act; this.storm = false; this.go('campaign'); }
}
