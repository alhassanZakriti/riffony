import type { Subscription } from "@/lib/billing/access";
import { sql } from "@/lib/db/client";

export interface SubscriptionRow {
  subscriptionId: string;
  userId: string | null;
  customerId: string;
  priceId: string;
  productId: string;
  status: string;
  periodEndsAt: string | null;
  scheduledChangeAction: string | null;
  scheduledChangeAt: string | null;
  occurredAt: string;
}

/** Makes room for a customer whose own message hasn't come yet. Changes nothing if they are already there. */
export async function ensureCustomer(customerId: string) {
  await sql()`INSERT INTO customers (customer_id) VALUES (${customerId}) ON CONFLICT (customer_id) DO NOTHING`;
}

export async function saveCustomer(customer: { customerId: string; email: string; occurredAt: string }) {
  await sql()`
    INSERT INTO customers (customer_id, email, occurred_at)
    VALUES (${customer.customerId}, ${customer.email}, ${customer.occurredAt})
    ON CONFLICT (customer_id) DO UPDATE SET
      email = EXCLUDED.email,
      occurred_at = EXCLUDED.occurred_at,
      updated_at = NOW()
    WHERE customers.occurred_at IS NULL OR customers.occurred_at <= EXCLUDED.occurred_at
  `;
}

/** Messages can arrive twice or out of order, so an older one never replaces a newer one. */
export async function saveSubscription(row: SubscriptionRow) {
  await sql()`
    WITH customer AS (
      INSERT INTO customers (customer_id) VALUES (${row.customerId}) ON CONFLICT (customer_id) DO NOTHING
    )
    INSERT INTO subscriptions (
      subscription_id, user_id, customer_id, price_id, product_id, status, period_ends_at,
      scheduled_change_action, scheduled_change_at, occurred_at
    ) VALUES (
      ${row.subscriptionId}, ${row.userId}, ${row.customerId}, ${row.priceId}, ${row.productId}, ${row.status},
      ${row.periodEndsAt}, ${row.scheduledChangeAction}, ${row.scheduledChangeAt}, ${row.occurredAt}
    )
    ON CONFLICT (subscription_id) DO UPDATE SET
      user_id = COALESCE(EXCLUDED.user_id, subscriptions.user_id),
      customer_id = EXCLUDED.customer_id,
      price_id = EXCLUDED.price_id,
      product_id = EXCLUDED.product_id,
      status = EXCLUDED.status,
      period_ends_at = EXCLUDED.period_ends_at,
      scheduled_change_action = EXCLUDED.scheduled_change_action,
      scheduled_change_at = EXCLUDED.scheduled_change_at,
      occurred_at = EXCLUDED.occurred_at,
      updated_at = NOW()
    WHERE subscriptions.occurred_at <= EXCLUDED.occurred_at
  `;
}

/** The account's plan that counts: a running one if there is one, otherwise the latest. */
export async function loadSubscription(userId: string): Promise<(Subscription & { id: string; customerId: string }) | null> {
  const rows = await sql()`
    SELECT subscription_id, customer_id, status, period_ends_at, scheduled_change_action, scheduled_change_at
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
    // A plan due to be paused stops being paid for on that day too.
    endsAt: ["cancel", "pause"].includes(row.scheduled_change_action as string) ? iso(row.scheduled_change_at) : null,
  };
}
