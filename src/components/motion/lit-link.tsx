"use client";

import Link from "next/link";
import type { ComponentProps, PointerEvent } from "react";
import { cn } from "@/lib/utils";

const follow = (e: PointerEvent<HTMLElement>) => {
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--lx", `${e.clientX - box.left}px`);
  e.currentTarget.style.setProperty("--ly", `${e.clientY - box.top}px`);
};

/** A card that is a link: light in the skill's colour follows the pointer across it. */
export function LitLink({ className, ...props }: ComponentProps<typeof Link>) {
  return <Link onPointerMove={follow} className={cn("lit relative", className)} {...props} />;
}
