import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthShell } from "@/features/auth/auth-shell";
import { RegisterForm } from "@/features/auth/register-form";
import { Skeleton } from "@/components/ui/controls";
import { isSignedIn } from "@/lib/auth/is-signed-in";
import { googleAuthEnabled } from "@/lib/env";

export default function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  return (
    <AuthShell>
      <Suspense fallback={<AuthFormSkeleton />}>
        <RegisterGate searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function RegisterGate({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const signedIn = await isSignedIn();
  const params = await searchParams;
  const callbackUrl =
    params.callbackUrl && params.callbackUrl.startsWith("/") && !params.callbackUrl.startsWith("//")
      ? params.callbackUrl
      : "/app";

  if (signedIn) redirect(callbackUrl);

  return <RegisterForm callbackUrl={callbackUrl} googleEnabled={googleAuthEnabled()} />;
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
