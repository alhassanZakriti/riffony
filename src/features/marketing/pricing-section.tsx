import { headers } from "next/headers";
import { Suspense } from "react";
import { Check } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { PlanPanel } from "@/features/billing/plan-panel";
import { TierPlans } from "@/features/billing/tier-plans";
import { EARLY_ACCOUNT_DAYS } from "@/lib/billing/access";
import { checkoutConfig, type CheckoutConfig } from "@/lib/billing/config";
import { visitorCountry } from "@/lib/billing/country";
import { formatDay } from "@/lib/billing/format";
import { BILLING } from "@/lib/product/billing";
import { FreePlanButton } from "./join";

/** `checkout` adds prices and payment, which load Paddle's script. Elsewhere the panel links to the pricing page. */
export function PricingSection({
  id = "pricing",
  as: Heading = "h2",
  checkout = false,
}: {
  id?: string;
  as?: "h1" | "h2";
  checkout?: boolean;
}) {
  const config = checkoutConfig();
  if (!config) {
    return (
      <section id={id} className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-20 sm:px-6 sm:pb-28">
        <div className="reveal grid gap-8 rounded-2xl bg-brand p-6 text-brand-fg sm:p-10 lg:grid-cols-[1.3fr_1fr] lg:items-center lg:gap-16">
          <div>
            <Heading className="heading-caps text-3xl sm:text-4xl">
              {BILLING.earlyAccess.title}
            </Heading>
            <p className="mt-4 max-w-lg text-lg">{BILLING.earlyAccess.description}</p>
            <ButtonLink href={BILLING.earlyAccess.href} variant="inverse" size="lg" className="mt-6">
              {BILLING.earlyAccess.ctaLabel}
            </ButtonLink>
          </div>
          <div>
            <ul className="space-y-3">
              {BILLING.earlyAccess.bullets.map((b) => (
                <li key={b} className="flex items-start gap-3 text-base">
                  <Check className="mt-0.5 size-5 shrink-0" aria-hidden />
                  {b}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm">{BILLING.earlyAccess.afterwards}</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id={id} className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-20 sm:px-6 sm:pb-28">
      <Heading className="heading-caps text-3xl sm:text-4xl">Pricing</Heading>
      {checkout ? (
        <div className="mt-8 space-y-4">
          <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-2xl bg-elevated/40" />}>
            <TierPlansHere config={config} />
          </Suspense>
          <PlanPanel plan={BILLING.free}>
            <FreePlanButton />
          </PlanPanel>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <PlanPanel plan={BILLING.free}>
            <FreePlanButton />
          </PlanPanel>
          <PlanPanel plan={BILLING.paid} highlighted>
            <ButtonLink href="/pricing" variant="inverse" size="lg" className="mt-auto w-full">
              See prices
            </ButtonLink>
          </PlanPanel>
        </div>
      )}
      <p className="mt-5 text-sm text-muted">
        Paid plans renew until you cancel. Payments are handled by Paddle. Accounts made before {formatDay(config.startsAt)}{" "}
        keep everything for free for {EARLY_ACCOUNT_DAYS} days from that date.
      </p>
    </section>
  );
}

/** Waits for the request, which says where the visitor is. */
async function TierPlansHere({ config }: { config: CheckoutConfig }) {
  return <TierPlans config={config} country={visitorCountry(await headers())} />;
}
