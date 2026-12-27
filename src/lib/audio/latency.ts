import { median, stdDev } from "@/lib/utils";

/** Largest correction offered, enough for most Bluetooth headphones. */
export const MAX_LATENCY_MS = 250;

/**
 * Correction to add to every tap, from how far taps landed from a click the player could hear.
 * Null when there are too few taps, or they are too uneven to trust.
 */
export function latencyFromTaps(deviations: number[]): number | null {
  if (deviations.length < 8 || stdDev(deviations) > 60) return null;
  const correction = -Math.round(median(deviations));
  return Math.min(MAX_LATENCY_MS, Math.max(-MAX_LATENCY_MS, correction)) || 0;
}
