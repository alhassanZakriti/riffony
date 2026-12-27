"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { signUpWithEmail, type AuthFormState } from "@/features/auth/actions";
import { AuthField, FormError, PasswordField } from "@/features/auth/auth-fields";
import { OpenInBrowser } from "@/features/auth/open-in-browser";
import { SocialButtons } from "@/features/auth/social-buttons";
import { authHref } from "@/lib/auth/callback";
import { countStep } from "@/lib/visits/track";

export function RegisterForm({
  callbackUrl = "/app",
  googleEnabled = false,
  googleFailed = false,
  inApp = null,
}: {
  callbackUrl?: string;
  googleEnabled?: boolean;
  googleFailed?: boolean;
  /** The app whose built-in browser this is, where Google can't sign anyone in. */
  inApp?: string | null;
}) {
  const [state, action, pending] = useActionState(signUpWithEmail, null as AuthFormState);
  // Controlled, so a failed attempt doesn't make you type it again.
  const [email, setEmail] = useState("");
  useEffect(() => countStep("signup_viewed"), []);

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="font-display text-2xl font-semibold">
          Create your free account
        </h1>
        <p className="mt-2 text-base text-muted">Free in early access. No card needed.</p>
      </div>

      {googleEnabled &&
        (inApp ? (
          <OpenInBrowser app={inApp} />
        ) : (
          <SocialButtons callbackUrl={callbackUrl} page="/register" failed={googleFailed} />
        ))}

      <form action={action} className="space-y-5">
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <AuthField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <PasswordField
          label="Password"
          name="password"
          autoComplete="new-password"
          required
          minLength={8}
          hint="At least 8 characters."
          // Typed once, so it has to be readable: a typo here can't be reset yet.
          startShown
        />
        <label className="flex min-h-11 items-center gap-3 text-sm text-muted">
          <input type="checkbox" name="terms" className="size-5 shrink-0 accent-brand" required />
          <span>
            I agree to the{" "}
            <TextLink href="/terms">Terms</TextLink>{" "}
            and{" "}
            <TextLink href="/privacy">Privacy Policy</TextLink>
            .
          </span>
        </label>
        <FormError>{state?.error}</FormError>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={pending}>
          {pending ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="text-center text-base text-muted">
        Already have an account?{" "}
        <TextLink href={authHref("/login", callbackUrl)}>Sign in</TextLink>
      </p>
    </div>
  );
}
