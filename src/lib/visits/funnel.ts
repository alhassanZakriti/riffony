/** What someone signed out can do on the way to an account. Visits and accounts are counted elsewhere. */
export const FUNNEL_STEPS = ["try_started", "try_finished", "signup_viewed"] as const;
export type FunnelStep = (typeof FUNNEL_STEPS)[number];

/** The things you can try without an account. */
export const TRIES = ["timing_test", "fretboard", "song"] as const;
export type Try = (typeof TRIES)[number];
