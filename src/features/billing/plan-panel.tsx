import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** One plan, with its price or button as children. */
export function PlanPanel({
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
