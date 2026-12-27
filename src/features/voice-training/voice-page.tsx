"use client";

import { useMemo, useState } from "react";
import { ChevronRight, Lock, Play } from "lucide-react";
import { PageHeader } from "@/components/training/page-header";
import { StatRow, StatTile } from "@/components/dashboard/stat-tile";
import { TierSelector } from "@/components/training/tier-selector";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/controls";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { bestScoreForTier, tierProgress } from "@/features/gamification/tiers";
import { useHydrated } from "@/hooks/use-hydrated";
import { useAppStore } from "@/lib/store";
import { cn, formatPercent } from "@/lib/utils";
import type { Tier } from "@/types";
import { midiLabel } from "./theory";
import {
  highestVoiceTier,
  isModeUnlocked,
  recommendVoiceMode,
  unlockHint,
  voiceOverview,
} from "./progression";
import { GuidedVoiceSession } from "./sessions/guided-sessions";
import { MatchSession } from "./sessions/match-session";
import {
  VOICE_MODE_BLURB,
  VOICE_MODE_LABEL,
  VOICE_MODES,
  type VoiceMode,
} from "./types";

export function VoicePage() {
  const hydrated = useHydrated();
  const sessions = useAppStore((s) => s.sessions);
  const voiceProgress = useAppStore((s) => s.voiceProgress);
  const lastTier = useAppStore((s) => s.lastTier["voice-match"] ?? 0);
  const unlockedTier = highestVoiceTier(sessions);
  const progressInfo = tierProgress(sessions, "voice");
  const bestByTier = bestScoreForTier(sessions, "voice-match");

  const [tier, setTier] = useState<Tier>(Math.min(lastTier, unlockedTier) as Tier);
  const [mode, setMode] = useState<VoiceMode | null>(null);

  const overview = useMemo(() => voiceOverview(sessions, voiceProgress), [sessions, voiceProgress]);
  const rec = recommendVoiceMode(voiceProgress);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (mode) {
    return (
      <div className="skill-voice">
        {mode === "match" ? (
          <MatchSession tier={tier} onExit={() => setMode(null)} />
        ) : (
          <GuidedVoiceSession mode={mode} tier={tier} onExit={() => setMode(null)} />
        )}
      </div>
    );
  }

  const range =
    overview.low != null && overview.high != null ? `${midiLabel(overview.low)} to ${midiLabel(overview.high)}` : null;

  return (
    <div className="skill-voice mx-auto max-w-3xl">
      <PageHeader
        title="Voice"
        description="Hear a pitch, sing it, and see how close you land. Keep it comfortable: never force a high or low note."
      />

      <Card>
        <CardHeader title={`Suggested: ${VOICE_MODE_LABEL[rec.mode]}`} description={rec.reason} />
        <CardBody className="space-y-6">
          <TierSelector
            value={tier}
            unlocked={unlockedTier}
            onChange={setTier}
            bestByTier={bestByTier}
            progress={progressInfo}
          />
          <Button variant="primary" size="lg" onClick={() => setMode(rec.mode)}>
            <Play />
            Start {VOICE_MODE_LABEL[rec.mode].toLowerCase()}
          </Button>
        </CardBody>
      </Card>

      <section className="mt-8" aria-labelledby="voice-modes">
        <h2 id="voice-modes" className="heading-caps mb-3 text-lg">
          All voice exercises
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {VOICE_MODES.map((m) => {
            const open = isModeUnlocked(voiceProgress, m);
            const stats = voiceProgress.modes[m];
            return (
              <li key={m} className="sm:last:odd:col-span-2">
                <button
                  type="button"
                  aria-disabled={!open || undefined}
                  onClick={() => (open ? setMode(m) : toast(unlockHint(m)))}
                  className={cn(
                    "flex h-full w-full items-center gap-4 rounded-xl p-4 text-left ring-1 ring-inset ring-line transition-colors sm:p-5",
                    open ? "bg-surface hover:bg-elevated" : "cursor-not-allowed",
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-base font-semibold", !open && "text-subtle")}>
                      {VOICE_MODE_LABEL[m]}
                    </span>
                    <span className={cn("block text-sm", open ? "text-muted" : "text-subtle")}>
                      {open ? VOICE_MODE_BLURB[m] : unlockHint(m)}
                    </span>
                  </span>
                  {stats && (
                    <span className="shrink-0 text-sm text-muted tabular">Best {Math.round(stats.bestScore)}</span>
                  )}
                  {open ? (
                    <ChevronRight className="size-5 shrink-0 text-subtle" aria-hidden />
                  ) : (
                    <Lock className="size-4 shrink-0 text-subtle" aria-label="Locked" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {overview.sessions > 0 && (
        <section className="mt-8" aria-labelledby="voice-stats">
          <h2 id="voice-stats" className="heading-caps mb-3 text-lg">
            Your voice so far
          </h2>
          <StatRow>
            <StatTile label="Pitch accuracy" value={formatPercent(overview.pitchAccuracy)} />
            <StatTile label="Steadiness" value={formatPercent(overview.pitchStability)} />
            <StatTile label="Intervals" value={formatPercent(overview.intervalAccuracy)} />
            <StatTile label="Comfortable range" value={range ?? "—"} hint={range ? undefined : "Do Vocal Range to find it"} />
          </StatRow>
        </section>
      )}
    </div>
  );
}
