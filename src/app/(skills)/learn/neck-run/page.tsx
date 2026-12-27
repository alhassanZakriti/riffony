import { neckRunGuide } from "@/features/skill-pages/content/neck-run";
import { SkillPage, SkillPreviewCard } from "@/features/skill-pages/skill-page";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/neck-run");

export default function Page() {
  return (
    <SkillPage
      className="skill-fretboard"
      title="Neck Run, a guitar note game"
      lead="Fly down a guitar neck in 3D and steer onto the string that has the called note before the gate arrives."
      guide={neckRunGuide}
    >
      <SkillPreviewCard path="/neck-run" action="Play Neck Run free">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small, already optimised still */}
        <img
          src="/models/neck-run/poster.webp"
          alt="A small violet flyer gliding along six guitar strings toward a row of notes"
          width={1280}
          height={560}
          fetchPriority="high"
          className="h-auto w-full"
        />
      </SkillPreviewCard>
    </SkillPage>
  );
}
