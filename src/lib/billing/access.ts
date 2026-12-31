import { dayKey } from "@/lib/utils";

/** Finished exercises a day without a paid plan. */
export const FREE_SESSIONS_PER_DAY = 5;
/** How long accounts made before paid plans started keep everything for free. */
export const EARLY_ACCOUNT_DAYS = 90;

const DAY_MS = 24 * 60 * 60_000;

export interface Subscription {
  status: string;
  /** When the paid period ends, or renews. */
  periodEndsAt: string | null;
  /** Set once it is due to be cancelled. */
  endsAt: string | null;
}

export interface Access {
  unlimited: boolean;
  /** "early" is an account from before paid plans, or any account until they start. */
  plan: "paid" | "early" | "free";
  /** When "early" runs out. */
  until: string | null;
}

/** Paddle keeps retrying a failed payment while past due, and cancels the plan itself if that never works. */
const PAID = ["active", "trialing", "past_due"];
export const isPaid = (subscription: Subscription | null) => PAID.includes(subscription?.status ?? "");

/** Still exists at Paddle, paused ones included, so it is managed there and never bought a second time. */
export const isRunning = (subscription: Subscription | null) => Boolean(subscription) && subscription?.status !== "canceled";

export function accessFor(
  account: { createdAt: Date | string; subscription: Subscription | null },
  startsAt: string,
  now = Date.now(),
): Access {
  if (isPaid(account.subscription)) return { unlimited: true, plan: "paid", until: null };
  const start = Date.parse(startsAt);
  const joinedBefore = new Date(account.createdAt).getTime() < start;
  const until = joinedBefore ? start + EARLY_ACCOUNT_DAYS * DAY_MS : start;
  if (now < until) return { unlimited: true, plan: "early", until: new Date(until).toISOString() };
  return { unlimited: false, plan: "free", until: null };
}

/** Counted by the player's own calendar day, like streaks. The timing test on the homepage is free for everyone. */
export const sessionsToday = (sessions: { startedAt: string; exercise: string }[], now = new Date()) =>
  sessions.filter((s) => s.exercise !== "tempo-test" && dayKey(s.startedAt) === dayKey(now)).length;
