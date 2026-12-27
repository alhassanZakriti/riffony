import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthShell } from "@/features/auth/auth-shell";
import { RegisterForm } from "@/features/auth/register-form";
import { Skeleton } from "@/components/ui/controls";
import { safeCallback } from "@/lib/auth/callback";
import { isSignedIn } from "@/lib/auth/is-signed-in";
import { googleAuthEnabled } from "@/lib/env";
import { inAppBrowser } from "@/lib/in-app-browser";

/** `error` is added by the auth service when a Google sign-in fails on the way back. */
type RegisterParams = Promise<{ callbackUrl?: string; error?: string }>;

export const metadata: Metadata = {
  title: "Create your free account",
  description: "Create a free RIFFONY account to save your scores and practice on any device.",
};

export default function RegisterPage({ searchParams }: { searchParams: RegisterParams }) {
  return (
    <AuthShell>
      <Suspense fallback={<AuthFormSkeleton />}>
        <RegisterGate searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function RegisterGate({ searchParams }: { searchParams: RegisterParams }) {
  const signedIn = await isSignedIn();
  const params = await searchParams;
  const callbackUrl = safeCallback(params.callbackUrl);

  if (signedIn) redirect(callbackUrl);

  return (
    <RegisterForm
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
