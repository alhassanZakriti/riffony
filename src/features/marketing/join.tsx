"use client";

import { ButtonLink } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { useHydrated } from "@/hooks/use-hydrated";
import { HOME } from "@/lib/auth/callback";
import { BILLING } from "@/lib/product/billing";
import { useAppStore } from "@/lib/store";

const useSignedIn = () => {
  const hydrated = useHydrated();
  return useAppStore((s) => s.progressOwnerId !== null) && hydrated;
};

/** The way to an account from the top of the homepage. People who have one get the app instead. */
export function JoinButton() {
  const signedIn = useSignedIn();
  return (
    <ButtonLink href={signedIn ? HOME : BILLING.earlyAccess.href} size="lg" className="max-sm:w-full">
      {signedIn ? "Open app" : "Join us free"}
    </ButtonLink>
  );
}

export function JoinSignIn() {
  if (useSignedIn()) return null;
  return (
    <p className="text-sm text-muted">
      Already have an account?{" "}
      <TextLink href="/login" className="inline-flex min-h-11 items-center">
        Sign in
      </TextLink>
    </p>
  );
}
