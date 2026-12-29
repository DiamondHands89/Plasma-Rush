import { existsSync } from 'node:fs';
import Stripe from 'stripe';
import { createApp } from './app.js';
import { openDb } from './db.js';

if (existsSync('.env')) process.loadEnvFile('.env');
const E = process.env, port = Number(E.PORT || 3000), prod = E.NODE_ENV === 'production', stripe = E.STRIPE_SECRET_KEY ? new Stripe(E.STRIPE_SECRET_KEY) : null;
if (prod && stripe && !E.PUBLIC_URL?.startsWith('https://')) throw new Error('PUBLIC_URL must be your https:// address in production.');
// Pretend purchases exist for development only. In production, no Stripe key means a closed shop, not a free one.
const app = createApp({ db: openDb(E.DATABASE_FILE || 'data/game.db'), stripe, webhookSecret: E.STRIPE_WEBHOOK_SECRET, publicUrl: (E.PUBLIC_URL || `http://localhost:${port}`).replace(/\/$/, ''), demo: !stripe && !prod, tax: E.STRIPE_TAX === 'true', trustProxy: E.TRUST_PROXY === 'true' });
app.listen(port, () => console.log(`Playing at http://localhost:${port}  (shop: ${stripe ? (E.STRIPE_SECRET_KEY.startsWith('sk_test') ? 'Stripe test mode' : 'Stripe LIVE') : prod ? 'closed, no Stripe key' : 'preview, no real money'})`));
