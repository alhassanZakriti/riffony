"use client";

import { Check, Lock } from "lucide-react";
import { SetupField } from "@/components/training/session-stage";
import { cn, formatPercent } from "@/lib/utils";
import { stringProgressSummary, type NoteMasteryMap } from "./progression";

export function StringProgressPanel({
  mastery,
  activeStrings,
  focusString,
}: {
  mastery: NoteMasteryMap;
  activeStrings: number[];
  focusString: number | null;
}) {
  const rows = stringProgressSummary(mastery);

  return (
    <SetupField label="Strings">
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {rows.map((row) => {
          const accuracy = row.recentAccuracy ?? row.accuracy;
          return (
            <li
              key={row.string}
              className={cn(
                "rounded-lg bg-bg px-4 py-3 ring-1 ring-inset ring-line",
                !row.unlocked && "bg-transparent text-subtle",
                (focusString === row.string || (focusString == null && activeStrings.includes(row.string))) &&
                  "ring-2 ring-skill",
              )}
            >
              <div className="flex items-center justify-between gap-2 text-sm font-semibold">
                String {row.string}, {row.label}
                {!row.unlocked ? (
                  <Lock className="size-3.5" aria-label="Locked" />
                ) : row.mastered ? (
                  <Check className="size-4 text-success" aria-label="Learned" />
                ) : null}
              </div>
              <div className={cn("mt-0.5 text-xs", row.unlocked && "text-muted")}>
                {!row.unlocked
                  ? "Opens when you know the last one"
                  : `Frets 0 to ${row.maxFret}, ${accuracy != null ? `${formatPercent(accuracy)} right` : "new"}`}
              </div>
            </li>
          );
        })}
      </ul>
    </SetupField>
  );
}
