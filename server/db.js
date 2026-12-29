import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SKU } from '../public/js/data/catalog.js';

const hash = t => createHash('sha256').update(t).digest('hex');
/** Orders are the ledger. What a player owns is always derived from paid orders, so refunds need no special undo. */
export function openDb(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS accounts (id INTEGER PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE, created INTEGER NOT NULL, save TEXT);
    CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES accounts(id), sku TEXT NOT NULL, amount INTEGER NOT NULL, currency TEXT NOT NULL,
      session_id TEXT NOT NULL UNIQUE, payment_intent TEXT, status TEXT NOT NULL CHECK (status IN ('paid','reversed')), created INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS orders_account ON orders(account_id); CREATE INDEX IF NOT EXISTS orders_pi ON orders(payment_intent);
    CREATE TABLE IF NOT EXISTS reversals (payment_intent TEXT PRIMARY KEY, created INTEGER NOT NULL);`);
  const q = {
    add: db.prepare('INSERT INTO accounts (token_hash, created) VALUES (?, ?)'), find: db.prepare('SELECT id FROM accounts WHERE token_hash = ?'), byId: db.prepare('SELECT id FROM accounts WHERE id = ?'),
    orders: db.prepare("SELECT sku FROM orders WHERE account_id = ? AND status = 'paid'"), put: db.prepare('UPDATE accounts SET save = ? WHERE id = ?'), get: db.prepare('SELECT save FROM accounts WHERE id = ?'),
    order: db.prepare("INSERT INTO orders (account_id, sku, amount, currency, session_id, payment_intent, status, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(session_id) DO NOTHING"),
    reversed: db.prepare('SELECT 1 FROM reversals WHERE payment_intent = ?'), addRev: db.prepare('INSERT INTO reversals (payment_intent, created) VALUES (?, ?) ON CONFLICT DO NOTHING'), delRev: db.prepare('DELETE FROM reversals WHERE payment_intent = ?'),
    status: db.prepare('UPDATE orders SET status = ? WHERE payment_intent = ?'),
  };
  return {
    createAccount() { const token = 'hg_' + randomBytes(24).toString('base64url'); q.add.run(hash(token), Date.now()); return token; },
    accountFor(token) { return token ? q.find.get(hash(token))?.id ?? null : null; },
    exists: id => !!q.byId.get(id),
    holdings(id) {
      let cinders = 0; const weapons = new Set(), rows = q.orders.all(id);
      for (const { sku } of rows) { const p = SKU[sku]; cinders += p?.cinders ?? 0; for (const w of p?.weapons ?? []) weapons.add(w); }
      return { cinders, weapons: [...weapons], orders: rows.length };
    },
    /** Safe to call any number of times for the same checkout session. */
    fulfil({ accountId, sku, amount, currency, sessionId, paymentIntent = null }) {
      const status = paymentIntent && q.reversed.get(paymentIntent) ? 'reversed' : 'paid'; // Stripe may deliver the refund first
      return q.order.run(accountId, sku, amount, currency, sessionId, paymentIntent, status, Date.now()).changes > 0;
    },
    reverse(pi) { q.addRev.run(pi, Date.now()); q.status.run('reversed', pi); },
    reinstate(pi) { q.delRev.run(pi); q.status.run('paid', pi); },
    putSave: (id, json) => q.put.run(json, id), getSave: id => { const s = q.get.get(id)?.save; return s ? JSON.parse(s) : null; },
    close: () => db.close(),
  };
}
