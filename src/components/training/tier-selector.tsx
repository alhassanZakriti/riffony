"use client";

import { useRef, type KeyboardEvent } from "react";
import { Check, Lock } from "lucide-react";
import { toast } from "@/components/ui/toast";
import { TIER_NAMES, TIERS, UNLOCK_RULE, unlockHint, type TierProgress } from "@/features/gamification/tiers";
import { cn } from "@/lib/utils";
import type { Tier } from "@/types";

export function TierSelector({
  value,
  unlocked,
  onChange,
  bestByTier,
  progress,
  label = "Difficulty",
}: {
  value: Tier;
  unlocked: Tier;
  onChange: (t: Tier) => void;
  /** Best score per tier, if any. */
  bestByTier?: Partial<Record<Tier, number>>;
  progress?: TierProgress;
  label?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent) => {
    const dir =
      e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const open = unlocked + 1;
    const next = ((value + dir + open) % open) as Tier;
    refs.current[next]?.focus();
    onChange(next);
  };

  return (
    <div className="space-y-2">
      <div className="text-sm font-medium">{label}</div>
      <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TIERS.map((t) => {
          const isLocked = t > unlocked;
          const isSelected = t === value;
          const best = bestByTier?.[t];
          const completed = best != null && best >= UNLOCK_RULE.score;
          return (
            <button
              key={t}
              ref={(el) => {
                refs.current[t] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-disabled={isLocked || undefined}
              tabIndex={isSelected ? 0 : -1}
              onKeyDown={onKey}
              onClick={() => (isLocked ? toast(unlockHint(t)) : onChange(t))}
              className={cn(
                "flex min-h-16 flex-col justify-center rounded-lg px-4 py-2.5 text-left transition-colors",
                isLocked
                  ? "cursor-not-allowed text-subtle ring-1 ring-inset ring-line"
                  : isSelected
                    ? "bg-elevated text-fg shadow-[inset_0_0_0_2px_var(--accent)]"
                    : "bg-bg text-fg ring-1 ring-inset ring-line hover:bg-elevated",
              )}
            >
              <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                {TIER_NAMES[t]}
                {isLocked ? (
                  <Lock className="size-3.5" aria-hidden />
                ) : completed ? (
                  <Check className="size-4 text-success" aria-hidden />
                ) : null}
              </span>
              <span className={cn("text-xs", !isLocked && "text-muted")}>
                {isLocked ? "Locked" : best != null ? `Best ${Math.round(best)}` : "Not played yet"}
              </span>
            </button>
          );
        })}
      </div>
      {progress && progress.next != null && (
        <p className="text-sm text-muted">
          {TIER_NAMES[progress.next]} opens after {progress.needed} {TIER_NAMES[progress.current]} sessions scoring{" "}
          {UNLOCK_RULE.score} or more with {Math.round(UNLOCK_RULE.accuracy * 100)}% accuracy. You have{" "}
          {progress.qualifying}.
        </p>
      )}
    </div>
  );
}
