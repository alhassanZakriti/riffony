import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/features/auth/auth-shell";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Reset your password",
  description: "Get help with a RIFFONY password you no longer remember.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <div className="space-y-5">
        <div className="text-center">
          <p className="text-xs font-semibold text-accent">Password reset</p>
          <h1 className="mt-2 font-display text-2xl font-semibold">Reset coming soon</h1>
          <p className="mt-3 text-base text-muted">
            Neon Auth can email reset codes once you request them from a signed-in recovery flow. For now, create a new
            account if you cannot access yours, or contact support.
          </p>
        </div>
        <ButtonLink href="/login" variant="primary" size="lg" className="w-full">
          Back to sign in
        </ButtonLink>
        <p className="text-center text-sm text-subtle">
          Need help?{" "}
          <Link href="/contact" className="text-fg underline-offset-2 hover:underline">
            Contact us
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
