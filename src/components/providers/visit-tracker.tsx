"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { readOrigin, type Origin } from "@/lib/visits/origin";
import { ORIGIN_KEY, storedOrigin } from "@/lib/visits/stored-origin";

const send = (url: string, origin: Origin) =>
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(origin),
    keepalive: true,
  });

/** Counts visits by people who are signed out, and notes where new accounts came from. */
export function VisitTracker() {
  const hydrated = useAppStore((s) => s.hydrated);
  const account = useAppStore((s) => s.progressOwnerId);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (!account) {
        if (sessionStorage.getItem(ORIGIN_KEY)) return;
        const origin = readOrigin(location.href, document.referrer);
        sessionStorage.setItem(ORIGIN_KEY, JSON.stringify(origin));
        send("/api/visits", origin).catch(() => {});
        return;
      }
      const origin = storedOrigin();
      // Marked as handled first: once per tab is enough, whatever the answer.
      sessionStorage.setItem(ORIGIN_KEY, "null");
      if (origin) send("/api/signup-source", origin).catch(() => {});
    } catch {
      // Storage is blocked. Being counted is never worth an error.
    }
  }, [hydrated, account]);

  return null;
}
