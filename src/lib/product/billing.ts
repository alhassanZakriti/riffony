import { FREE_SESSIONS_PER_DAY } from "@/lib/billing/access";

/** What the pricing section says. */
export const BILLING = {
  /** Shown until paid plans are set up. */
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
    afterwards: "If paid plans arrive later, joining one will be your choice.",
  },
  free: {
    name: "Free",
    description: "For a short practice every day.",
    features: [
      `${FREE_SESSIONS_PER_DAY} sessions a day across all skills`,
      "Tuner, songs and the daily puzzle without a limit",
      "Scores, streaks and full history",
      "No card needed",
    ],
  },
  paid: {
    name: "Unlimited",
    /** Shown until Paddle answers with the price in the visitor's currency. Keep the same as the prices in Paddle. */
    prices: { monthly: "$4.99", yearly: "$49.99" },
    description: "For practicing as long as you like.",
    features: ["As many sessions as you want", "Everything in Free", "Cancel any time from your settings"],
  },
} as const;
