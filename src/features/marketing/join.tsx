"use client";

import { ButtonLink } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { useHydrated } from "@/hooks/use-hydrated";
import { HOME } from "@/lib/auth/callback";
import { BILLING } from "@/lib/product/billing";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const useSignedIn = () => {
  const hydrated = useHydrated();
  return useAppStore((s) => s.progressOwnerId !== null) && hydrated;
};

/** The way to an account from the top of the homepage. People who have one get the app instead. */
export function JoinButton() {
  const signedIn = useSignedIn();
  return (
    <ButtonLink
      href={signedIn ? HOME : BILLING.earlyAccess.href}
      variant="primary"
      size="lg"
      // One width for both labels, so the button beside it stays put.
      className="max-sm:w-full sm:min-w-44"
    >
      {signedIn ? "Open app" : "Join us for free"}
    </ButtonLink>
  );
}

/** On the free plan's panel. */
export function FreePlanButton() {
  const signedIn = useSignedIn();
  return (
    <ButtonLink href={signedIn ? HOME : BILLING.earlyAccess.href} size="lg" className="mt-auto w-full">
      {signedIn ? "Open app" : BILLING.earlyAccess.ctaLabel}
    </ButtonLink>
  );
}

export function JoinSignIn() {
  const signedIn = useSignedIn();
  return (
    // Hidden, not removed, so the hero doesn't move when the account loads.
    <p className={cn("text-sm text-muted", signedIn && "invisible")}>
      Already have an account?{" "}
      <TextLink href="/login" className="inline-flex min-h-11 items-center">
        Sign in
      </TextLink>
    </p>
  );
}
