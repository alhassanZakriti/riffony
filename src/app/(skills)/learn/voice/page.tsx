import { SkillPreview } from "@/features/marketing/skill-previews";
import { voiceGuide } from "@/features/skill-pages/content/voice";
import { PreviewStage, SkillPage, SkillPreviewCard } from "@/features/skill-pages/skill-page";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/voice");

export default function Page() {
  return (
    <SkillPage
      className="skill-voice"
      title="Singing pitch accuracy test for guitar players"
      lead="Sing the pitch you are given and see how close you land, measured in cents. You don’t need to be a singer."
      guide={voiceGuide}
    >
      <SkillPreviewCard path="/voice" action="Start training your voice">
        <PreviewStage>
          <SkillPreview id="voice" />
        </PreviewStage>
      </SkillPreviewCard>
    </SkillPage>
  );
}
