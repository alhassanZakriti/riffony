"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { signInWithEmail, type AuthFormState } from "@/features/auth/actions";
import { AuthField, FormError, PasswordField } from "@/features/auth/auth-fields";
import { SocialButtons } from "@/features/auth/social-buttons";

const link = "font-medium text-accent underline-offset-4 hover:underline";

export function LoginForm({
  callbackUrl = "/app",
  googleEnabled = false,
  googleFailed = false,
}: {
  callbackUrl?: string;
  googleEnabled?: boolean;
  googleFailed?: boolean;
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

      {googleEnabled && <SocialButtons callbackUrl={callbackUrl} failed={googleFailed} />}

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
            <Link href="/forgot-password" className={`text-sm ${link}`}>
              Forgot password?
            </Link>
          }
        />
        <FormError>{state?.error}</FormError>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="text-center text-base text-muted">
        New here?{" "}
        <Link href={`/register?callbackUrl=${encodeURIComponent(callbackUrl)}`} className={link}>
          Create an account
        </Link>
        , or{" "}
        <Link href="/daily-puzzle" className={link}>
          play today’s puzzle
        </Link>{" "}
        without one.
      </p>
    </div>
  );
}
