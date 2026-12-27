import { SkillPreview } from "@/features/marketing/skill-previews";
import { notesGuide } from "@/features/skill-pages/content/notes";
import { PreviewStage, SkillPage, SkillPreviewCard } from "@/features/skill-pages/skill-page";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/notes");

export default function Page() {
  return (
    <SkillPage
      className="skill-notes"
      title="Play the note you see on guitar"
      lead="Riffony shows you a note or plays you one. Pick up your guitar, find it, and play it back."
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
