import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CURRENCY, SKU } from '../public/js/data/catalog.js';

const ROOT = fileURLToPath(new URL('../public', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
const HEAD = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'x-frame-options': 'DENY', 'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'" };
class Http extends Error { constructor(status, message) { super(message); this.status = status; } }

/**
 * @param {object} o
 * @param o.db        from openDb()
 * @param o.stripe    a Stripe client, or null for preview mode
 * @param o.webhookSecret  signing secret for /api/stripe-webhook
 * @param o.demo      allow pretend purchases (never together with stripe)
 */
export function createApp({ db, stripe = null, webhookSecret, publicUrl, demo = false, tax = false, trustProxy = false }) {
  if (stripe && !webhookSecret) throw new Error('STRIPE_WEBHOOK_SECRET is required with STRIPE_SECRET_KEY, or paid orders would never be delivered.');
  const mode = stripe ? 'live' : demo ? 'demo' : 'off', hits = new Map();
  const limit = (key, max, ms = 60_000) => { const now = Date.now(); if (hits.size > 20_000) for (const [k, v] of hits) if (v.until < now) hits.delete(k); const h = hits.get(key); if (!h || h.until < now) { hits.set(key, { n: 1, until: now + ms }); return; } if (++h.n > max) throw new Http(429, 'Too many requests. Wait a minute and try again.'); };
  const body = async (req, max) => { const parts = []; let n = 0; for await (const c of req) { n += c.length; if (n > max) throw new Http(413, 'That is too large.'); parts.push(c); } return Buffer.concat(parts); };
  const json = async (req, max = 4096) => { if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) throw new Http(415, 'Expected JSON.'); try { const j = JSON.parse(await body(req, max)); if (j && typeof j === 'object') return j; } catch (e) { if (e instanceof Http) throw e; } throw new Http(400, 'That was not valid JSON.'); };
  const auth = req => { const id = db.accountFor(/^Bearer (\S{10,100})$/.exec(req.headers.authorization ?? '')?.[1]); if (!id) throw new Http(401, 'Unknown account.'); return id; };

  async function webhook(req) {
    let ev; try { ev = stripe.webhooks.constructEvent(await body(req, 1 << 20), req.headers['stripe-signature'], webhookSecret); } catch (e) { if (e instanceof Http) throw e; throw new Http(400, 'Bad signature.'); }
    const o = ev.data.object, pi = typeof o.payment_intent === 'string' ? o.payment_intent : o.payment_intent?.id;
    if (ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded') {
      if (o.payment_status !== 'paid') return; // delayed payment methods confirm later with their own event
      const accountId = Number(o.client_reference_id), p = SKU[o.metadata?.sku]; if (!p || !db.exists(accountId)) return console.error('Paid session with no matching account or item:', o.id);
      db.fulfil({ accountId, sku: p.sku, amount: o.amount_total, currency: o.currency, sessionId: o.id, paymentIntent: pi });
    } else if (ev.type === 'charge.refunded') { if (o.refunded && pi) db.reverse(pi); } // full refunds only
    else if (ev.type === 'charge.dispute.created') { if (pi) db.reverse(pi); }
    else if (ev.type === 'charge.dispute.closed') { if (pi && o.status === 'won') db.reinstate(pi); }
  }
  async function api(req, path) {
    const ip = (trustProxy && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress, route = `${req.method} ${path}`;
    if (route === 'POST /api/stripe-webhook') { if (!stripe) throw new Http(404, 'Not found.'); await webhook(req); return { received: true }; }
    limit('all:' + ip, 240);
    switch (route) {
      case 'GET /api/config': return { store: mode };
      case 'POST /api/account': limit('new:' + ip, 10); return { token: db.createAccount() };
      case 'GET /api/account': return db.holdings(auth(req));
      case 'GET /api/save': return { save: db.getSave(auth(req)) };
      case 'PUT /api/save': { const id = auth(req), { save } = await json(req, 64_000); if (save?.v !== 1) throw new Http(400, 'Unknown save format.'); db.putSave(id, JSON.stringify(save)); return { ok: true }; }
      case 'POST /api/checkout': {
        const id = auth(req); limit('buy:' + id, 12); const { sku } = await json(req), p = typeof sku === 'string' && Object.hasOwn(SKU, sku) ? SKU[sku] : null; if (!p) throw new Http(400, 'That item is not for sale.');
        const own = db.holdings(id); if (p.weapons?.every(w => own.weapons.includes(w)) || (p.type === 'bundle' && p.weapons.some(w => own.weapons.includes(w)))) throw new Http(409, 'You already own that.');
        if (mode === 'off') throw new Http(503, 'The shop is closed right now.');
        if (mode === 'demo') { db.fulfil({ accountId: id, sku, amount: 0, currency: CURRENCY, sessionId: 'demo_' + randomUUID() }); return { done: true }; }
        // The price always comes from our own catalogue, never from the browser.
        const back = q => `${publicUrl}/?${new URLSearchParams(q)}`;
        const s = await stripe.checkout.sessions.create({ mode: 'payment', client_reference_id: String(id), metadata: { sku }, line_items: [{ quantity: 1, price_data: { currency: CURRENCY, unit_amount: p.amount, product_data: { name: p.name, description: p.cinders ? `${p.cinders.toLocaleString('en-US')} cinders` : 'In-game weapons' } } }], automatic_tax: { enabled: tax }, success_url: back({ purchase: 'done', sku, orders: own.orders }), cancel_url: back({ purchase: 'cancelled' }) });
        return { url: s.url };
      }
    }
    throw new Http(404, 'Not found.');
  }
  async function file(req, res, path) {
    if (req.method !== 'GET' && req.method !== 'HEAD') throw new Http(405, 'Not allowed.');
    const f = normalize(join(ROOT, path === '/' ? 'index.html' : path)); if (!f.startsWith(ROOT + sep)) throw new Http(404, 'Not found.');
    const st = await stat(f).catch(() => null); if (!st?.isFile()) throw new Http(404, 'Not found.'); const tag = `"${st.size.toString(36)}-${st.mtimeMs.toString(36)}"`, h = { ...HEAD, 'content-type': TYPES[extname(f)] ?? 'application/octet-stream', etag: tag, 'cache-control': f.endsWith('.woff2') ? 'public, max-age=31536000' : 'no-cache' };
    if (req.headers['if-none-match'] === tag) { res.writeHead(304, h); return res.end(); } res.writeHead(200, { ...h, 'content-length': st.size }); if (req.method === 'HEAD') return res.end(); createReadStream(f).on('error', () => res.destroy()).pipe(res);
  }
  return createServer(async (req, res) => {
    try {
      let path; try { path = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { throw new Http(400, 'Bad address.'); } if (path.includes('\0')) throw new Http(400, 'Bad address.');
      if (!path.startsWith('/api/')) return await file(req, res, path);
      const out = await api(req, path); res.writeHead(200, { ...HEAD, 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(out));
    } catch (e) {
      if (!(e instanceof Http)) console.error(e); if (res.headersSent) return res.destroy(); const status = e instanceof Http ? e.status : e.type?.startsWith?.('Stripe') ? 502 : 500;
      res.writeHead(status, { ...HEAD, 'content-type': 'application/json', connection: status === 413 ? 'close' : 'keep-alive' }); res.end(JSON.stringify({ error: e instanceof Http ? e.message : status === 502 ? 'The payment service is not answering. Try again shortly.' : 'Something went wrong on our side.' }));
    }
  });
}
