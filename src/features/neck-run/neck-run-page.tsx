"use client";

import { Skeleton } from "@/components/ui/controls";
import { useHydrated } from "@/hooks/use-hydrated";
import { NeckRunSession } from "./neck-run-session";

export function NeckRunPage() {
  const hydrated = useHydrated();
  if (!hydrated) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-96" />
      </div>
    );
  }
  return (
    <div className="skill-fretboard">
      <NeckRunSession />
    </div>
  );
}
