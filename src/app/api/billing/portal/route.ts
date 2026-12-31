import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { billingConfig } from "@/lib/billing/config";
import { paddleServer } from "@/lib/billing/paddle";
import { loadSubscription } from "@/lib/db/billing";

/**
 * A one-time link to Paddle's own page, where people change their card, get invoices or cancel.
 * The customer comes from the signed-in account's own plan. Nothing in the request can name another.
 */
export async function POST() {
  const { data: session } = await auth.getSession();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const config = billingConfig();
  const subscription = config && (await loadSubscription(session.user.id));
  if (!subscription) return NextResponse.json({ error: "No plan" }, { status: 404 });

  try {
    const session = await paddleServer(config).customerPortalSessions.create(subscription.customerId, [subscription.id]);
    return NextResponse.json({ url: session.urls.general.overview });
  } catch (error) {
    console.error("[billing] Could not open the plan page", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Paddle is unavailable" }, { status: 502 });
  }
}
