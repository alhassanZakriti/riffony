import { SkillPreview } from "@/features/marketing/skill-previews";
import { voiceGuide } from "@/features/skill-pages/content/voice";
import { PreviewStage, SkillPage, SkillPreviewCard } from "@/features/skill-pages/skill-page";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/voice");

export default function Page() {
  return (
    <SkillPage
      className="skill-voice"
      title="Learn to sing in tune"
      lead="Hear a note, sing it back and see how close you land. Your voice stays on your device."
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
