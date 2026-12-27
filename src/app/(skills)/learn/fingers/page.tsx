import { SkillPreview } from "@/features/marketing/skill-previews";
import { fingersGuide } from "@/features/skill-pages/content/fingers";
import { PreviewStage, SkillPage, SkillPreviewCard } from "@/features/skill-pages/skill-page";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/fingers");

export default function Page() {
  return (
    <SkillPage
      className="skill-fingers"
      title="A finger independence game for guitar players"
      lead="Riffony calls a finger, and you react with that one and no other. Practice your left hand, your right hand, or whichever one argues back."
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
