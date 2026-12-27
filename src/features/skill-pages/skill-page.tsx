import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import { authHref } from "@/lib/auth/callback";
import type { PublicPath } from "@/lib/seo/pages";
import { Guide, SignInHint } from "./guide";
import { HideWhileTraining } from "./hide-while-training";
import type { SkillGuide } from "./types";

/** A skill as visitors see it: what it is, something to try or look at, then the guide. */
export function SkillPage({
  title,
  lead,
  guide,
  className,
  children,
}: {
  title: string;
  lead: string;
  guide: SkillGuide;
  className: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <HideWhileTraining className="px-4 pt-8 pb-6 sm:px-6 sm:pt-12 sm:pb-8">
        <div className="mx-auto max-w-3xl">
          <h1 className="font-display text-3xl font-semibold sm:text-5xl">{title}</h1>
          <p className="mt-3 text-lg text-muted">{lead}</p>
        </div>
      </HideWhileTraining>
      {children}
      <GuideBelow guide={guide} />
    </div>
  );
}

export function GuideBelow({ guide }: { guide: SkillGuide }) {
  return (
    <HideWhileTraining className="px-4 pt-14 pb-20 sm:px-6 sm:pt-20">
      <Guide guide={guide} />
    </HideWhileTraining>
  );
}

/** For skills that need an account: a look at the exercise, and the way in. */
export function SkillPreviewCard({
  path,
  action,
  children,
}: {
  path: PublicPath;
  action: string;
  children: ReactNode;
}) {
  return (
    <div className="px-4 sm:px-6">
      <div className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-line bg-surface">
        {children}
        <div className="p-5 pt-4 text-center sm:p-6">
          <ButtonLink href={authHref("/register", path)} variant="primary" size="lg" className="max-sm:w-full">
            {action}
          </ButtonLink>
          <p className="mt-3 text-sm text-muted">Free during early access. Needs a free account, no card.</p>
          <SignInHint path={path} />
        </div>
      </div>
    </div>
  );
}

/** The backdrop for a drawn preview, lit in the skill's color. */
export const PreviewStage = ({ children }: { children: ReactNode }) => (
  <div
    className="flex h-48 items-center justify-center p-5 sm:h-64"
    style={{
      background:
        "radial-gradient(110% 100% at 50% 0%, color-mix(in oklab, var(--skill) 30%, transparent), transparent 75%)",
    }}
  >
    {children}
  </div>
);
