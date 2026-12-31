"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { BrandLockup } from "@/components/brand/logo";
import { Button, ButtonLink } from "@/components/ui/button";
import { useHydrated } from "@/hooks/use-hydrated";
import { BILLING } from "@/lib/product/billing";
import { BRAND } from "@/lib/product/brand";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/#features", label: "What you train" },
  { href: "/daily-puzzle", label: "Daily puzzle" },
  { href: "/songs", label: "Songs" },
  { href: "/tuner", label: "Tuner" },
  { href: "/pricing", label: "Pricing" },
] as const;

export function MarketingShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const focusMode = useAppStore((s) => s.focusMode);
  const hydrated = useHydrated();
  const signedIn = useAppStore((s) => s.progressOwnerId !== null) && hydrated;
  const pathname = usePathname();
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="group/shell min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-brand px-4 py-3 text-sm font-semibold text-brand-fg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <header className={cn(
          // An embedded video may not be covered, so beside one the header scrolls away.
          "hold-still sticky top-0 z-40 border-b border-line bg-bg group-has-data-embed/shell:relative",
          focusMode && "hidden",
        )}>
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 md:gap-8 px-4 sm:px-6">
          <Link href="/" onClick={close} aria-label={`${BRAND.name} home`} className="flex h-11 items-center">
            {/* Smaller on phones, which leaves room for Songs beside the button. */}
            <span className="sm:hidden">
              <BrandLockup height={18} />
            </span>
            <span className="max-sm:hidden">
              <BrandLockup height={22} />
            </span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={pathname === l.href ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center rounded-md text-sm font-medium whitespace-nowrap text-muted transition-colors hover:text-fg aria-[current=page]:text-fg",
                  // The narrowest screens with this menu have no room for a link to a part of the homepage.
                  l.href.includes("#") && "max-lg:hidden",
                )}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3 md:gap-5">
            {/* What most visitors on phones come for, so it doesn't wait in the menu. */}
            <Link
              href="/songs"
              onClick={close}
              aria-current={pathname === "/songs" ? "page" : undefined}
              className="flex h-11 items-center rounded-md px-1 text-sm font-semibold text-fg aria-[current=page]:text-accent md:hidden"
            >
              Songs
            </Link>
            {signedIn ? (
              <ButtonLink key="open-app" href="/app" variant="primary" size="sm" className="max-[349px]:hidden">
                Open app
              </ButtonLink>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden h-11 items-center rounded-md text-sm font-medium text-muted transition-colors hover:text-fg md:flex"
                >
                  Sign in
                </Link>
                <ButtonLink
                  href={BILLING.earlyAccess.href}
                  variant="primary"
                  size="sm"
                  className="max-[349px]:hidden"
                >
                  {BILLING.earlyAccess.ctaLabel}
                </ButtonLink>
              </>
            )}
          </div>

          <Button
            variant="ghost"
            className="-mr-2 size-11 px-0 md:hidden [&_svg]:size-5"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>

        {open && (
          <nav
            id="mobile-menu"
            aria-label="Main"
            className="absolute inset-x-0 top-full flex h-[calc(100dvh-4rem)] flex-col bg-bg px-4 pt-4 pb-8 md:hidden"
          >
            {LINKS.map((l, i) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={close}
                style={{ ["--i" as string]: i }}
                aria-current={pathname === l.href ? "page" : undefined}
                className="rise flex min-h-14 items-center border-b border-line font-display text-xl font-semibold text-muted aria-[current=page]:text-fg"
              >
                {l.label}
              </Link>
            ))}
            <div className="mt-auto grid gap-2">
              {signedIn ? (
                <ButtonLink key="open-app" href="/app" variant="primary" size="lg">
                  Open app
                </ButtonLink>
              ) : (
                <>
                  <ButtonLink href={BILLING.earlyAccess.href} variant="primary" size="lg">
                    {BILLING.earlyAccess.ctaLabel}
                  </ButtonLink>
                  <ButtonLink href="/login" size="lg">
                    Sign in
                  </ButtonLink>
                </>
              )}
            </div>
          </nav>
        )}
      </header>

      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>

      <footer className={cn("border-t border-line", focusMode && "hidden")}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-4 py-8 text-sm text-muted sm:px-6">
          <span>© {BRAND.name}</span>
          <nav aria-label="Footer" className="-mx-2 flex flex-wrap">
            {[
              { href: "/guides", label: "Guides" },
              { href: "/pricing", label: "Pricing" },
              { href: "/privacy", label: "Privacy" },
              { href: "/terms", label: "Terms" },
              { href: "/refund", label: "Refunds" },
              { href: "/contact", label: "Contact" },
            ].map((l) => (
              <Link key={l.href} href={l.href} className="flex min-h-11 items-center rounded-md px-2 hover:text-fg">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
}
