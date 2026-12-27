"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { signInWithEmail, type AuthFormState } from "@/features/auth/actions";
import { AuthField, FormError, PasswordField } from "@/features/auth/auth-fields";
import { OpenInBrowser } from "@/features/auth/open-in-browser";
import { SocialButtons } from "@/features/auth/social-buttons";
import { authHref } from "@/lib/auth/callback";

export function LoginForm({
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
  const [state, action, pending] = useActionState(signInWithEmail, null as AuthFormState);
  // Controlled, so a failed attempt doesn't make you type it again.
  const [email, setEmail] = useState("");

  return (
    <div className="space-y-6">
      <h1 className="text-center font-display text-2xl font-semibold">
        Welcome back
        <span className="block text-accent">Time to practice</span>
      </h1>

      {googleEnabled &&
        (inApp ? (
          <OpenInBrowser app={inApp} />
        ) : (
          <SocialButtons callbackUrl={callbackUrl} page="/login" failed={googleFailed} />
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
          autoComplete="current-password"
          required
          action={
            <TextLink href="/forgot-password" className="text-sm">
              Forgot password?
            </TextLink>
          }
        />
        <FormError>{state?.error}</FormError>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="text-center text-base text-muted">
        New here?{" "}
        <TextLink href={authHref("/register", callbackUrl)}>Create an account</TextLink>
        , or{" "}
        <TextLink href="/daily-puzzle">play today’s puzzle</TextLink>{" "}
        without one.
      </p>
    </div>
  );
}
