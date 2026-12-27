import { isPerfectTempo, scoreTempo, type TempoAnalysis } from "@/lib/scoring/tempo";
import { useAppStore, type SessionDraft } from "@/lib/store";

const KEY = "riffony-pending-score";
/** Long enough to finish signing up, short enough that the next person on a shared device doesn't get it. */
const KEEP_MS = 60 * 60_000;

/** The homepage timing test, written like any other session. */
export function timingTestSession(a: TempoAnalysis, bpm: number, startedAt: number, durationMs: number): SessionDraft {
  const scored = scoreTempo(a);
  return {
    exercise: "tempo-test",
    category: "tempo",
    tier: 0,
    startedAt: new Date(startedAt).toISOString(),
    durationMs,
    score: scored.score,
    accuracy: a.expectedCount ? a.hits.length / a.expectedCount : 0,
    avgReactionMs: a.meanAbsDeviation,
    bestReactionMs: a.hits.length ? Math.min(...a.hits.map((h) => Math.abs(h.deviation))) : null,
    correct: a.grades.perfect + a.grades.great,
    errors: a.missed + a.extra + a.grades.good + a.grades.off,
    breakdown: scored.components,
    stats: { bpm, meanAbsDeviation: a.meanAbsDeviation, missed: a.missed, extra: a.extra },
    configLabel: `${bpm} BPM`,
    perfect: isPerfectTempo(a),
  };
}

/** Keeps a score in this browser until its owner has signed up or in. */
export function keepScore(draft: SessionDraft, now = Date.now()) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ draft, at: now }));
  } catch {
    // Storage is blocked, so there is nowhere to keep it.
  }
}

/** Adds the kept score to the account that is now loaded, once. Returns what was saved. */
export function saveKeptScore(now = Date.now()): SessionDraft | null {
  let kept: { draft: SessionDraft; at: number } | null = null;
  try {
    kept = JSON.parse(localStorage.getItem(KEY) ?? "null");
    localStorage.removeItem(KEY);
  } catch {
    return null;
  }
  if (kept?.draft?.exercise !== "tempo-test" || !(now - kept.at < KEEP_MS)) return null;
  useAppStore.getState().recordSession(kept.draft);
  return kept.draft;
}
