# Paid plans with Paddle

Riffony sells one plan, "Unlimited", by the month or by the year. Paddle is the seller: it takes the payment, adds tax and
sends receipts. Everything stays free until all the settings below are filled in.

- **Free:** 5 finished sessions a day across the training skills. The tuner, songs and daily puzzle have no limit.
- **Unlimited:** no daily limit.
- **Accounts made before `PAID_PLANS_START`:** unlimited for 90 days from that date.

The numbers are `FREE_SESSIONS_PER_DAY` and `EARLY_ACCOUNT_DAYS` in `src/lib/billing/access.ts`.

## 1. Database

Run the `subscriptions` part at the end of `src/lib/db/schema.sql` in the Neon SQL editor, on each database that needs it.

## 2. Paddle

Do this first in a Paddle **sandbox** account (test cards, no real money), then again in the live account. Sandbox and live
have separate values.

1. **Catalog → Products:** make a product with two recurring prices in USD: **$4.99** monthly and
   **$49.99** yearly. The same amounts are in `src/lib/product/billing.ts`, so change both together.
   Set the maximum quantity to 1 on both. The live account has this already, as "Riffony Unlimited".
2. **Developer tools → Authentication:** make a client-side token, and an API key that may write customer portal sessions.
3. **Developer tools → Notifications:** add a webhook to `https://<site>/api/paddle/webhook` with every `subscription.*` event.
   Its secret key is the webhook secret.
4. **Checkout → Checkout settings:** set the default payment link to `https://<site>/pricing`. In the live account, Paddle
   refuses this until it has approved the website (step 5).
5. Live only: ask Paddle to approve the domain `riffony.pro`, and finish the account and payout checks.

## 3. Settings in Vercel

Vercel → riffony → Settings → Environment Variables, then deploy again. Put sandbox values under Preview only. **Sandbox
values in Production would let anyone get a plan with a test card.**

| Name | Value |
|---|---|
| `PADDLE_ENVIRONMENT` | `sandbox` or `production` |
| `PADDLE_CLIENT_TOKEN` | Client-side token (`test_…` or `live_…`) |
| `PADDLE_API_KEY` | API key. Secret |
| `PADDLE_WEBHOOK_SECRET` | The webhook's secret key. Secret |
| `PADDLE_PRICE_MONTHLY` | Monthly price ID (`pri_…`) |
| `PADDLE_PRICE_YEARLY` | Yearly price ID (`pri_…`) |
| `PAID_PLANS_START` | First day of paid plans, such as `2027-02-01` |

The live price IDs are below. They only work with `PADDLE_ENVIRONMENT` set to `production`; sandbox needs its own.

- Monthly: `pri_01mb4sx4v1qsfyd83annrsfyst`
- Yearly: `pri_01mb4sy1vrc5xzbcv9e4ed4k6f`

With a start date in the future, the pricing page shows the plan and its start date, but nobody can pay and there is no
limit yet. That gives Paddle a page to review.

## 4. Try it

On the preview site, sign in, open `/pricing` and pay with a card from Paddle's sandbox test cards. Settings should then show
the plan, and "Manage plan" should open Paddle's page, where you can cancel. A preview behind Vercel's login can't receive
webhooks, so allow Paddle through (Settings → Deployment Protection) or test against a public address.

The daily limit is counted in the browser from saved sessions, so clearing progress in Settings also clears the count.
