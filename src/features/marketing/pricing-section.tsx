import { Check } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { BILLING, formatMoney } from "@/lib/product/billing";
import { cn } from "@/lib/utils";

export function PricingSection({ id = "pricing", as: Heading = "h2" }: { id?: string; as?: "h1" | "h2" }) {
  if (!BILLING.enabled || BILLING.plans.length === 0) {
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
            <p className="mt-5 text-sm">{BILLING.trial.afterTrial}</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id={id} className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-20 sm:px-6 sm:pb-28">
      <Heading className="heading-caps text-3xl sm:text-4xl">Pricing</Heading>
      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        {BILLING.plans.map((plan) => (
          <div
            key={plan.id}
            className={cn("flex flex-col rounded-2xl p-6",
              plan.highlighted ? "bg-brand text-brand-fg" : "bg-surface ring-1 ring-line ring-inset",
            )}
          >
            <h3 className="font-display text-xl font-semibold">{plan.name}</h3>
            <p className="mt-1 text-sm">{plan.description}</p>
            <p className="mt-4 font-display text-3xl font-semibold tabular">
              {plan.monthlyPriceCents == null ? "Custom" : formatMoney(plan.monthlyPriceCents, plan.currency)}
              {plan.monthlyPriceCents != null && <span className="ml-1 text-sm font-normal">a month</span>}
            </p>
            {plan.yearlyPriceCents != null && (
              <p className="text-sm">or {formatMoney(plan.yearlyPriceCents, plan.currency)} a year</p>
            )}
            <ul className="mt-5 mb-6 space-y-2">
              {plan.features.map((f) => (
                <li key={f.label} className="flex gap-2 text-sm">
                  <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {f.label}
                </li>
              ))}
            </ul>
            <ButtonLink href={plan.href} variant={plan.highlighted ? "inverse" : "secondary"} className="mt-auto w-full">
              {plan.ctaLabel}
            </ButtonLink>
          </div>
        ))}
      </div>
    </section>
  );
}
