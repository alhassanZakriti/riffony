"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { countAccount, countVisit } from "@/lib/visits/track";

/** Counts visits by people who are signed out, and notes where new accounts came from. */
export function VisitTracker() {
  const hydrated = useAppStore((s) => s.hydrated);
  const account = useAppStore((s) => s.progressOwnerId);

  useEffect(() => {
    if (!hydrated) return;
    if (account) countAccount();
    else countVisit();
  }, [hydrated, account]);

  return null;
}
