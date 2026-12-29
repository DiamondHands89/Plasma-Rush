import { GAME } from './config.js';
export const fresh = () => ({ v: 1, updated: 0, earned: 0, spent: 0, difficulty: 'gale', stars: {}, owned: ['wick'], ups: {}, stats: {}, loadout: ['wick'], storm: {}, seenIntro: false,
  settings: { sfx: 0.8, music: 0.5, shake: 1, numbers: true, reduced: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches } });
export const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private browsing: play on without saving */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* nothing stored */ } },
};
export function merge(raw) { const f = fresh(); if (!raw || raw.v !== 1) return f; return { ...f, ...raw, settings: { ...f.settings, ...raw.settings } }; }
export function loadSave() { try { return merge(JSON.parse(store.get(GAME.saveKey))); } catch { return fresh(); } }
export function writeSave(s) { s.updated = Date.now(); store.set(GAME.saveKey, JSON.stringify(s)); }
