# Paid plans with Paddle

Riffony sells three tiers, Starter, Pro and Advanced, by the month or by the year. Paddle is the
seller: it takes the payment, adds tax and sends receipts. Everything stays free until all the settings below are filled in.

- **Free:** 5 finished sessions a day across the training skills. The tuner, songs and daily puzzle have no limit.
- **Starter, Pro and Advanced:** no daily limit. The app has one paid level, so all three unlock the same thing today. Decide
  what sets them apart before selling them, then change `accessFor` and the feature lists together.
- **Accounts made before `PAID_PLANS_START`:** unlimited for 90 days from that date.

The numbers are `FREE_SESSIONS_PER_DAY` and `EARLY_ACCOUNT_DAYS` in `src/lib/billing/access.ts`.

## 1. Database

Run the paid plans part at the end of `src/lib/db/schema.sql` (from "Paid plans, as Paddle last described them") in the Neon
SQL editor, on each database that needs it. It is safe to run again, and brings an earlier `subscriptions` table up to date.

- `customers` has each Paddle customer and their email.
- `subscriptions` has each plan as Paddle last described it, and whose account it is.

Only Paddle's signed messages write to them. A plan gives access while its status is `active`, `trialing` or `past_due`. One
due to be cancelled or paused keeps working until its status changes. `paused` and `canceled` give nothing. The rule is
`isPaid` in `src/lib/billing/access.ts`.

## 2. Paddle

Do this first in a Paddle **sandbox** account (test cards, no real money), then again in the live account. Sandbox and live
have separate values.

1. **Catalog → Products:** one product per tier, each with a monthly and a yearly recurring price in USD and a maximum
   quantity of 1. Put the price IDs in `src/lib/product/tiers.ts` (live in `TIERS`, sandbox in `SANDBOX_PRICE_IDS`). A tier
   without an ID shows as "Not available yet". Amounts are only in Paddle; the page shows what Paddle answers.

   | Tier | Monthly | Yearly | Live |
   |---|---|---|---|
   | Starter | $3.99 | $39.99 | Made, as "Riffony Starter" |
   | Pro | $4.99 | $49.99 | Made, as "Riffony Unlimited" |
   | Advanced | $6.99 | $69.99 | Made, as "Riffony Advanced" |

2. **Developer tools → Authentication:** make a client-side token, and an API key that may write customer portal sessions.
3. **Events → Notifications:** add a webhook to `https://<site>/api/paddle/webhook` with `subscription.created`,
   `subscription.updated`, `subscription.canceled`, `customer.created`, `customer.updated` and `transaction.completed`.
   Its secret key is the webhook secret, which is not the API key. Never delete it: without it, nobody who pays gets a plan.
4. **Checkout → Checkout settings:** set the default payment link to `https://<site>/pricing`.
5. **Local currencies:** Paddle shows USD everywhere until currency conversion is turned on, or a price gets its own amount
   for a country. The page needs no change either way.
6. Live only: ask Paddle to approve the domain `riffony.pro`, and finish the account and payout checks.

## 3. Settings in Vercel

Vercel → riffony → Settings → Environment Variables, then deploy again. Put sandbox values under Preview only. **Sandbox
values in Production would let anyone get a plan with a test card.**

| Name | Value |
|---|---|
| `PADDLE_ENVIRONMENT` | `sandbox` or `production`. No default: with a key set and this missing, the build stops |
| `PADDLE_CLIENT_TOKEN` | Client-side token (`test_…` or `live_…`) |
| `PADDLE_API_KEY` | API key. Secret |
| `PADDLE_WEBHOOK_SECRET` | The webhook's secret key. Secret |
| `PAID_PLANS_START` | First day of paid plans, such as `2027-02-01` |

With a start date in the future, the pricing page shows the plan and its start date, but nobody can pay and there is no
limit yet. That gives Paddle a page to review.

## 4. Try it

On the preview site, sign in, open `/pricing` and pay with a card from Paddle's sandbox test cards. You should land on
`/welcome`, Settings should show the plan, and "Manage plan" should open Paddle's page, where you can cancel. A preview behind Vercel's login can't receive
webhooks, so allow Paddle through (Settings → Deployment Protection) or test against a public address.

The daily limit is counted in the browser from saved sessions, so clearing progress in Settings also clears the count.
