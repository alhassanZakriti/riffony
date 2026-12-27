"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { toast } from "@/components/ui/toast";
import { useAppStore } from "@/lib/store";
import { saveKeptScore } from "@/lib/store/pending-score";
import { progressSync } from "@/lib/store/progress-sync";
import { formatMs } from "@/lib/utils";

const isAuthPage = (pathname: string) => pathname === "/login" || pathname === "/register";

/** Pulls cloud progress on sign-in and pushes local changes while authenticated. */
export function CloudSync() {
  const hydrated = useAppStore((s) => s.hydrated);
  const pathname = usePathname();
  const pull = useRef<Promise<void> | null>(null);

  // Signing in is a client-side navigation, so leaving an auth page needs a fresh pull.
  useEffect(() => {
    if (!hydrated) return;
    if (isAuthPage(pathname)) {
      pull.current = null;
      return;
    }
    pull.current ??= progressSync.pull();
    void pull.current.then(() => {
      if (!progressSync.isLoaded()) return;
      const saved = saveKeptScore();
      if (saved) toast(`Score saved: ${formatMs(saved.avgReactionMs)} from the beat`);
    });
  }, [hydrated, pathname]);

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
