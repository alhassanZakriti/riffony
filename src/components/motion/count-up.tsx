"use client";

import { useEffect, useRef } from "react";
import { prefersStill } from "./still";

/** A number that runs up to its value once. Screen readers only ever get the final value. */
export function CountUp({ value, durationMs = 900 }: { value: number; durationMs?: number }) {
  const shown = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = shown.current;
    if (!el || prefersStill()) return;
    const decimals = String(value).split(".")[1]?.length ?? 0;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, now - start) / durationMs);
      el.textContent = t < 1 ? (value * (1 - (1 - t) ** 4)).toFixed(decimals) : String(value);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    tick(start);
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = String(value);
    };
  }, [value, durationMs]);

  return (
    <>
      <span ref={shown} aria-hidden>
        {value}
      </span>
      <span className="sr-only">{value}</span>
    </>
  );
}
