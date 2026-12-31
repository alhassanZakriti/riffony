import { create } from "zustand";
import type { PlanStatus } from "@/app/api/billing/route";
import { sessionsToday } from "@/lib/billing/access";
import { useAppStore } from "@/lib/store";

interface PlanState {
  /** Null while unknown, signed out, or while Riffony has no paid plans. */
  plan: PlanStatus | null;
  /** What the last look at the account found. "unknown" is a failed request. */
  account: "unknown" | "signed-out" | "signed-in";
  /** Whether today's free practice is used up and we just said so. */
  limitShown: boolean;
}

export const usePlan = create<PlanState>(() => ({ plan: null, account: "unknown", limitShown: false }));

export async function loadPlan(): Promise<PlanStatus | null> {
  let plan: PlanStatus | null = null;
  let account: PlanState["account"] = "unknown";
  try {
    const response = await fetch("/api/billing", { cache: "no-store" });
    // Signed-out requests are redirected to the login page.
    if (response.redirected || response.status === 401) account = "signed-out";
    else if (response.ok) {
      plan = ((await response.json()) as { plan: PlanStatus | null }).plan;
      account = "signed-in";
    }
  } catch {
    // Offline. Practice stays open rather than locking out someone who paid.
  }
  usePlan.setState({ plan, account });
  return plan;
}

/** Called as an exercise starts. False means today's free practice is used up, and the person is told. */
export function mayPractice(): boolean {
  const { plan } = usePlan.getState();
  if (!plan || plan.unlimited || sessionsToday(useAppStore.getState().sessions) < plan.freeSessions) return true;
  usePlan.setState({ limitShown: true });
  // They may have paid on another device since.
  void loadPlan();
  return false;
}
