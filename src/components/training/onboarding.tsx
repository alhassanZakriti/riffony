"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { SKILL_BY_ID } from "@/lib/product/skills";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";
import { SkillLight, SkillVisual } from "./skill-visual";

export function OnboardingCard({
  skill,
  title,
  steps,
  actionLabel = "Set up my first session",
  as: Heading = "h1",
  className,
  onContinue,
}: {
  skill: Category;
  title: string;
  steps: ReactNode[];
  actionLabel?: string;
  as?: "h1" | "h2";
  className?: string;
  onContinue: () => void;
}) {
  return (
    <div
      className={cn(
        SKILL_BY_ID[skill].className,
        "relative mx-auto max-w-xl overflow-hidden rounded-2xl bg-surface p-6 ring-1 ring-inset ring-line sm:p-8",
        className,
      )}
    >
      <SkillLight />
      <div className="relative">
        <SkillVisual skill={skill} className="max-w-44" />
        <Heading className="heading-caps mt-6 text-3xl sm:text-4xl">{title}</Heading>
        <ul className="mt-4 divide-y divide-line">
          {steps.map((step, i) => (
            <li key={i} className="py-3.5 text-base text-muted">
              {step}
            </li>
          ))}
        </ul>
        <Button variant="primary" size="lg" className="mt-6" onClick={onContinue}>
          {actionLabel}
        </Button>
      </div>
    </div>
  );
}
