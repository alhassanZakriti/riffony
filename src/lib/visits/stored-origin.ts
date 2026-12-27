import type { Origin } from "@/lib/visits/origin";

/** Kept for this tab only, so a sign-up can be matched to the visit that led to it. */
export const ORIGIN_KEY = "riffony-visit";

export function storedOrigin(): Origin | null {
  try {
    return JSON.parse(sessionStorage.getItem(ORIGIN_KEY) ?? "null") as Origin | null;
  } catch {
    return null;
  }
}
