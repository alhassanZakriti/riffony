import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { PlanCheckout } from "@/features/billing/plan-checkout";
import { EARLY_ACCOUNT_DAYS } from "@/lib/billing/access";
import { checkoutConfig } from "@/lib/billing/config";
import { formatDay } from "@/lib/billing/format";
import { BILLING } from "@/lib/product/billing";
import { cn } from "@/lib/utils";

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
      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <Plan plan={BILLING.free}>
          <ButtonLink href={BILLING.earlyAccess.href} size="lg" className="mt-auto w-full">
            {BILLING.earlyAccess.ctaLabel}
          </ButtonLink>
        </Plan>
        <Plan plan={BILLING.paid} highlighted>
          {checkout ? (
            <PlanCheckout config={config} />
          ) : (
            <ButtonLink href="/pricing" variant="inverse" size="lg" className="mt-auto w-full">
              See prices
            </ButtonLink>
          )}
        </Plan>
      </div>
      <p className="mt-5 text-sm text-muted">
        Paid plans renew until you cancel. Payments are handled by Paddle. Accounts made before {formatDay(config.startsAt)}{" "}
        keep everything for free for {EARLY_ACCOUNT_DAYS} days from that date.
      </p>
    </section>
  );
}

function Plan({
  plan,
  highlighted = false,
  children,
}: {
  plan: { name: string; description: string; features: readonly string[] };
  highlighted?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col rounded-2xl p-6",
        highlighted ? "bg-brand text-brand-fg" : "bg-surface ring-1 ring-line ring-inset",
      )}
    >
      <h3 className="font-display text-xl font-semibold">{plan.name}</h3>
      <p className="mt-1 text-sm">{plan.description}</p>
      <ul className="mt-5 mb-6 space-y-2">
        {plan.features.map((feature) => (
          <li key={feature} className="flex gap-2 text-sm">
            <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
            {feature}
          </li>
        ))}
      </ul>
      {children}
    </div>
  );
}
