import { FretboardTrial } from "@/features/fretboard/fretboard-trial";
import { fretboardGuide } from "@/features/skill-pages/content/fretboard";
import { SkillPage } from "@/features/skill-pages/skill-page";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/fretboard");

export default function Page() {
  return (
    <SkillPage
      className="skill-fretboard"
      title="Guitar fretboard note quiz"
      lead="What note is on string 6 (Low E), fret 8? Pick a letter, then see the answer."
      guide={fretboardGuide}
    >
      <FretboardTrial />
    </SkillPage>
  );
}
