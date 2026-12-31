import { billingConfig } from "@/lib/billing/config";
import { paddleServer } from "@/lib/billing/paddle";
import { handlePaddleEvent, readPaddleEvent } from "@/lib/billing/webhook";

/** Paddle reports every change to a paid plan here. Anything but a 2xx makes it try again later. */
export async function POST(request: Request) {
  const config = billingConfig();
  if (!config) return new Response(null, { status: 503 });

  // Signed as sent, so it is read as text and nothing parses it before the check.
  const body = await request.text();
  try {
    const event = await readPaddleEvent(paddleServer(config), body, config.webhookSecret, request.headers.get("paddle-signature"));
    if (!event) {
      console.error("[billing] Turned away a message without a valid signature");
      return new Response(null, { status: 401 });
    }
    await handlePaddleEvent(event);
  } catch (error) {
    console.error("[billing] Could not save a message from Paddle", error instanceof Error ? error.message : error);
    return new Response(null, { status: 500 });
  }
  return new Response(null, { status: 200 });
}
