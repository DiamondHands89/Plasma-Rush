# Hollow Gale

A side-scrolling run-and-gun for the browser: mouse aim, dashes, gliding, slow motion, ragdolls, and machines with bells for heads.
All art, sound and music is generated in code. The setting, characters, levels and names are original.

- 25 missions in five acts, each act ending in a boss, plus Stormwatch, an endless mode
- 24 weapons (19 earned in play, 5 sold in the shop), each with three upgrade tracks and a mastery
- 8 character stats with 6 levels each, 3 difficulties, 3 stars per mission
- A shop for real money, using Stripe Checkout
- Keyboard and mouse, or touch

## Run it

Needs Node 22.13 or newer.

    npm install
    npm start        # http://localhost:3000
    npm test

Without a Stripe key the shop runs in preview: purchases are pretend and labelled that way. With `NODE_ENV=production` and no key, the shop is closed instead.

## Free hosting on GitHub Pages

Settings → Pages → Deploy from a branch → `main` / root. The game then plays at
`https://diamondhands89.github.io/Plasma-Rush/`, which is where Diamond Hub links. Pages has no server, so
the shop shows as closed there; missions, upgrades and local saves all work.

## Taking real payments

1. Create a Stripe account and copy `.env.example` to `.env`. Start with **test mode** keys (`sk_test_...`).
2. In Stripe, add a webhook for `https://YOUR-SITE/api/stripe-webhook` with these events:
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`, `charge.dispute.created`, `charge.dispute.closed`.
   Put its signing secret in `STRIPE_WEBHOOK_SECRET`. Locally, `stripe listen --forward-to localhost:3000/api/stripe-webhook` gives you one.
3. Buy something with Stripe's test card, then refund it from the dashboard and check that the item goes away.
4. Host it somewhere with HTTPS and a disk that persists. `DATABASE_FILE` holds every order, so back it up.
5. Switch to live keys.

Prices and items are in `public/js/data/catalog.js`. The server reads the price from there and never trusts the browser. Items are delivered only by a signed webhook, once per order, and are taken back on a full refund or a dispute.

A player's account is a restore code (Settings, after a first purchase). There is no email recovery yet: a player who loses the code and clears their browser needs you to look up their order.

Before launch you will also need a refund policy, terms and a privacy notice, and a check of the rules on selling to minors where you operate. App stores require their own billing in place of Stripe.

Missions run in the player's browser, so earned cinders and progress can be edited by a determined player. That only affects their own single-player game. Purchases can't be forged on the server.

## Where things are

| Path | What |
| --- | --- |
| `public/js/config.js` | Game title and difficulty settings |
| `public/js/data/` | Weapons, stats, enemies, level pieces, missions and story, shop catalogue |
| `public/js/sim/` | The game itself: physics, combat, AI, bosses. No drawing, so tests can run it |
| `public/js/view/` | Drawing, effects, sound, input |
| `server/` | Static files, accounts, saves, Stripe |
| `test/` | Proves every mission can be crossed and finished, every weapon works, and payments behave |

To add a mission, string together pieces from `chunks.js` in `campaign.js`, then run `npm test`: it checks that a player with no upgrades can get through.

Fonts: Grenze Gotisch and Alegreya Sans, SIL Open Font License (texts in `public/fonts`).
