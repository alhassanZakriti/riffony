"use client";

import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * The highlight behind the current item, which slides when the choice changes. Put it first inside
 * a `relative isolate` parent and mark the current item with `data-current`.
 */
export function Glider({ watch, className }: { watch: string | number | boolean; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;

    const place = (slide: boolean) => {
      const item = parent.querySelector<HTMLElement>("[data-current=true]");
      if (!item) {
        el.style.opacity = "0";
        return;
      }
      // Nothing to slide from the first time, or when the layout itself moved.
      const jump = !slide || el.style.opacity !== "1";
      if (jump) el.style.transition = "none";
      const from = parent.getBoundingClientRect();
      const box = item.getBoundingClientRect();
      const x = box.left - from.left - parent.clientLeft + parent.scrollLeft;
      const y = box.top - from.top - parent.clientTop + parent.scrollTop;
      el.style.transform = `translate(${x}px, ${y}px)`;
      el.style.width = `${box.width}px`;
      el.style.height = `${box.height}px`;
      el.style.opacity = "1";
      if (jump) {
        void el.offsetWidth;
        el.style.transition = "";
      }
    };

    place(true);
    let first = true;
    const resized = new ResizeObserver(() => {
      if (!first) place(false);
      first = false;
    });
    resized.observe(parent);
    return () => resized.disconnect();
  }, [watch]);

  return <span ref={ref} aria-hidden className={cn("glider", className)} style={{ opacity: 0 }} />;
}
