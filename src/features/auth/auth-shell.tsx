import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLockup } from "@/components/brand/logo";
import { LaneBackdrop } from "@/features/marketing/lane-backdrop";
import { BRAND } from "@/lib/product/brand";

/** One centred panel over a dimmed timing lane. On phones the form is the whole screen. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center sm:justify-center sm:px-6 sm:py-10">
      <div className="fixed inset-0 -z-10 hidden opacity-45 blur-[6px] sm:block" aria-hidden>
        <LaneBackdrop mode="once" />
      </div>
      <div className="rise w-full max-w-[464px] px-5 pt-6 pb-10 sm:rounded-2xl sm:border sm:border-line sm:bg-surface sm:p-10">
        <Link
          href="/"
          aria-label={`${BRAND.name} home`}
          className="mx-auto mb-6 flex h-11 w-fit items-center rounded-md"
        >
          <BrandLockup height={26} />
        </Link>
        {children}
      </div>
    </main>
  );
}
