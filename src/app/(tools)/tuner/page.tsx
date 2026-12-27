import { tunerGuide } from "@/features/skill-pages/content/tuner";
import { Guide } from "@/features/skill-pages/guide";
import { SignedOutOnly } from "@/features/skill-pages/signed-out-only";
import { TunerPage } from "@/features/tuner/tuner-page";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/tuner");

export default function Page() {
  return (
    <>
      <TunerPage />
      <SignedOutOnly>
        <div className="mt-14 sm:mt-20">
          <Guide guide={tunerGuide} />
        </div>
      </SignedOutOnly>
    </>
  );
}
