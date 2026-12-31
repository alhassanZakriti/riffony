"use client";

import { useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { authHref } from "@/lib/auth/callback";
import type { CheckoutConfig } from "@/lib/billing/config";
import { formatDay } from "@/lib/billing/format";
import { BILLING } from "@/lib/product/billing";
import { loadPrices, openCheckout } from "./checkout";
import { loadPlan, usePlan } from "./plan-store";

/** How long to wait for Paddle to tell us about a payment: tries, two seconds apart. */
const CONFIRM_TRIES = 15;

/** Remembers a payment Paddle hasn't confirmed yet, so reloading the page doesn't offer to pay again. */
const PAID_KEY = "riffony-paid";
const PAID_FOR_MS = 15 * 60_000;

function notePayment(userId: string) {
  try {
    sessionStorage.setItem(PAID_KEY, JSON.stringify({ userId, at: Date.now() }));
  } catch {
    // Storage is blocked. The page still remembers until it is reloaded.
  }
}

function justPaid(userId: string) {
  try {
    const note = JSON.parse(sessionStorage.getItem(PAID_KEY) ?? "null") as { userId: string; at: number } | null;
    return note?.userId === userId && Date.now() - note.at < PAID_FOR_MS;
  } catch {
    return false;
  }
}

/** Prices and the way to pay, on the paid plan's panel. */
export function PlanCheckout({ config }: { config: CheckoutConfig }) {
  const plan = usePlan((s) => s.plan);
  const account = usePlan((s) => s.account);
  const [prices, setPrices] = useState<{ monthly: string; yearly: string }>(BILLING.paid.prices);
  /** Null until the browser has looked at the clock and the account. */
  const [open, setOpen] = useState<boolean | null>(null);
  const [paid, setPaid] = useState(false);

  useEffect(() => {
    let left = false;
    loadPrices(config).then((p) => !left && setPrices(p), () => {});
    void loadPlan().then((current) => {
      if (left) return;
      setPaid(current !== null && !current.managed && justPaid(current.userId));
      setOpen(Date.now() >= Date.parse(config.startsAt));
    });
    return () => {
      left = true;
    };
  }, [config]);

  const confirm = async (userId: string) => {
    notePayment(userId);
    setPaid(true);
    for (let i = 0; i < CONFIRM_TRIES; i++) {
      if ((await loadPlan())?.plan === "paid") {
        toast("Your plan is active. Practice as much as you like.");
        return;
      }
      await new Promise((done) => setTimeout(done, 2000));
    }
    toast("Payment received. Your plan can take a few minutes to start.");
  };

  const buy = async (priceId: string) => {
    // Asked again right before paying: another tab may have changed account, or paid already.
    const current = await loadPlan();
    if (!current || current.managed) return;
    try {
      await openCheckout(config, priceId, current, () => void confirm(current.userId));
    } catch {
      toast("Couldn’t open the checkout. Check your connection and try again.");
    }
  };

  return (
    <div className="mt-auto space-y-4">
      <p className="font-display text-3xl font-semibold tabular">
        {prices.monthly}
        <span className="ml-1 text-sm font-normal">a month</span>
      </p>
      <p className="text-sm">or {prices.yearly} a year</p>
      {open === false && <p className="text-base">Starts on {formatDay(config.startsAt)}. Everything is free until then.</p>}
      {open &&
        (plan?.managed ? (
          <ButtonLink href="/settings" variant="inverse" size="lg" className="w-full">
            Manage your plan
          </ButtonLink>
        ) : paid ? (
          <p role="status" className="text-base">
            Payment received. Your plan is starting, which can take a few minutes.
          </p>
        ) : plan ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {plan.until && (
              <p className="text-base sm:col-span-2">Everything is already free for you until {formatDay(plan.until)}.</p>
            )}
            <Button variant="inverse" size="lg" onClick={() => void buy(config.monthlyPriceId)}>
              Pay monthly
            </Button>
            <Button variant="inverse" size="lg" onClick={() => void buy(config.yearlyPriceId)}>
              Pay yearly
            </Button>
          </div>
        ) : account === "unknown" ? (
          <div role="status" className="space-y-3">
            <p className="text-base">Couldn’t load your plan. Check your connection and try again.</p>
            <Button variant="inverse" size="lg" className="w-full" onClick={() => void loadPlan()}>
              Try again
            </Button>
          </div>
        ) : (
          <ButtonLink href={authHref("/register", "/pricing")} variant="inverse" size="lg" className="w-full">
            Create an account to subscribe
          </ButtonLink>
        ))}
    </div>
  );
}
