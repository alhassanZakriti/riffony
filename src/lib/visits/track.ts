import { useAppStore } from "@/lib/store";
import type { FunnelStep, Try } from "@/lib/visits/funnel";
import { readOrigin, type Origin } from "@/lib/visits/origin";

/** Both kept for this tab only, so a sign-up can be matched to the visit that led to it. */
const ORIGIN_KEY = "riffony-visit";
const STEPS_KEY = "riffony-steps";

function send(url: string, body: unknown) {
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => {});
}

export function storedOrigin(): Origin | null {
  try {
    return JSON.parse(sessionStorage.getItem(ORIGIN_KEY) ?? "null") as Origin | null;
  } catch {
    return null;
  }
}

/** Counts this visit once per tab. */
export function countVisit() {
  try {
    if (sessionStorage.getItem(ORIGIN_KEY)) return;
    const origin = readOrigin(location.href, document.referrer, navigator.userAgent);
    sessionStorage.setItem(ORIGIN_KEY, JSON.stringify(origin));
    send("/api/visits", origin);
  } catch {
    // Storage is blocked. Being counted is never worth an error.
  }
}

/** Notes which visit an account came from, once per tab, whatever the answer. */
export function countAccount() {
  const origin = storedOrigin();
  try {
    sessionStorage.setItem(ORIGIN_KEY, "null");
  } catch {
    return;
  }
  if (origin) send("/api/signup-source", origin);
}

/** Counts a step towards an account, once per visit, for people who are signed out. */
export function countStep(step: FunnelStep, tried: Try | null = null) {
  if (useAppStore.getState().progressOwnerId) return;
  countVisit();
  const origin = storedOrigin();
  if (!origin) return;
  try {
    const seen = (sessionStorage.getItem(STEPS_KEY) ?? "").split(",").filter(Boolean);
    if (seen.includes(step)) return;
    sessionStorage.setItem(STEPS_KEY, [...seen, step].join(","));
    send("/api/funnel", { step, tried, source: origin.source });
  } catch {
    // Storage is blocked, as above.
  }
}
