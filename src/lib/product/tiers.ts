import type { PaddleEnvironment } from "@/lib/billing/config";

export type BillingPeriod = "month" | "year";

export interface Tier {
  name: "Starter" | "Pro" | "Advanced";
  description: string;
  features: string[];
  /** From Paddle → Catalog. A tier can't be bought while either is empty. */
  priceId: Record<BillingPeriod, string>;
}

/** The tier shown on the brand panel. */
export const FEATURED_TIER: Tier["name"] = "Pro";

/** True of every paid plan: the app has one paid level, so each tier unlocks the same thing. See docs/payments.md. */
const EVERY_PLAN = ["As many sessions as you want", "Everything in Free", "Cancel any time from your settings"];

/** The paid tiers, with the live account's price IDs. Amounts live in Paddle only. */
const TIERS: Tier[] = [
  {
    name: "Starter",
    description: "Unlimited practice at the lowest price.",
    features: [...EVERY_PLAN],
    priceId: { month: "pri_01mb6xmverc24846yjhrn2va1c", year: "pri_01mb6xp2f3st9gyee169r8hdxx" },
  },
  {
    name: "Pro",
    description: "For practicing as long as you like.",
    features: [...EVERY_PLAN],
    priceId: { month: "pri_01mb4sx4v1qsfyd83annrsfyst", year: "pri_01mb4sy1vrc5xzbcv9e4ed4k6f" },
  },
  {
    name: "Advanced",
    description: "Unlimited practice, and a bigger contribution to Riffony.",
    features: [...EVERY_PLAN],
    priceId: { month: "pri_01mb6xq1f462nnnc3fpsbn5m3q", year: "pri_01mb6xqzvhcsf6r4r10nhbmexp" },
  },
];

/** A sandbox account has its own price IDs, used when PADDLE_ENVIRONMENT is `sandbox`. */
const SANDBOX_PRICE_IDS: Record<Tier["name"], Tier["priceId"]> = {
  Starter: { month: "", year: "" },
  Pro: { month: "", year: "" },
  Advanced: { month: "", year: "" },
};

export const tiersFor = (environment: PaddleEnvironment): Tier[] =>
  environment === "production" ? TIERS : TIERS.map((tier) => ({ ...tier, priceId: SANDBOX_PRICE_IDS[tier.name] }));
