"use client";

import { LimitDialog } from "@/features/billing/limit-dialog";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { MobileBottomNav, MobileTopBar } from "./mobile-nav";
import { Sidebar } from "./sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const focusMode = useAppStore((s) => s.focusMode);

  return (
    <div className="group/shell flex min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-brand px-4 py-3 text-sm font-semibold text-brand-fg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      {!focusMode && <Sidebar />}
      <div className="flex min-w-0 flex-1 flex-col">
        {!focusMode && <MobileTopBar />}
        <main
          id="main"
          tabIndex={-1}
          className={cn("min-w-0 flex-1 outline-none", !focusMode && "px-4 pt-6 pb-28 sm:px-6 md:pt-10 md:pb-12 lg:px-10")}
        >
          {children}
        </main>
        {!focusMode && <MobileBottomNav />}
      </div>
      <LimitDialog />
    </div>
  );
}
