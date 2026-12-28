"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Play, RotateCcw, Share2 } from "lucide-react";
import { TimingLane } from "@/components/training/timing-lane";
import { Button, ButtonLink } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useKeyPress } from "@/hooks/keyboard/use-key-press";
import { contextToPerformanceOffset, resumeAudio } from "@/lib/audio/context";
import { LookaheadScheduler } from "@/lib/audio/scheduler";
import { playClick } from "@/lib/audio/sounds";
import { authHref } from "@/lib/auth/callback";
import { BRAND } from "@/lib/product/brand";
import { analyzeTempo, type TempoAnalysis } from "@/lib/scoring/tempo";
import { keepScore, timingTestSession } from "@/lib/store/pending-score";
import { cn } from "@/lib/utils";
import { countStep } from "@/lib/visits/track";
import { JoinButton, JoinSignIn } from "./join";
import { LaneBackdrop } from "./lane-backdrop";

const BPM = 100;
const INTERVAL = 60_000 / BPM;
const HEARD = 4;
const SILENT = 8;
/** People keep tapping past the last beat, so the result ignores taps for this long. */
const SETTLE_MS = 1000;

/** Enough beats were tapped to say anything about someone's timing. */
const scored = (a: TempoAnalysis) => a.hits.length >= SILENT / 2;

type Phase = "idle" | "listen" | "tap" | "done";

/**
 * The landing stage, and the product in fifteen seconds: four clicks, then eight beats on your own.
 * Children are the page headline; it gives up the stage while you play. `join` puts an account first and the test second.
 */
export function TapTest({ children, intro, join }: { children: ReactNode; intro: string; join?: boolean }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [beat, setBeat] = useState(0);
  const [marks, setMarks] = useState<number[]>([]);
  const [result, setResult] = useState<TempoAnalysis | null>(null);
  const [failed, setFailed] = useState(false);
  const [settling, setSettling] = useState(false);

  const stage = useRef<HTMLElement>(null);
  const scheduler = useRef<LookaheadScheduler | null>(null);
  const timers = useRef<number[]>([]);
  const expected = useRef<number[]>([]);
  const taps = useRef<number[]>([]);
  const startedAt = useRef(0);

  const clear = useCallback(() => {
    scheduler.current?.stop();
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);
  useEffect(() => clear, [clear]);

  const start = async () => {
    clear();
    setFailed(false);
    try {
      const ctx = await resumeAudio();
      const first = ctx.currentTime + 0.3;
      const offset = contextToPerformanceOffset(ctx);
      const at = (i: number) => first * 1000 + i * INTERVAL + offset;

      taps.current = [];
      startedAt.current = Date.now();
      expected.current = Array.from({ length: SILENT }, (_, i) => at(HEARD + i));
      setMarks([]);
      setResult(null);
      setSettling(false);
      setBeat(0);
      setPhase("listen");
      countStep("try_started", "timing_test");

      scheduler.current ??= new LookaheadScheduler();
      scheduler.current.start(
        Array.from({ length: HEARD }, (_, i) => ({
          time: first + (i * INTERVAL) / 1000,
          play: (t: number) => playClick(t, { accent: i === 0, sound: "click", volume: 0.6 }),
        })),
      );

      const later = (when: number, fn: () => void) =>
        timers.current.push(window.setTimeout(fn, Math.max(0, when - performance.now())));
      for (let i = 0; i < HEARD; i++) later(at(i), () => setBeat(i + 1));
      later(at(HEARD) - INTERVAL / 2, () => setPhase("tap"));
      later(at(HEARD + SILENT - 1) + INTERVAL * 0.6, () => {
        const analysis = analyzeTempo(
          expected.current.map((time) => ({ time, segment: 0 })),
          taps.current.map((time) => ({ time, segment: 0 })),
          INTERVAL,
        );
        setResult(analysis);
        if (scored(analysis)) countStep("try_finished", "timing_test");
        setPhase("done");
        setSettling(true);
      });
      later(at(HEARD + SILENT - 1) + INTERVAL * 0.6 + SETTLE_MS, () => setSettling(false));
    } catch {
      clear();
      setPhase("idle");
      setFailed(true);
    }
  };

  const tap = (time: number) => {
    const nearest = expected.current.reduce((a, b) => (Math.abs(b - time) < Math.abs(a - time) ? b : a));
    if (Math.abs(time - nearest) > INTERVAL / 2) return;
    taps.current.push(time);
    setMarks((m) => [...m, time - nearest]);
  };

  const running = phase === "listen" || phase === "tap";
  useKeyPress((code, e) => {
    if (code !== "Space") return;
    e.preventDefault();
    if (!e.repeat) tap(e.timeStamp || performance.now());
  }, running);

  // The space bar scrolls the page, so it does nothing while you play or just after, or while still held.
  useEffect(() => {
    if (phase === "idle") return;
    const hold = (e: KeyboardEvent) => {
      if (e.code === "Space" && (running || settling || e.repeat)) e.preventDefault();
    };
    window.addEventListener("keydown", hold);
    window.addEventListener("keyup", hold);
    return () => {
      window.removeEventListener("keydown", hold);
      window.removeEventListener("keyup", hold);
    };
  }, [phase, running, settling]);

  useEffect(() => {
    if (phase === "done") stage.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [phase]);

  const heardEnough = result != null && scored(result);
  const ms = result ? Math.round(result.meanAbsDeviation) : 0;
  const lean = result ? Math.round(result.meanSignedDeviation) : 0;

  const save = () => {
    if (result) keepScore(timingTestSession(result, BPM, startedAt.current, (HEARD + SILENT) * INTERVAL));
  };

  const share = async () => {
    const text = `I was ${ms} ms from the beat on the ${BRAND.name} timing test. Can you get closer?`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${BRAND.name} timing test`, text, url: BRAND.url });
        return;
      } catch (error) {
        // They closed the menu. Anything else means it didn't open, so copy instead.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${BRAND.url}`);
      toast("Score copied");
    } catch {
      toast("Couldn’t copy your score");
    }
  };

  return (
    <section
      ref={stage}
      aria-label="Timing test"
      className="skill-tempo relative scroll-mt-16 flex min-h-[min(calc(100svh-4rem),46rem)] flex-col overflow-hidden border-b border-line"
    >
      <div className={phase === "idle" ? "contents" : "sr-only"}>
        {phase === "idle" && (
          <div
            className={cn(
              "relative shrink-0 sm:h-72 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-1/2",
              // On phones the lines fill whatever the text leaves, so both buttons fit without scrolling.
              join ? "min-h-28 flex-1 sm:flex-none" : "h-56",
            )}
          >
            <LaneBackdrop className="bottom-10 lg:bottom-16" />
            <div className="absolute inset-x-4 bottom-4 grid grid-cols-3 text-xs text-muted lg:inset-x-8 lg:bottom-8" aria-hidden>
              <span>Early</span>
              <span className="text-center">On the beat</span>
              <span className="text-right">Late</span>
            </div>
          </div>
        )}
        <div
          className={cn(
            "relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 pt-6 pb-10 sm:px-6 lg:py-16",
            join && "max-sm:flex-none",
          )}
        >
          <div className="lg:w-1/2 lg:pr-10">
            {children}
            {phase === "idle" && (
              <>
                {/* The largest text on the page, so it shows at once instead of fading in. */}
                <p className="mt-5 max-w-lg text-lg text-muted">{intro}</p>
                <div className="rise mt-7 flex flex-wrap gap-2" style={{ ["--i" as string]: 12 }}>
                  {join && <JoinButton />}
                  <Button
                    variant={join ? "secondary" : "primary"}
                    size="lg"
                    className="max-sm:w-full"
                    onClick={() => void start()}
                  >
                    <Play />
                    {join ? "Try the timing test" : "Start the click"}
                  </Button>
                </div>
                <p className="mt-3 min-h-5 text-sm text-muted" role={failed ? "alert" : undefined}>
                  {failed
                    ? "Your browser wouldn’t play sound. Check it isn’t blocked, then try again."
                    : join
                      ? "The test: hear four clicks, then tap the next eight beats. No account needed. Turn\u00a0your\u00a0sound\u00a0on."
                      : "No account needed. Turn your sound on."}
                </p>
                {join && <JoinSignIn />}
              </>
            )}
          </div>
        </div>
      </div>

      {phase !== "idle" && (
        <div className="flex flex-1 flex-col gap-5 p-4 sm:p-6">
          {running && (
            <button
              type="button"
              aria-label="Tap the beat"
              onPointerDown={(e) => {
                e.preventDefault();
                tap(performance.now());
              }}
              className={cn(
                "flex w-full flex-1 touch-manipulation flex-col items-center justify-center rounded-2xl select-none",
                phase === "listen" ? "bg-surface ring-1 ring-line ring-inset" : "bg-skill text-bg active:opacity-85",
              )}
            >
              <span className="font-display text-6xl font-bold tabular sm:text-[8rem] sm:leading-none">
                {phase === "listen" ? beat || "Listen" : "Tap"}
              </span>
              <span className="mt-4 px-4 text-lg">
                {phase === "listen" ? "Feel the beat" : "Keep it going, here or with the space bar"}
              </span>
            </button>
          )}

          {phase === "done" && result && (
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <div role="status" className="score-in w-full">
                {heardEnough ? (
                  <>
                    <p className="font-display text-6xl font-bold tabular sm:text-[8rem] sm:leading-none">
                      {ms} ms
                    </p>
                    <p className="mx-auto mt-5 max-w-md text-lg">
                      That’s how far you were from the beat on average.{" "}
                      {Math.abs(lean) <= 5
                        ? "You split evenly around it."
                        : lean < 0
                          ? "You lean early, so you rush a little."
                          : "You lean late, so you drag a little."}
                    </p>
                    <p className="mx-auto mt-3 max-w-md text-base text-muted">
                      A free account keeps this score, so you can see yourself improve.
                    </p>
                  </>
                ) : (
                  <p className="max-w-md text-lg">
                    Only {result.hits.length} of {SILENT} beats had a tap close to them. Try once more, and keep tapping
                    after the clicks stop.
                  </p>
                )}
                <div className={cn("mt-6 flex flex-wrap justify-center gap-2", settling && "pointer-events-none")}>
                  {heardEnough && (
                    <>
                      <ButtonLink
                        href={authHref("/register", "/progress")}
                        variant="primary"
                        size="lg"
                        className="max-sm:w-full"
                        onClick={save}
                      >
                        Save my score
                      </ButtonLink>
                      <Button size="lg" className="max-sm:w-full" onClick={() => void share()}>
                        <Share2 />
                        Share my score
                      </Button>
                    </>
                  )}
                  <Button size="lg" variant={heardEnough ? "ghost" : "secondary"} className="max-sm:w-full" onClick={() => void start()}>
                    <RotateCcw />
                    Try again
                  </Button>
                </div>
              </div>
            </div>
          )}

          <TimingLane marks={marks} span={150} tolerance={25} />
        </div>
      )}
    </section>
  );
}
