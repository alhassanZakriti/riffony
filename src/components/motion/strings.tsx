"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { prefersStill } from "./still";

const WIDTH = 1000;
const GAP = 14;
/** How fast a plucked string dies away, per second. */
const DECAY = 1.9;
const SETTLED = 0.15;

interface Ring {
  size: number;
  at: number;
  since: number;
}

/**
 * Guitar strings that ring once when they come into view, and again wherever the pointer crosses
 * them. Decorative. Colour comes from the text colour.
 */
export function Strings({
  count = 6,
  strength = 1,
  delay = 0,
  className,
}: {
  count?: number;
  /** 0 to 1: how hard the opening strum is. */
  strength?: number;
  /** Milliseconds between coming into view and the strum. */
  delay?: number;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const height = GAP * (count + 1);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const rings: (Ring | null)[] = Array.from({ length: count }, () => null);
    const timers: number[] = [];
    let frame = 0;
    let last: number | null = null;

    const draw = (now: number) => {
      let ringing = false;
      rings.forEach((ring, i) => {
        const path = paths.current[i];
        if (!ring || !path) return;
        const y = GAP * (i + 1);
        const t = Math.max(0, now - ring.since) / 1000;
        const size = ring.size * Math.exp(-DECAY * t);
        if (size < SETTLED) {
          rings[i] = null;
          path.setAttribute("d", `M0 ${y}H${WIDTH}`);
          path.style.opacity = "";
          return;
        }
        ringing = true;
        // Thinner strings, at the top, swing faster.
        const bend = size * Math.cos(2 * Math.PI * (9 - i * 0.8) * t);
        path.setAttribute("d", `M0 ${y}Q${ring.at * WIDTH} ${y + bend * 2} ${WIDTH} ${y}`);
        path.style.opacity = String(Math.min(1, 0.35 + size / 8));
      });
      frame = ringing ? requestAnimationFrame(draw) : 0;
    };
    const pluck = (i: number, size: number, at: number) => {
      rings[i] = { size, at: Math.min(0.9, Math.max(0.1, at)), since: performance.now() };
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        if (prefersStill() || strength <= 0) return;
        for (let i = 0; i < count; i++) {
          timers.push(window.setTimeout(() => pluck(count - 1 - i, 3 + 6 * strength, 0.3), delay + i * 55));
        }
      },
      { threshold: 0.5 },
    );
    seen.observe(el);

    // On the window, so strings lying under other content still answer the pointer.
    const onMove = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const y = ((e.clientY - box.top) / box.height) * height;
      const inside = e.clientX >= box.left && e.clientX <= box.right && y > -height && y < height * 2;
      const from = last;
      last = inside ? y : null;
      if (!inside || from === null || prefersStill()) return;
      for (let i = 0; i < count; i++) {
        const line = GAP * (i + 1);
        if (from < line === y < line) continue;
        pluck(i, Math.min(9, 3 + Math.abs(y - from) / 4), (e.clientX - box.left) / box.width);
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      seen.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, [count, delay, height, strength]);

  return (
    <div ref={root} aria-hidden className={cn("pointer-events-none", className)} style={{ height }}>
      <svg viewBox={`0 0 ${WIDTH} ${height}`} preserveAspectRatio="none" className="size-full overflow-visible">
        {Array.from({ length: count }, (_, i) => (
          <path
            key={i}
            ref={(p) => {
              paths.current[i] = p;
            }}
            d={`M0 ${GAP * (i + 1)}H${WIDTH}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={1 + i * 0.3}
            vectorEffect="non-scaling-stroke"
            className="opacity-35"
          />
        ))}
      </svg>
    </div>
  );
}
