/**
 * Billing & trial configuration.
 * Plans are empty until a payment provider is wired — do not invent prices in the UI.
 */
export interface PlanFeature {
  label: string;
  included: boolean;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  /** Monthly price in minor currency units (cents). Null = contact / free. */
  monthlyPriceCents: number | null;
  /** Yearly price in minor currency units. Null if yearly not offered. */
  yearlyPriceCents: number | null;
  currency: "USD" | "EUR";
  trialDays: number | null;
  features: PlanFeature[];
  ctaLabel: string;
  /** Where the plan CTA should send the user. */
  href: string;
  highlighted?: boolean;
}

export const BILLING = {
  /** Flip when Stripe (or similar) is connected. */
  enabled: false,
  currency: "USD" as const,
  trial: {
    enabled: true,
    /** Null = open-ended local access while billing is disabled. */
    days: null as number | null,
    requiresPaymentMethod: false,
    accessSummary: "Tempo, fingers, notes, fretboard and voice, at every level.",
    afterTrial: "If paid plans arrive later, joining one will be your choice.",
  },
  plans: [] as SubscriptionPlan[],
  /**
   * Shown when `plans` is empty / billing disabled.
   * Keep honest — no fabricated dollar amounts.
   */
  earlyAccess: {
    title: "Free while in early access",
    description:
      "Everything is open while we build. Make an account and your progress follows you to any device.",
    ctaLabel: "Start free",
    href: "/register",
    bullets: [
      "All five skills",
      "A new puzzle every day",
      "Scores, streaks and full history",
      "No card needed",
    ],
  },
} as const;

export function formatMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(
    cents / 100,
  );
}
