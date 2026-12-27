import { TapTest } from "@/features/marketing/tap-test";
import { tempoGuide } from "@/features/skill-pages/content/tempo";
import { GuideBelow } from "@/features/skill-pages/skill-page";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/tempo");

export default function Page() {
  return (
    <div className="skill-tempo">
      <TapTest intro="Tempo is a guess the BPM game with a second challenge: keeping the beat after the click stops. Try the second part here. You hear four clicks, then tap the next eight beats in silence.">
        <h1 className="font-display text-3xl font-semibold sm:text-5xl">Guess the BPM, then hold the beat</h1>
      </TapTest>
      <GuideBelow guide={tempoGuide} />
    </div>
  );
}
