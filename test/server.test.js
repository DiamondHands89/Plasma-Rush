import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import Stripe from 'stripe';
import { createApp } from '../server/app.js';
import { openDb } from '../server/db.js';

const secret = 'whsec_test', real = new Stripe('sk_test_x'); let base, app, db, made = [];
const stripe = { webhooks: real.webhooks, checkout: { sessions: { create: async a => { made.push(a); return { id: 'cs_1', url: 'https://checkout.stripe.com/c/x' }; } } } };
const listen = a => new Promise(r => a.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${a.address().port}`)));
before(async () => { db = openDb(':memory:'); app = createApp({ db, stripe, webhookSecret: secret, publicUrl: 'https://game.test' }); base = await listen(app); }); after(() => { app.close(); db.close(); });
const call = async (m, p, { token, body, url = base } = {}) => { const r = await fetch(url + p, { method: m, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body && JSON.stringify(body) }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
const account = async () => { const { token } = await call('POST', '/api/account'); return { token, id: db.accountFor(token) }; };
const hook = async (type, object, sig) => { const payload = JSON.stringify({ id: 'evt', object: 'event', type, data: { object } }); return (await fetch(base + '/api/stripe-webhook', { method: 'POST', body: payload, headers: { 'stripe-signature': sig ?? real.webhooks.generateTestHeaderString({ payload, secret }) } })).status; };
const paid = (a, sku, n, o = {}) => ({ id: 'cs_' + n, client_reference_id: String(a.id), metadata: { sku }, payment_status: 'paid', amount_total: 199, currency: 'usd', payment_intent: 'pi_' + n, ...o });

test('checkout uses the catalogue price and ignores anything the browser claims', async () => {
  const a = await account(); const r = await call('POST', '/api/checkout', { token: a.token, body: { sku: 'w_aurora', amount: 1 } });
  assert.equal(r.url, 'https://checkout.stripe.com/c/x'); assert.equal(made.at(-1).line_items[0].price_data.unit_amount, 499); assert.equal(made.at(-1).client_reference_id, String(a.id));
  assert.deepEqual((await call('GET', '/api/account', { token: a.token })).weapons, [], 'starting checkout grants nothing');
  for (const sku of ['nope', '__proto__', null, 5]) assert.equal((await call('POST', '/api/checkout', { token: a.token, body: { sku } })).status, 400);
});
test('a paid webhook delivers exactly once, however often it is sent', async () => {
  const a = await account(); for (let i = 0; i < 3; i++) assert.equal(await hook('checkout.session.completed', paid(a, 'c_small', 'once')), 200);
  const h = await call('GET', '/api/account', { token: a.token }); assert.equal(h.cinders, 1500); assert.equal(h.orders, 1);
});
test('forged or unpaid events deliver nothing', async () => {
  const a = await account(); assert.equal(await hook('checkout.session.completed', paid(a, 'c_huge', 'forged'), 't=1,v1=bad'), 400);
  await hook('checkout.session.completed', paid(a, 'c_huge', 'unpaid', { payment_status: 'unpaid' })); assert.equal((await call('GET', '/api/account', { token: a.token })).cinders, 0);
  await hook('checkout.session.async_payment_succeeded', paid(a, 'c_huge', 'unpaid')); assert.equal((await call('GET', '/api/account', { token: a.token })).cinders, 24000);
});
test('refunds and disputes take items back, in either order; a won dispute returns them', async () => {
  const a = await account(), own = async () => (await call('GET', '/api/account', { token: a.token })).weapons.length;
  await hook('checkout.session.completed', paid(a, 'b_collector', 'ref')); assert.equal(await own(), 5);
  await hook('charge.refunded', { payment_intent: 'pi_ref', refunded: false }); assert.equal(await own(), 5, 'partial refund keeps the item');
  await hook('charge.refunded', { payment_intent: 'pi_ref', refunded: true }); assert.equal(await own(), 0);
  await hook('charge.refunded', { payment_intent: 'pi_early', refunded: true }); await hook('checkout.session.completed', paid(a, 'w_comet', 'early')); assert.equal(await own(), 0);
  await hook('checkout.session.completed', paid(a, 'w_ruler', 'dis')); await hook('charge.dispute.created', { payment_intent: 'pi_dis' }); assert.equal(await own(), 0);
  await hook('charge.dispute.closed', { payment_intent: 'pi_dis', status: 'won' }); assert.equal(await own(), 1);
});
test('owned weapons cannot be bought twice', async () => { const a = await account(); await hook('checkout.session.completed', paid(a, 'w_cranes', 'own')); for (const sku of ['w_cranes', 'b_collector']) assert.equal((await call('POST', '/api/checkout', { token: a.token, body: { sku } })).status, 409); });
test('saves are private to the account and size-limited', async () => {
  const a = await account(), b = await account(); assert.equal((await call('PUT', '/api/save', { token: a.token, body: { save: { v: 1, earned: 9 } } })).status, 200); assert.equal((await call('GET', '/api/save', { token: a.token })).save.earned, 9); assert.equal((await call('GET', '/api/save', { token: b.token })).save, null);
  assert.equal((await call('GET', '/api/save')).status, 401); assert.equal((await call('PUT', '/api/save', { token: a.token, body: { save: { v: 1, x: 'y'.repeat(70000) } } })).status, 413); assert.equal((await call('PUT', '/api/save', { token: a.token, body: { save: { v: 2 } } })).status, 400);
});
test('files outside public are not served', async () => { for (const p of ['/../package.json', '/%2e%2e/package.json', '/..%2fserver/app.js', '/js/..%2f..%2f.env']) assert.equal((await fetch(base + p)).status, 404); assert.equal((await fetch(base + '/')).status, 200); });
test('without a Stripe key: preview only when allowed, otherwise closed', async () => {
  for (const [demo, status] of [[true, 200], [false, 503]]) { const d = openDb(':memory:'), s = createApp({ db: d, demo, publicUrl: '' }), url = await listen(s), { token } = await call('POST', '/api/account', { url }); assert.equal((await call('POST', '/api/checkout', { token, url, body: { sku: 'c_small' } })).status, status); assert.equal((await call('GET', '/api/account', { token, url })).cinders, demo ? 1500 : 0); s.close(); d.close(); }
  assert.throws(() => createApp({ db, stripe, publicUrl: '' }), /WEBHOOK_SECRET/);
});
