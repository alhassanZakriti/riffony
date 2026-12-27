import type { Skill } from "@/lib/product/skills";
import { cn } from "@/lib/utils";

/** A skill's icon on its own color. The color never appears without the icon or name. */
export function SkillIcon({ skill, size = "md" }: { skill: Skill; size?: "sm" | "md" }) {
  const Icon = skill.icon;
  return (
    <span
      className={cn(
        skill.className,
        "flex shrink-0 items-center justify-center rounded-lg bg-skill/16 text-skill ring-1 ring-inset ring-skill/25",
        size === "sm" ? "size-9" : "size-12",
      )}
      aria-hidden
    >
      <Icon className={size === "sm" ? "size-4.5" : "size-6"} />
    </span>
  );
}
