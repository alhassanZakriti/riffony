"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { BrandWordmark } from "@/components/brand/logo";
import { Glider } from "@/components/motion/glider";
import { ProgressBar } from "@/components/ui/controls";
import { levelFromXp } from "@/features/gamification/xp";
import { totalXp, useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { NAV_GROUPS } from "./nav-items";

export function Sidebar() {
  const pathname = usePathname();
  const collapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggle = useAppStore((s) => s.toggleSidebar);
  const sessions = useAppStore((s) => s.sessions);
  const dailyPuzzleAttempts = useAppStore((s) => s.dailyPuzzleAttempts);
  const { level, progress, intoLevel, levelSpan } = levelFromXp(totalXp(sessions, dailyPuzzleAttempts));
  const Toggle = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-bg transition-[width] duration-200 md:flex",
        collapsed ? "w-20" : "w-60",
      )}
    >
      <div className={cn("flex items-center px-4 pt-5 pb-4", collapsed ? "flex-col gap-3" : "justify-between")}>
        <Link href="/app" className={cn("flex h-10 items-center", !collapsed && "pl-2")} aria-label="RIFFONY home">
          <BrandWordmark collapsed={collapsed} />
        </Link>
        <button
          type="button"
          onClick={toggle}
          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-elevated hover:text-fg"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <Toggle className="size-4.5" />
        </button>
      </div>

      <nav className="relative isolate flex-1 space-y-6 overflow-y-auto px-3 py-2" aria-label="Main">
        <Glider watch={`${pathname} ${collapsed}`} className="mt-0! rounded-lg bg-elevated ring-1 ring-inset ring-line" />
        {NAV_GROUPS.map((group) => (
          <div key={group.id}>
            {group.label && !collapsed && <div className="mb-1 px-3 text-xs text-subtle">{group.label}</div>}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = item.match(pathname);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      aria-label={collapsed ? item.label : undefined}
                      className={cn(
                        "flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                        collapsed && "justify-center",
                        active ? "text-fg" : "text-muted hover:bg-surface hover:text-fg",
                        item.skillClass,
                      )}
                      aria-current={active ? "page" : undefined}
                      data-current={active}
                    >
                      <Icon className={cn("size-5 shrink-0", active && "text-skill")} />
                      {!collapsed && item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className={cn("border-t border-line p-5", collapsed && "px-3 text-center")}>
        <div className={cn("flex items-baseline text-sm", collapsed ? "justify-center" : "justify-between")}>
          <span className="font-semibold">{collapsed ? level : `Level ${level}`}</span>
          {!collapsed && (
            <span className="tabular text-xs text-subtle">
              {intoLevel} of {levelSpan} XP
            </span>
          )}
        </div>
        <ProgressBar value={progress} label="Progress to next level" className="mt-2" />
      </div>
    </aside>
  );
}
