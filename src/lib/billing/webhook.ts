import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/** Old messages can't be sent again after this. */
const MAX_AGE_MS = 5 * 60_000;

/** Whether Paddle signed this exact body. The header reads `ts=…;h1=…`, with a second h1 while a secret is replaced. */
export function isFromPaddle(body: string, header: string | null, secret: string, now = Date.now()): boolean {
  const parts = (header ?? "").split(";").map((part) => part.trim().split("="));
  const ts = parts.find(([key]) => key === "ts")?.[1];
  if (!ts || !/^\d+$/.test(ts) || Math.abs(now - Number(ts) * 1000) > MAX_AGE_MS) return false;
  const expected = createHmac("sha256", secret).update(`${ts}:${body}`).digest();
  return parts.some(([key, value]) => {
    if (key !== "h1" || !value) return false;
    const given = Buffer.from(value, "hex");
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

const time = z.iso.datetime({ offset: true });
const eventSchema = z.object({
  occurred_at: time,
  data: z.object({
    id: z.string(),
    status: z.string(),
    customer_id: z.string(),
    custom_data: z.record(z.string(), z.unknown()).nullish(),
    current_billing_period: z.object({ ends_at: time }).nullish(),
    scheduled_change: z.object({ action: z.string(), effective_at: time }).nullish(),
    items: z.array(z.object({ price: z.object({ id: z.string() }) })).min(1),
  }),
});

export interface SubscriptionEvent {
  subscriptionId: string;
  userId: string | null;
  customerId: string;
  priceId: string;
  status: string;
  periodEndsAt: string | null;
  endsAt: string | null;
  occurredAt: string;
}

/** The parts of a `subscription.*` message we keep, or null for any other kind. Throws if one can't be read. */
export function readSubscriptionEvent(message: unknown): SubscriptionEvent | null {
  const type = (message as { event_type?: unknown } | null)?.event_type;
  if (typeof type !== "string" || !type.startsWith("subscription.")) return null;
  const { occurred_at, data } = eventSchema.parse(message);
  const userId = data.custom_data?.userId;
  return {
    subscriptionId: data.id,
    userId: typeof userId === "string" && userId ? userId : null,
    customerId: data.customer_id,
    priceId: data.items[0].price.id,
    status: data.status,
    periodEndsAt: data.current_billing_period?.ends_at ?? null,
    endsAt: data.scheduled_change?.action === "cancel" ? data.scheduled_change.effective_at : null,
    occurredAt: occurred_at,
  };
}
