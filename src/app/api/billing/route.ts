import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { accessFor, FREE_SESSIONS_PER_DAY, isPaid, isRunning, type Access } from "@/lib/billing/access";
import { billingConfig } from "@/lib/billing/config";
import { loadSubscription } from "@/lib/db/billing";

export interface PlanStatus extends Access {
  userId: string;
  email: string;
  freeSessions: number;
  /** Has a plan at Paddle to manage, even if it is paused. */
  managed: boolean;
  paymentFailed: boolean;
  renewsAt: string | null;
  endsAt: string | null;
}

/** The signed-in account's plan, or null while Riffony has no paid plans. */
export async function GET() {
  const { data: session } = await auth.getSession();
  const user = session?.user;
  if (!user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const config = billingConfig();
  if (!config) return NextResponse.json({ plan: null });

  const subscription = await loadSubscription(user.id);
  const paid = isPaid(subscription);
  const plan: PlanStatus = {
    ...accessFor({ createdAt: user.createdAt, subscription }, config.startsAt),
    userId: user.id,
    email: user.email,
    freeSessions: FREE_SESSIONS_PER_DAY,
    managed: isRunning(subscription),
    paymentFailed: subscription?.status === "past_due",
    renewsAt: paid ? (subscription?.periodEndsAt ?? null) : null,
    endsAt: paid ? (subscription?.endsAt ?? null) : null,
  };
  return NextResponse.json({ plan });
}
