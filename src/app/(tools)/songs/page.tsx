import { Suspense } from "react";
import { songsGuide } from "@/features/skill-pages/content/songs";
import { Guide } from "@/features/skill-pages/guide";
import { SignedOutOnly } from "@/features/skill-pages/signed-out-only";
import { SongsFallback, SongsPage } from "@/features/songs/songs-page";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/songs");

export default function Page() {
  const guide = (
    <SignedOutOnly>
      <div className="mt-14 sm:mt-20">
        <Guide guide={songsGuide} />
      </div>
    </SignedOutOnly>
  );
  return (
    <Suspense fallback={<SongsFallback>{guide}</SongsFallback>}>
      <SongsPage>{guide}</SongsPage>
    </Suspense>
  );
}
