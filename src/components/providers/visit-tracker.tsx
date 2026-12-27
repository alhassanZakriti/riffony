"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { readOrigin, type Origin } from "@/lib/visits/origin";

/** Kept for this tab only, so a sign-up can be matched to the visit that led to it. */
const KEY = "riffony-visit";

const send = (url: string, origin: Origin) =>
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(origin),
    keepalive: true,
  });

function stored(): Origin | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Origin | null;
  } catch {
    return null;
  }
}

/** Counts visits by people who are signed out, and notes where new accounts came from. */
export function VisitTracker() {
  const hydrated = useAppStore((s) => s.hydrated);
  const account = useAppStore((s) => s.progressOwnerId);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (!account) {
        if (sessionStorage.getItem(KEY)) return;
        const origin = readOrigin(location.href, document.referrer);
        sessionStorage.setItem(KEY, JSON.stringify(origin));
        send("/api/visits", origin).catch(() => {});
        return;
      }
      const origin = stored();
      // Marked as handled first: once per tab is enough, whatever the answer.
      sessionStorage.setItem(KEY, "null");
      if (origin) send("/api/signup-source", origin).catch(() => {});
    } catch {
      // Storage is blocked. Being counted is never worth an error.
    }
  }, [hydrated, account]);

  return null;
}
