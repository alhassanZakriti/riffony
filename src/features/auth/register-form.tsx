"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { signUpWithEmail, type AuthFormState } from "@/features/auth/actions";
import { AuthField, FormError, PasswordField } from "@/features/auth/auth-fields";
import { SocialButtons } from "@/features/auth/social-buttons";
import { authHref } from "@/lib/auth/callback";

export function RegisterForm({
  callbackUrl = "/app",
  googleEnabled = false,
  googleFailed = false,
}: {
  callbackUrl?: string;
  googleEnabled?: boolean;
  googleFailed?: boolean;
}) {
  const [state, action, pending] = useActionState(signUpWithEmail, null as AuthFormState);
  // Controlled, so a failed attempt doesn't make you type them again.
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="font-display text-2xl font-semibold">
          Create your free account
        </h1>
        <p className="mt-2 text-base text-muted">Free in early access. No card needed.</p>
      </div>

      {googleEnabled && <SocialButtons callbackUrl={callbackUrl} page="/register" failed={googleFailed} />}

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
