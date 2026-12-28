"use client";

import { useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dumbbell, Gamepad2, Settings, X, type LucideIcon } from "lucide-react";
import { BrandLockup } from "@/components/brand/logo";
import { Glider } from "@/components/motion/glider";
import { SkillIcon } from "@/components/ui/skill-icon";
import { BRAND } from "@/lib/product/brand";
import { SKILLS_META } from "@/lib/product/skills";
import { cn } from "@/lib/utils";
import { HOME_ITEM, NECK_RUN_ITEM, PUZZLE_ITEM, SKILL_ITEMS, SONGS_ITEM, STATS_ITEM, TUNER_ITEM, type NavItem } from "./nav-items";

const PLAY = [
  { item: SONGS_ITEM, blurb: "See the chords of a song and play along." },
  { item: NECK_RUN_ITEM, blurb: "Fly the fretboard in 3D and find each note in time." },
  { item: PUZZLE_ITEM, blurb: "One new puzzle every day." },
];

export function MobileTopBar() {
  return (
    <header className="flex items-center justify-between px-4 pt-3 md:hidden">
      <Link href="/app" className="flex h-11 items-center" aria-label={`${BRAND.name} home`}>
        <BrandLockup height={20} />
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
    <span
      data-current={active}
      className={cn("flex h-7 w-12 items-center justify-center rounded-lg transition-colors", active && "text-accent")}
    >
      <Icon className="size-5" />
    </span>
  );
}

interface SheetLink {
  href: string;
  name: string;
  blurb: string;
  icon: ReactNode;
}

/** A tab that opens a sheet of places to go. */
function SheetTab({
  label,
  icon,
  active,
  title,
  links,
}: {
  label: string;
  icon: LucideIcon;
  active: boolean;
  title: string;
  links: SheetLink[];
}) {
  const sheet = useRef<HTMLDialogElement>(null);
  const titleId = `${label.toLowerCase()}-sheet-title`;
  const close = () => sheet.current?.close();

  return (
    <>
      <button
        type="button"
        className={tabClass(active)}
        aria-haspopup="dialog"
        onClick={() => sheet.current?.showModal()}
      >
        <TabIcon icon={icon} active={active} />
        {label}
      </button>
      <dialog
        ref={sheet}
        className="sheet"
        aria-labelledby={titleId}
        // A click on the backdrop targets the dialog itself.
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <div className="px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <h2 id={titleId} className="text-lg font-semibold">
              {title}
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={close}
              className="flex size-11 items-center justify-center rounded-lg text-muted hover:text-fg"
            >
              <X className="size-5" />
            </button>
          </div>
          <ul className="mt-3 space-y-2">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={close}
                  className="flex items-center gap-4 rounded-xl bg-bg p-3 ring-1 ring-inset ring-line transition-colors hover:bg-elevated"
                >
                  {l.icon}
                  <span className="min-w-0">
                    <span className="block text-base font-semibold">{l.name}</span>
                    <span className="block text-sm text-muted">{l.blurb}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}

export function MobileBottomNav() {
  const pathname = usePathname();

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
    <nav
      aria-label="Main"
      // An embedded video may not be covered, so beside one the bar waits at the end of the page.
      className="group-has-data-embed/shell:static hold-still fixed inset-x-0 bottom-0 isolate z-40 flex border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <Glider watch={pathname} className="rounded-lg bg-elevated" />
      {tab(HOME_ITEM)}
      <SheetTab
        label="Train"
        icon={Dumbbell}
        active={SKILL_ITEMS.some((i) => i.match(pathname))}
        title="What do you want to train?"
        links={SKILLS_META.map((s) => ({ href: s.href, name: s.name, blurb: s.blurb, icon: <SkillIcon skill={s} /> }))}
      />
      <SheetTab
        label="Play"
        icon={Gamepad2}
        active={PLAY.some((g) => g.item.match(pathname))}
        title="What do you want to play?"
        links={PLAY.map(({ item, blurb }) => ({
          href: item.href,
          name: item.label,
          blurb,
          icon: (
            <span
              className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-accent/16 text-accent ring-1 ring-inset ring-accent/25"
              aria-hidden
            >
              <item.icon className="size-6" />
            </span>
          ),
        }))}
      />
      {tab(TUNER_ITEM)}
      {tab(STATS_ITEM, "Stats")}
    </nav>
  );
}
