import { GAME } from './config.js';
import { SKU } from './data/catalog.js';
import { store } from './save.js';

/**
 * What the player has bought with real money. The server is the authority: this class never decides
 * that something was paid for, it only asks. Modes:
 *   live  Stripe checkout through our server
 *   demo  pretend purchases, clearly labelled, no money (local development and previews)
 *   off   no store available
 */
export const account = {
  mode: 'off', cinders: 0, weapons: [], orders: 0, token: null, ready: false,
  async init() {
    this.token = store.get(GAME.tokenKey);
    if (window.STORE_PREVIEW) { this.mode = 'demo'; this.local = true; try { Object.assign(this, JSON.parse(store.get(GAME.tokenKey + '-preview')) ?? {}); } catch { /* start empty */ } this.ready = true; return; }
    try { this.mode = (await this.call('GET', '/api/config')).store; if (this.token) await this.refresh(); } catch { this.mode = 'off'; }
    this.ready = true;
  },
  async call(method, path, body) {
    const r = await fetch(path, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(this.token ? { authorization: 'Bearer ' + this.token } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error ?? 'The store did not answer.'), { status: r.status }); return j;
  },
  /** Accounts are created on the first purchase or cloud save, not on page load. */
  async ensure() { if (this.local || this.token) return; this.token = (await this.call('POST', '/api/account')).token; store.set(GAME.tokenKey, this.token); },
  async refresh() {
    try { const a = await this.call('GET', '/api/account'); this.cinders = a.cinders; this.weapons = a.weapons; this.orders = a.orders; }
    catch (e) { if (e.status === 401) { this.token = null; store.del(GAME.tokenKey); } else throw e; }
  },
  async buy(sku) {
    if (this.local) { const p = SKU[sku]; this.cinders += p.cinders ?? 0; this.weapons = [...new Set([...this.weapons, ...(p.weapons ?? [])])]; this.orders++; store.set(GAME.tokenKey + '-preview', JSON.stringify({ cinders: this.cinders, weapons: this.weapons, orders: this.orders })); return { done: true }; }
    await this.ensure(); const r = await this.call('POST', '/api/checkout', { sku }); if (r.url) { location.href = r.url; return {}; }
    await this.refresh(); return { done: true };
  },
  /** After returning from checkout the payment webhook may lag a moment, so ask a few times. */
  async settle(before) { for (let i = 0; i < 12; i++) { await this.refresh(); if (this.orders > before) return true; await new Promise(r => setTimeout(r, 1000 + i * 250)); } return false; },
  async restore(code) { const old = this.token; this.token = code.trim(); try { const a = await this.call('GET', '/api/account'); Object.assign(this, { cinders: a.cinders, weapons: a.weapons, orders: a.orders }); store.set(GAME.tokenKey, this.token); return true; } catch { this.token = old; return false; } },
  async pushSave(save) { if (this.local || !this.token || this.mode === 'off') return; try { await this.call('PUT', '/api/save', { save }); } catch { /* the local copy is still good */ } },
  async pullSave() { if (this.local || !this.token) return null; try { return (await this.call('GET', '/api/save')).save; } catch { return null; } },
};
