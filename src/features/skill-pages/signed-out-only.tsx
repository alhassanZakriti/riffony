"use client";

import type { ReactNode } from "react";
import { useHydrated } from "@/hooks/use-hydrated";
import { useAppStore } from "@/lib/store";

/** For pages everyone shares: people with an account came for the tool, not to read about it. */
export function SignedOutOnly({ children }: { children: ReactNode }) {
  const signedIn = useAppStore((s) => s.progressOwnerId !== null);
  return useHydrated() && signedIn ? null : children;
}
