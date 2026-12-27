"use client";

import { useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dumbbell, Settings, X, type LucideIcon } from "lucide-react";
import { BrandLockup } from "@/components/brand/logo";
import { SkillIcon } from "@/components/ui/skill-icon";
import { BRAND } from "@/lib/product/brand";
import { SKILLS_META } from "@/lib/product/skills";
import { cn } from "@/lib/utils";
import { HOME_ITEM, NECK_RUN_ITEM, PUZZLE_ITEM, SKILL_ITEMS, STATS_ITEM, TUNER_ITEM, type NavItem } from "./nav-items";

export function MobileTopBar() {
  return (
    <header className="flex items-center justify-between px-4 pt-3 md:hidden">
      <Link href="/app" className="flex h-11 items-center" aria-label={`${BRAND.name} home`}>
        <BrandLockup height={14} />
      </Link>
      <Link
        href="/settings"
        aria-label="Settings"
        className="-mr-2 flex size-11 items-center justify-center rounded-lg text-muted hover:text-fg"
      >
        <Settings className="size-5" />
      </Link>
    </header>
  );
}

const tabClass = (active: boolean) =>
  cn(
    "flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors",
    active ? "text-fg" : "text-muted hover:text-fg",
  );

function TabIcon({ icon: Icon, active }: { icon: LucideIcon; active: boolean }) {
  return (
    <span className={cn("flex h-7 w-12 items-center justify-center rounded-lg", active && "bg-elevated text-accent")}>
      <Icon className="size-5" />
    </span>
  );
}

export function MobileBottomNav() {
  const pathname = usePathname();
  const sheet = useRef<HTMLDialogElement>(null);
  const training = [...SKILL_ITEMS, NECK_RUN_ITEM].some((i) => i.match(pathname));

  const tab = (item: NavItem, label = item.label) => {
    const active = item.match(pathname);
    return (
      <Link href={item.href} className={tabClass(active)} aria-current={active ? "page" : undefined}>
        <TabIcon icon={item.icon} active={active} />
        {label}
      </Link>
    );
  };

  return (
    <>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {tab(HOME_ITEM)}
        <button
          type="button"
          className={tabClass(training)}
          aria-haspopup="dialog"
          onClick={() => sheet.current?.showModal()}
        >
          <TabIcon icon={Dumbbell} active={training} />
          Train
        </button>
        {tab(TUNER_ITEM)}
        {tab(PUZZLE_ITEM, "Puzzle")}
        {tab(STATS_ITEM, "Stats")}
      </nav>

      <dialog
        ref={sheet}
        className="sheet"
        aria-labelledby="train-sheet-title"
        // A click on the backdrop targets the dialog itself.
        onClick={(e) => e.target === e.currentTarget && sheet.current?.close()}
      >
        <div className="px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <h2 id="train-sheet-title" className="text-lg font-semibold">
              What do you want to train?
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={() => sheet.current?.close()}
              className="flex size-11 items-center justify-center rounded-lg text-muted hover:text-fg"
            >
              <X className="size-5" />
            </button>
          </div>
          <ul className="mt-3 space-y-2">
            {SKILLS_META.map((s) => (
              <li key={s.id}>
                <Link
                  href={s.href}
                  onClick={() => sheet.current?.close()}
                  className="flex items-center gap-4 rounded-xl bg-bg p-3 ring-1 ring-inset ring-line transition-colors hover:bg-elevated"
                >
                  <SkillIcon skill={s} />
                  <span className="min-w-0">
                    <span className="block text-base font-semibold">{s.name}</span>
                    <span className="block text-sm text-muted">{s.blurb}</span>
                  </span>
                </Link>
              </li>
            ))}
            <li>
              <Link
                href={NECK_RUN_ITEM.href}
                onClick={() => sheet.current?.close()}
                className="flex items-center gap-4 rounded-xl bg-bg p-3 ring-1 ring-inset ring-line transition-colors hover:bg-elevated"
              >
                <span
                  className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-accent/16 text-accent ring-1 ring-inset ring-accent/25"
                  aria-hidden
                >
                  <NECK_RUN_ITEM.icon className="size-6" />
                </span>
                <span className="min-w-0">
                  <span className="block text-base font-semibold">{NECK_RUN_ITEM.label}</span>
                  <span className="block text-sm text-muted">Fly the fretboard in 3D and find each note in time.</span>
                </span>
              </Link>
            </li>
          </ul>
        </div>
      </dialog>
    </>
  );
}
