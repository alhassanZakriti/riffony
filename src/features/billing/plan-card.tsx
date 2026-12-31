"use client";

import { useEffect, useState } from "react";
import { Caps } from "@/components/training/caps";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import type { PlanStatus } from "@/app/api/billing/route";
import { formatDay } from "@/lib/billing/format";
import { loadPlan, usePlan } from "./plan-store";

function describe(plan: PlanStatus) {
  if (plan.paymentFailed) return "Your last payment didn’t go through. Update your card to keep unlimited practice.";
  if (plan.plan === "paid") {
    if (plan.endsAt) return `Unlimited practice until ${formatDay(plan.endsAt)}. It won’t renew.`;
    return plan.renewsAt ? `Unlimited practice. Renews on ${formatDay(plan.renewsAt)}.` : "Unlimited practice.";
  }
  if (plan.until) return `Everything is free for you until ${formatDay(plan.until)}.`;
  return `Free, with ${plan.freeSessions} sessions a day.`;
}

/** Shown in settings once Riffony has paid plans. */
export function PlanCard() {
  const plan = usePlan((s) => s.plan);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    void loadPlan();
    // Coming back from Paddle's page can restore this one as it was left.
    const restored = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setOpening(false);
      void loadPlan();
    };
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, []);

  if (!plan) return null;

  const manage = async () => {
    setOpening(true);
    try {
      const response = await fetch("/api/billing/portal", { method: "POST" });
      if (!response.ok || response.redirected) throw new Error("No link");
      location.assign(((await response.json()) as { url: string }).url);
    } catch {
      toast("Couldn’t open your plan. Try again in a moment.");
      setOpening(false);
    }
  };

  return (
    <Card>
      <CardHeader
        title={<Caps>Plan</Caps>}
        description={describe(plan)}
        action={
          plan.managed ? (
            <Button disabled={opening} onClick={() => void manage()}>
              {opening ? "Opening…" : "Manage plan"}
            </Button>
          ) : (
            <ButtonLink href="/pricing">See plans</ButtonLink>
          )
        }
      />
      <CardBody className="pt-0" />
    </Card>
  );
}
