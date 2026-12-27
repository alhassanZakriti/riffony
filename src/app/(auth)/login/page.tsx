import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthShell } from "@/features/auth/auth-shell";
import { LoginForm } from "@/features/auth/login-form";
import { Skeleton } from "@/components/ui/controls";
import { safeCallback } from "@/lib/auth/callback";
import { isSignedIn } from "@/lib/auth/is-signed-in";
import { googleAuthEnabled } from "@/lib/env";
import { inAppBrowser } from "@/lib/in-app-browser";

/** `error` is added by the auth service when a Google sign-in fails on the way back. */
type LoginParams = Promise<{ callbackUrl?: string; error?: string }>;

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to RIFFONY and pick up where you left off.",
};

export default function LoginPage({ searchParams }: { searchParams: LoginParams }) {
  return (
    <AuthShell>
      <Suspense fallback={<AuthFormSkeleton />}>
        <LoginGate searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function LoginGate({ searchParams }: { searchParams: LoginParams }) {
  const signedIn = await isSignedIn();
  const params = await searchParams;
  const callbackUrl = safeCallback(params.callbackUrl);

  if (signedIn) redirect(callbackUrl);

  return (
    <LoginForm
      callbackUrl={callbackUrl}
      googleEnabled={googleAuthEnabled()}
      googleFailed={Boolean(params.error)}
      inApp={inAppBrowser((await headers()).get("user-agent") ?? "")}
    />
  );
}

function AuthFormSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="mx-auto h-16 w-60" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  );
}
