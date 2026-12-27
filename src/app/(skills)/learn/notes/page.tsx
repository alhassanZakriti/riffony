import { SkillPreview } from "@/features/marketing/skill-previews";
import { notesGuide } from "@/features/skill-pages/content/notes";
import { PreviewStage, SkillPage, SkillPreviewCard } from "@/features/skill-pages/skill-page";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/notes");

export default function Page() {
  return (
    <SkillPage
      className="skill-notes"
      title="Note recognition trainer"
      lead="See or hear a note, then play it on your guitar, your piano or with your voice. The microphone tells you if you got it."
      guide={notesGuide}
    >
      <SkillPreviewCard path="/notes" action="Start training notes">
        <PreviewStage>
          <SkillPreview id="notes" />
        </PreviewStage>
      </SkillPreviewCard>
    </SkillPage>
  );
}
