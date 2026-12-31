"use client";

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Dialog } from "@/features/songs/dialog";
import { loadPlan, usePlan } from "./plan-store";

/** Loads the account's plan for the training pages, and says so when today's free practice is used up. */
export function LimitDialog() {
  const plan = usePlan((s) => s.plan);
  const shown = usePlan((s) => s.limitShown);
  const close = () => usePlan.setState({ limitShown: false });

  useEffect(() => {
    void loadPlan();
    return close;
  }, []);

  if (!shown || !plan || plan.unlimited) return null;
  return (
    <Dialog title="That’s today’s free practice" onClose={close}>
      <p className="mt-1 text-base text-muted">
        You’ve finished {plan.freeSessions} sessions today. You get {plan.freeSessions} more tomorrow, or practice as much
        as you like on a paid plan.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <ButtonLink href="/pricing" variant="primary">
          See plans
        </ButtonLink>
        <Button onClick={close}>Not now</Button>
      </div>
    </Dialog>
  );
}
