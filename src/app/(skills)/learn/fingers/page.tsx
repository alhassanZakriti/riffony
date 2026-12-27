import { SkillPreview } from "@/features/marketing/skill-previews";
import { fingersGuide } from "@/features/skill-pages/content/fingers";
import { PreviewStage, SkillPage, SkillPreviewCard } from "@/features/skill-pages/skill-page";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/fingers");

export default function Page() {
  return (
    <SkillPage
      className="skill-fingers"
      title="Finger independence exercises for guitar"
      lead="Three exercises to play today, and a trainer that shows how quickly each finger answers."
      guide={fingersGuide}
    >
      <SkillPreviewCard path="/fingers" action="Start training fingers">
        <PreviewStage>
          <SkillPreview id="fingers" />
        </PreviewStage>
      </SkillPreviewCard>
    </SkillPage>
  );
}
