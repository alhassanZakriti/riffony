import { FretboardTrial } from "@/features/fretboard/fretboard-trial";
import { fretboardGuide } from "@/features/skill-pages/content/fretboard";
import { SkillPage } from "@/features/skill-pages/skill-page";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/fretboard");

export default function Page() {
  return (
    <SkillPage
      className="skill-fretboard"
      title="Guitar fretboard trainer"
      lead="Name a note before you see the answer. Five questions show you how well you know the neck."
      guide={fretboardGuide}
    >
      <FretboardTrial />
    </SkillPage>
  );
}
