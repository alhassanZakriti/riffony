import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { billingConfig } from "@/lib/billing/config";
import { loadSubscription } from "@/lib/db/billing";

const API = { sandbox: "https://sandbox-api.paddle.com", production: "https://api.paddle.com" };

/** A one-time link to Paddle's own page, where people change their card, get invoices or cancel. */
export async function POST() {
  const { data: session } = await auth.getSession();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const config = billingConfig();
  const subscription = config && (await loadSubscription(session.user.id));
  if (!subscription) return NextResponse.json({ error: "No plan" }, { status: 404 });

  try {
    const response = await fetch(`${API[config.environment]}/customers/${subscription.customerId}/portal-sessions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ subscription_ids: [subscription.id] }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`Paddle answered ${response.status}`);
    const { data } = (await response.json()) as { data: { urls: { general: { overview: string } } } };
    return NextResponse.json({ url: data.urls.general.overview });
  } catch (error) {
    console.error("[billing] Could not open the plan page", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Paddle is unavailable" }, { status: 502 });
  }
}
