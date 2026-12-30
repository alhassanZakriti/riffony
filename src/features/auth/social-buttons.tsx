"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { FormError } from "@/features/auth/auth-fields";
import { OpenInBrowser } from "@/features/auth/open-in-browser";
import { authHref } from "@/lib/auth/callback";
import { browserHref, GOOGLE_PARAM, linkForBrowser } from "@/lib/in-app-browser";
import { storedOrigin } from "@/lib/visits/track";

/** Rendered only when Google sign-in is switched on, together with its divider. */
export function SocialButtons({
  callbackUrl = "/app",
  page,
  failed = false,
  inApp = null,
}: {
  callbackUrl?: string;
  /** The form this sits on, shown again if Google fails. */
  page: "/login" | "/register";
  /** Google sent the user back without signing them in. */
  failed?: boolean;
  /** The app whose built-in browser this is. Google refuses to open there, so the real browser takes over. */
  inApp?: string | null;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(
    failed ? "Google sign-in didn’t finish. Try again, or use your email below." : undefined,
  );

  const [leftApp, setLeftApp] = useState(false);

  const signIn = async () => {
    setPending(true);
    setError(undefined);
    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: callbackUrl,
        errorCallbackURL: authHref(page, callbackUrl),
      });
      // On success the browser is already leaving for Google, so the button stays busy.
      if (!error) return;
    } catch {
      // Network failure: same message as a refused request.
    }
    setError("Google sign-in didn’t start. Try again, or use your email below.");
    setPending(false);
  };

  const leaveApp = () => {
    setLeftApp(true);
    const href = browserHref(linkForBrowser(location.href, storedOrigin()), navigator.userAgent);
    if (href) location.href = href;
  };

  // Arriving from an app's browser: the button was already pressed there.
  const resume = useEffectEvent(() => {
    const url = new URL(location.href);
    if (inApp || !url.searchParams.has(GOOGLE_PARAM)) return;
    // Taken off first, so coming back to this page doesn't send anyone to Google again.
    url.searchParams.delete(GOOGLE_PARAM);
    history.replaceState(null, "", url);
    void signIn();
  });
  useEffect(() => {
    const timer = setTimeout(() => resume());
    return () => clearTimeout(timer);
  }, []);

  // Going back from Google can restore this page as it was left, with the button still busy.
  useEffect(() => {
    const restored = (event: PageTransitionEvent) => event.persisted && setPending(false);
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, []);

  return (
    <div className="space-y-6">
      <Button
        variant="provider"
        size="lg"
        className="relative w-full"
        disabled={pending}
        onClick={() => (inApp ? leaveApp() : void signIn())}
      >
        <GoogleIcon />
        {pending ? "Opening Google…" : "Continue with Google"}
      </Button>
      {page === "/register" && (
        <p className="text-center text-sm text-muted">
          By continuing you agree to the <TextLink href="/terms">Terms</TextLink> and{" "}
          <TextLink href="/privacy">Privacy Policy</TextLink>.
        </p>
      )}
      {inApp && leftApp && <OpenInBrowser app={inApp} />}
      <FormError>{error}</FormError>
      <AuthDivider />
    </div>
  );
}

function AuthDivider() {
  return (
    <div className="flex items-center gap-3 text-sm text-muted">
      <div className="h-px flex-1 bg-line" />
      or use your email
      <div className="h-px flex-1 bg-line" />
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="absolute left-4" aria-hidden>
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}
