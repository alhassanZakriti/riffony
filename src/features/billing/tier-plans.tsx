"use client";

import { useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { toast } from "@/components/ui/toast";
import { authHref } from "@/lib/auth/callback";
import type { CheckoutConfig } from "@/lib/billing/config";
import { formatDay } from "@/lib/billing/format";
import { FEATURED_TIER, tiersFor, type BillingPeriod } from "@/lib/product/tiers";
import { loadPrices, openCheckout } from "./checkout";
import { justPaid, notePayment } from "./payment-note";
import { PlanPanel } from "./plan-panel";
import { loadPlan, usePlan } from "./plan-store";

const PERIODS: { value: BillingPeriod; label: string }[] = [
  { value: "month", label: "Monthly" },
  { value: "year", label: "Yearly" },
];

/** The paid tiers, with prices for the visitor's country and the way to pay. */
export function TierPlans({ config, country }: { config: CheckoutConfig; country: string | null }) {
  const plan = usePlan((s) => s.plan);
  const account = usePlan((s) => s.account);
  const [period, setPeriod] = useState<BillingPeriod>("month");
  const [prices, setPrices] = useState<Record<string, string> | "loading" | "failed">("loading");
  /** Null until the browser has looked at the clock and the account. */
  const [open, setOpen] = useState<boolean | null>(null);
  const [paid, setPaid] = useState(false);
  const [opening, setOpening] = useState(false);

  const tiers = tiersFor(config.environment);

  useEffect(() => {
    let left = false;
    const ids = tiersFor(config.environment).flatMap((tier) => Object.values(tier.priceId)).filter(Boolean);
    if (ids.length)
      loadPrices(config, ids, country).then(
        (found) => !left && setPrices(found),
        () => !left && setPrices("failed"),
      );
    void loadPlan().then((current) => {
      if (left) return;
      setPaid(current !== null && !current.managed && justPaid(current.userId));
      setOpen(Date.now() >= Date.parse(config.startsAt));
    });
    return () => {
      left = true;
    };
  }, [config, country]);

  const subscribe = async (priceId: string) => {
    setOpening(true);
    try {
      // Asked again right before paying: another tab may have changed account, or paid already.
      const current = await loadPlan();
      if (!current) {
        if (usePlan.getState().account === "unknown") throw new Error("No account");
        return;
      }
      if (current.managed) return;
      await openCheckout(config, priceId, current, () => {
        notePayment(current.userId);
        setPaid(true);
      });
    } catch {
      toast("Couldn’t open the checkout. Check your connection and try again.");
    } finally {
      setOpening(false);
    }
  };

  const canBuy = open && !plan?.managed && !paid;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Segmented label="Billing period" value={period} options={PERIODS} onChange={setPeriod} />
        {open === false && (
          <p className="text-base text-muted">Paid plans start on {formatDay(config.startsAt)}. Everything is free until then.</p>
        )}
        {open && plan?.managed && (
          <>
            <p className="text-base text-muted">You already have a paid plan.</p>
            <ButtonLink href="/settings">Manage your plan</ButtonLink>
          </>
        )}
        {open && !plan?.managed && paid && (
          <p role="status" className="text-base text-muted">
            Payment received. Your plan is starting, which can take a few minutes.
          </p>
        )}
        {canBuy && plan?.until && (
          <p className="text-base text-muted">Everything is already free for you until {formatDay(plan.until)}.</p>
        )}
        {canBuy && !plan && account === "unknown" && (
          <div role="status" className="flex flex-wrap items-center gap-3">
            <p className="text-base text-muted">Couldn’t load your account. Check your connection and try again.</p>
            <Button onClick={() => void loadPlan()}>Try again</Button>
          </div>
        )}
        {prices === "failed" && (
          <div role="status" className="flex flex-wrap items-center gap-3">
            <p className="text-base text-muted">Couldn’t load prices.</p>
            {/* Paddle's loader remembers a failed script, so only a fresh page can try again. */}
            <Button onClick={() => location.reload()}>Reload the page</Button>
          </div>
        )}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        {tiers.map((tier) => {
          const priceId = tier.priceId[period];
          const total = typeof prices === "object" ? prices[priceId] : undefined;
          const featured = tier.name === FEATURED_TIER;
          const button = { variant: featured ? "inverse" : "secondary", size: "lg", className: "w-full" } as const;
          return (
            <PlanPanel key={tier.name} plan={tier} highlighted={featured}>
              <div className="mt-auto space-y-4">
                <p className="flex min-h-9 items-baseline font-display text-3xl font-semibold tabular" aria-live="polite">
                  {total ? (
                    <>
                      {total}
                      <span className="ml-1 text-sm font-normal">a {period}</span>
                    </>
                  ) : priceId && prices === "loading" ? (
                    <span className="h-8 w-28 animate-pulse self-center rounded-md bg-current/15">
                      <span className="sr-only">Loading price</span>
                    </span>
                  ) : (
                    <span className="text-base font-normal">{priceId ? "Price unavailable" : "Not available yet"}</span>
                  )}
                </p>
                {canBuy &&
                  (account === "signed-out" && priceId ? (
                    <ButtonLink href={authHref("/register", "/pricing")} {...button} aria-label={`Create an account to get ${tier.name}`}>
                      Create an account to subscribe
                    </ButtonLink>
                  ) : (
                    <Button
                      {...button}
                      disabled={!plan || !total || opening}
                      aria-label={`Subscribe to ${tier.name}`}
                      onClick={() => void subscribe(priceId)}
                    >
                      Subscribe
                    </Button>
                  ))}
              </div>
            </PlanPanel>
          );
        })}
      </div>
    </div>
  );
}
