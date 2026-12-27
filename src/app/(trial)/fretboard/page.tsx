import { Suspense } from "react";
import { AppShell } from "@/components/navigation/app-shell";
import { FretboardLoading, FretboardPage } from "@/features/fretboard/fretboard-page";
import { FretboardTrial } from "@/features/fretboard/fretboard-trial";
import { MarketingShell } from "@/features/marketing/marketing-shell";
import { isSignedIn } from "@/lib/auth/is-signed-in";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/fretboard");

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="px-4 pt-6 sm:px-6 md:pt-10">
          <FretboardLoading />
        </div>
      }
    >
      <Fretboard />
    </Suspense>
  );
}

/** The session decides, not the browser, so nobody signed in is ever cut off after five questions. */
async function Fretboard() {
  if (await isSignedIn()) {
    return (
      <AppShell>
        <FretboardPage />
      </AppShell>
    );
  }
  return (
    <MarketingShell>
      <FretboardTrial />
    </MarketingShell>
  );
}
