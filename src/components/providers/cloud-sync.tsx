"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { progressSync } from "@/lib/store/progress-sync";

const isAuthPage = (pathname: string) => pathname === "/login" || pathname === "/register";

/** Pulls cloud progress on sign-in and pushes local changes while authenticated. */
export function CloudSync() {
  const hydrated = useAppStore((s) => s.hydrated);
  const onAuthPage = isAuthPage(usePathname());
  const pulled = useRef(false);

  // Signing in is a client-side navigation, so leaving an auth page needs a fresh pull.
  useEffect(() => {
    if (!hydrated) return;
    if (onAuthPage) {
      pulled.current = false;
      return;
    }
    if (pulled.current) return;
    pulled.current = true;
    void progressSync.pull();
  }, [hydrated, onAuthPage]);

  useEffect(() => {
    if (!hydrated) return;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const unsub = useAppStore.subscribe((state, prev) => {
      if (
        state.sessions !== prev.sessions ||
        state.achievements !== prev.achievements ||
        state.dailyPuzzleAttempts !== prev.dailyPuzzleAttempts ||
        state.fretboardMastery !== prev.fretboardMastery ||
        state.noteStringMastery !== prev.noteStringMastery ||
        state.voiceProgress !== prev.voiceProgress ||
        state.settings !== prev.settings
      ) {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => void progressSync.push(), 1200);
      }
    });

    return () => {
      unsub();
      if (timer) clearTimeout(timer);
    };
  }, [hydrated]);

  return null;
}
