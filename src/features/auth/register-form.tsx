"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { signUpWithEmail, type AuthFormState } from "@/features/auth/actions";
import { AuthField, FormError, PasswordField } from "@/features/auth/auth-fields";
import { SocialButtons } from "@/features/auth/social-buttons";

const link = "font-medium text-accent underline-offset-4 hover:underline";

export function RegisterForm({
  callbackUrl = "/app",
  googleEnabled = false,
}: {
  callbackUrl?: string;
  googleEnabled?: boolean;
}) {
  const [state, action, pending] = useActionState(signUpWithEmail, null as AuthFormState);
  // Controlled, so a failed attempt doesn't make you type them again.
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="font-display text-2xl font-semibold">
          Create your account
          <span className="block text-accent">Free in early access</span>
        </h1>
        <p className="mt-2 text-base text-muted">No card needed.</p>
      </div>

      {googleEnabled && <SocialButtons callbackUrl={callbackUrl} />}

      <form action={action} className="space-y-5">
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <AuthField
          label="Name"
          name="name"
          autoComplete="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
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
        />
        <PasswordField
          label="Repeat password"
          name="confirmPassword"
          autoComplete="new-password"
          required
          minLength={8}
        />
        <label className="flex min-h-11 items-center gap-3 text-sm text-muted">
          <input type="checkbox" name="terms" className="size-5 shrink-0 accent-brand" required />
          <span>
            I agree to the{" "}
            <Link href="/terms" className={link}>
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className={link}>
              Privacy Policy
            </Link>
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
        <Link href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`} className={link}>
          Sign in
        </Link>
      </p>
    </div>
  );
}
