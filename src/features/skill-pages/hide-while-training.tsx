"use client";

import type { ReactNode } from "react";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

/** An exercise gets the whole screen while it runs. */
export function HideWhileTraining({ children, className }: { children: ReactNode; className?: string }) {
  const focusMode = useAppStore((s) => s.focusMode);
  return <div className={cn(className, focusMode && "hidden")}>{children}</div>;
}
