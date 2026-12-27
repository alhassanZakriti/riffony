import { TapTest } from "@/features/marketing/tap-test";
import { tempoGuide } from "@/features/skill-pages/content/tempo";
import { GuideBelow } from "@/features/skill-pages/skill-page";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/tempo");

export default function Page() {
  return (
    <div className="skill-tempo">
      <TapTest intro="You hear four clicks, then silence. Tap the next eight beats on your own and see how close you stay, in milliseconds.">
        <h1 className="font-display text-3xl font-semibold sm:text-5xl">
          Rhythm test: keep time without a metronome
        </h1>
      </TapTest>
      <GuideBelow guide={tempoGuide} />
    </div>
  );
}
