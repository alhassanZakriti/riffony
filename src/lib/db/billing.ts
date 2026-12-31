import type { Subscription } from "@/lib/billing/access";
import type { SubscriptionEvent } from "@/lib/billing/webhook";
import { sql } from "@/lib/db/client";

/** Messages can arrive twice or out of order, so an older one never replaces a newer one. */
export async function saveSubscription(event: SubscriptionEvent) {
  await sql()`
    INSERT INTO subscriptions (
      subscription_id, user_id, customer_id, price_id, status, period_ends_at, ends_at, occurred_at
    ) VALUES (
      ${event.subscriptionId}, ${event.userId}, ${event.customerId}, ${event.priceId}, ${event.status},
      ${event.periodEndsAt}, ${event.endsAt}, ${event.occurredAt}
    )
    ON CONFLICT (subscription_id) DO UPDATE SET
      user_id = COALESCE(EXCLUDED.user_id, subscriptions.user_id),
      customer_id = EXCLUDED.customer_id,
      price_id = EXCLUDED.price_id,
      status = EXCLUDED.status,
      period_ends_at = EXCLUDED.period_ends_at,
      ends_at = EXCLUDED.ends_at,
      occurred_at = EXCLUDED.occurred_at,
      updated_at = NOW()
    WHERE subscriptions.occurred_at <= EXCLUDED.occurred_at
  `;
}

/** The account's plan that counts: a running one if there is one, otherwise the latest. */
export async function loadSubscription(userId: string): Promise<(Subscription & { id: string; customerId: string }) | null> {
  const rows = await sql()`
    SELECT subscription_id, customer_id, status, period_ends_at, ends_at
    FROM subscriptions
    WHERE user_id = ${userId}
    ORDER BY status IN ('active', 'trialing', 'past_due') DESC, status = 'paused' DESC, occurred_at DESC
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) return null;
  const iso = (value: unknown) => (value ? new Date(value as string).toISOString() : null);
  return {
    id: row.subscription_id as string,
    customerId: row.customer_id as string,
    status: row.status as string,
    periodEndsAt: iso(row.period_ends_at),
    endsAt: iso(row.ends_at),
  };
}
