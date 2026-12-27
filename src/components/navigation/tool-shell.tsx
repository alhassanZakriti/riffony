"use client";

import { MarketingShell } from "@/features/marketing/marketing-shell";
import { useHydrated } from "@/hooks/use-hydrated";
import { useAppStore } from "@/lib/store";
import { AppShell } from "./app-shell";

/** For pages that work without an account: people who are signed in keep the app navigation. */
export function ToolShell({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const signedIn = useAppStore((s) => s.progressOwnerId !== null) && hydrated;

  if (signedIn) return <AppShell>{children}</AppShell>;
  return (
    <MarketingShell>
      <div className="px-4 pt-8 pb-20 sm:px-6 sm:pt-12">{children}</div>
    </MarketingShell>
  );
}
