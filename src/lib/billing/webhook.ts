import {
  EventName,
  type CustomerNotification,
  type EventEntity,
  type Paddle,
  type SubscriptionNotification,
  type TransactionNotification,
} from "@paddle/paddle-node-sdk";
import { ensureCustomer, saveCustomer, saveSubscription, type SubscriptionRow } from "@/lib/db/billing";

/**
 * The message, once the SDK has checked that Paddle signed this exact body. Null if it didn't. Throws if a signed
 * message can't be read.
 * The header reads `ts=…;h1=…`, with a second h1 while a secret is being replaced. The SDK looks at one h1 only, so
 * each is tried in turn.
 */
export async function readPaddleEvent(
  paddle: Paddle,
  body: string,
  secret: string,
  header: string | null,
): Promise<EventEntity | null> {
  const parts = (header ?? "").split(";").map((part) => part.trim());
  const ts = parts.find((part) => /^ts=\d+$/.test(part));
  if (!ts) return null;
  for (const h1 of parts.filter((part) => /^h1=./.test(part))) {
    const signature = `${ts};${h1}`;
    if (await paddle.webhooks.isSignatureValid(body, secret, signature)) return paddle.webhooks.unmarshal(body, secret, signature);
  }
  return null;
}

/**
 * Keeps our copy in step with Paddle. Messages can come twice or out of order, so everything here saves by Paddle's own
 * ID and never lets an older message replace a newer one. Kinds not listed are ignored.
 */
export async function handlePaddleEvent(event: EventEntity): Promise<void> {
  switch (event.eventType) {
    case EventName.SubscriptionCreated:
    case EventName.SubscriptionUpdated:
    case EventName.SubscriptionCanceled:
    // Each carries the whole plan too, so they are saved the same way if Paddle is set to send them.
    case EventName.SubscriptionActivated:
    case EventName.SubscriptionPastDue:
    case EventName.SubscriptionPaused:
    case EventName.SubscriptionResumed:
    case EventName.SubscriptionTrialing:
      return onSubscription(event.data, event.occurredAt);
    case EventName.CustomerCreated:
    case EventName.CustomerUpdated:
      return onCustomer(event.data, event.occurredAt);
    case EventName.TransactionCompleted:
      return onPayment(event.data);
  }
}

async function onSubscription(subscription: SubscriptionNotification, occurredAt: string) {
  const row = subscriptionRow(subscription, occurredAt);
  if (!row.userId) console.error("[billing] A plan has no account", row.subscriptionId);
  await saveSubscription(row);
}

const onCustomer = (customer: CustomerNotification, occurredAt: string) =>
  saveCustomer({ customerId: customer.id, email: customer.email, occurredAt });

/** A payment gives no access by itself: the plan's own messages do, renewals included. */
async function onPayment(transaction: TransactionNotification) {
  if (transaction.customerId) await ensureCustomer(transaction.customerId);
}

function subscriptionRow(subscription: SubscriptionNotification, occurredAt: string): SubscriptionRow {
  const price = subscription.items[0]?.price;
  if (!price) throw new Error(`Plan ${subscription.id} has no price`);
  // Set by our checkout, and says whose plan it is.
  const userId = (subscription.customData as { userId?: unknown } | null)?.userId;
  return {
    subscriptionId: subscription.id,
    userId: typeof userId === "string" && userId ? userId : null,
    customerId: subscription.customerId,
    priceId: price.id,
    productId: price.productId,
    status: subscription.status,
    periodEndsAt: subscription.currentBillingPeriod?.endsAt ?? null,
    scheduledChangeAction: subscription.scheduledChange?.action ?? null,
    scheduledChangeAt: subscription.scheduledChange?.effectiveAt ?? null,
    occurredAt,
  };
}
