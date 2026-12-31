import { billingConfig } from "@/lib/billing/config";
import { isFromPaddle, readSubscriptionEvent } from "@/lib/billing/webhook";
import { saveSubscription } from "@/lib/db/billing";

/** Paddle reports every change to a paid plan here. Anything but a 200 makes it try again later. */
export async function POST(request: Request) {
  const config = billingConfig();
  if (!config) return new Response(null, { status: 503 });

  // Signed as sent, so it is read as text before anything parses it.
  const body = await request.text();
  if (!isFromPaddle(body, request.headers.get("paddle-signature"), config.webhookSecret))
    return new Response(null, { status: 401 });

  try {
    const event = readSubscriptionEvent(JSON.parse(body));
    if (event) {
      if (!event.userId) console.error("[billing] A plan has no account", event.subscriptionId);
      await saveSubscription(event);
    }
  } catch (error) {
    console.error("[billing] Could not save a plan", error instanceof Error ? error.message : error);
    return new Response(null, { status: 500 });
  }
  return new Response(null, { status: 200 });
}
