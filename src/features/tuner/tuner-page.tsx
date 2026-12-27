"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Mic, MicOff } from "lucide-react";
import { Caps } from "@/components/training/caps";
import { PageHeader } from "@/components/training/page-header";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Select, Skeleton, Slider } from "@/components/ui/controls";
import { pitchClassName } from "@/features/fretboard/engine/note-calculator";
import { useHydrated } from "@/hooks/use-hydrated";
import { getAudioContext, resumeAudio } from "@/lib/audio/context";
import { describeMicError, MicrophoneInput } from "@/lib/audio/microphone";
import { PitchEngine } from "@/lib/audio/pitch-engine";
import { playFeedback, playTone } from "@/lib/audio/sounds";
import { frequencyToMidiFloat, midiToNote } from "@/lib/music/notes";
import { useAppStore } from "@/lib/store";
import { clamp, cn } from "@/lib/utils";
import {
  centsFrom,
  foldToString,
  IN_TUNE_CENTS,
  nearestString,
  StringHold,
  TUNER_PROFILE,
  TUNER_TUNINGS,
} from "./engine";

interface Reading {
  string: number;
  cents: number;
}

/** A reading stays on screen this long after the string dies away. */
const LINGER_MS = 1800;
const TONE_SECONDS = 2.2;

const isAccidental = (midi: number) => [1, 3, 6, 8, 10].includes(midi % 12);

export function TunerPage() {
  const hydrated = useHydrated();
  if (!hydrated) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-96" />
      </div>
    );
  }
  return <Tuner />;
}

function Tuner() {
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const a4 = settings.tunerReferenceHz;

  const tunings = useMemo(() => {
    if (settings.fretboard.tuningId !== "custom") return TUNER_TUNINGS;
    const openMidi = settings.fretboard.customOpenMidi;
    const description = openMidi.map((m) => pitchClassName(m)).join(" ");
    return [...TUNER_TUNINGS, { id: "custom", label: "Your custom tuning", description, openMidi }];
  }, [settings.fretboard.customOpenMidi, settings.fretboard.tuningId]);

  const [tuningId, setTuningId] = useState<string>(settings.fretboard.tuningId);
  const tuning = tunings.find((t) => t.id === tuningId) ?? tunings[0];
  const names = tuning.openMidi.map((m) =>
    pitchClassName(m, tuning.id === "open-d" || !tuning.openMidi.some(isAccidental) ? "sharps" : "flats"),
  );

  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState<Reading | null>(null);
  const [locked, setLocked] = useState<number | null>(null);
  const [tuned, setTuned] = useState<boolean[]>(() => Array(6).fill(false));

  const engineRef = useRef<PitchEngine | null>(null);
  const toneRef = useRef<{ stop: (when?: number) => void } | null>(null);
  const holdRef = useRef(new StringHold());
  const heardRef = useRef({ string: -1, at: 0 });
  /** The app's own sounds reach the microphone, so readings are ignored until this time. */
  const deafUntil = useRef(0);
  const ignoreFor = useCallback((ms: number) => {
    deafUntil.current = performance.now() + ms;
  }, []);

  const stop = useCallback(() => {
    engineRef.current?.dispose();
    engineRef.current = null;
    toneRef.current?.stop();
    toneRef.current = null;
    setListening(false);
    setReading(null);
  }, []);

  // Leaving the page hides it rather than unmounting it; the microphone must still turn off.
  useEffect(() => stop, [stop]);

  const start = async () => {
    setError(null);
    try {
      await resumeAudio();
      engineRef.current?.dispose();
      const mic = await MicrophoneInput.open(TUNER_PROFILE, settings.audioInputDeviceId || undefined);
      const engine = new PitchEngine(mic, TUNER_PROFILE, Math.min(settings.noiseGate, 0.006));
      engineRef.current = engine;
      engine.start();
      setListening(true);
    } catch (err) {
      setError(describeMicError(err));
      stop();
    }
  };

  useEffect(() => {
    const engine = engineRef.current;
    if (!listening || !engine) return;
    const hold = holdRef.current;
    hold.reset();

    const unsubscribe = engine.onFrame((frame) => {
      const now = performance.now();
      if (now < deafUntil.current) return;
      if (frame.frequency === null) {
        if (heardRef.current.at && now - heardRef.current.at > LINGER_MS) {
          heardRef.current = { string: -1, at: 0 };
          setReading(null);
        }
        return;
      }
      const string = locked ?? nearestString(frame.frequency, tuning.openMidi, a4);
      const midi = tuning.openMidi[string];
      const frequency = locked === null ? frame.frequency : foldToString(frame.frequency, midi, a4);
      if (string !== heardRef.current.string || now - heardRef.current.at > 400) hold.reset();
      heardRef.current = { string, at: now };

      const { cents, held } = hold.push(centsFrom(frequency, midi, a4), now);
      setReading({ string, cents });
      if (!held) return;
      setTuned((done) => {
        if (done[string]) return done;
        return done.map((d, i) => d || i === string);
      });
    });
    return () => {
      unsubscribe();
    };
  }, [a4, listening, locked, tuning]);

  const count = tuned.filter(Boolean).length;
  const previousCount = useRef(0);
  useEffect(() => {
    if (count > previousCount.current && settings.feedbackSounds) {
      ignoreFor(350);
      playFeedback("success", settings.masterVolume * 0.6);
    }
    previousCount.current = count;
  }, [count, ignoreFor, settings.feedbackSounds, settings.masterVolume]);

  const reset = () => {
    setTuned(Array(6).fill(false));
    setLocked(null);
    setReading(null);
    holdRef.current.reset();
  };

  const chooseString = async (i: number) => {
    await resumeAudio();
    setLocked(i);
    setReading(null);
    toneRef.current?.stop();
    ignoreFor(TONE_SECONDS * 1000);
    // Shift the tone with the reference pitch, so matching by ear and by needle agree.
    const midi = tuning.openMidi[i] + (frequencyToMidiFloat(a4) - 69);
    toneRef.current = playTone(midi, getAudioContext().currentTime + 0.02, TONE_SECONDS, settings.masterVolume);
  };

  const shown = reading?.string ?? locked;
  const cents = reading ? reading.cents : null;
  const inTune = cents !== null && Math.abs(cents) <= IN_TUNE_CENTS;
  const allTuned = count === 6;

  const message = !listening
    ? "Turn on the microphone, then pluck a string."
    : allTuned && !reading
      ? "All six strings are in tune."
      : cents === null
        ? locked !== null
          ? `Pluck the ${names[locked]} string.`
          : "Pluck one string and let it ring."
        : inTune
          ? "In tune"
          : cents < 0
            ? "Too low. Tighten the string."
            : "Too high. Loosen the string.";

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader
        title="Tuner"
        description="Pluck a string and match the middle line. Your microphone sound stays on this device."
      />

      <Card>
        <CardBody className="space-y-6">
          <div className="flex min-h-40 flex-col items-center justify-center text-center">
            {shown !== null && (
              <p className={cn("mb-3 font-display leading-none font-bold", inTune ? "text-success" : "text-fg")}>
                <span className="text-6xl sm:text-[7rem]">{names[shown]}</span>
                <span className="ml-1 align-baseline text-2xl text-muted">
                  {midiToNote(tuning.openMidi[shown]).octave}
                </span>
              </p>
            )}
            <p className="text-lg font-medium" role="status">
              {message}
            </p>
          </div>

          <PitchRuler cents={cents} />

          {error && (
            <p role="alert" className="rounded-lg bg-error/12 px-4 py-3 text-sm text-error ring-1 ring-inset ring-error/30">
              {error}
            </p>
          )}

          <div className="space-y-3">
            <div className="flex min-h-9 items-center justify-between gap-3">
              <p className="text-sm font-medium">
                {locked === null ? "Pick a string to hear its note" : `Listening for ${names[locked]} only`}
              </p>
              {locked !== null && (
                <Button size="sm" variant="ghost" onClick={() => setLocked(null)}>
                  Detect the string for me
                </Button>
              )}
            </div>
            <div className="grid grid-cols-6 gap-2">
              {tuning.openMidi.map((midi, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={locked === i}
                  aria-label={`String ${6 - i}, ${names[i]}${tuned[i] ? ", in tune" : ""}. Play its note`}
                  onClick={() => void chooseString(i)}
                  className={cn(
                    "relative flex h-20 flex-col items-center justify-center rounded-lg transition-colors",
                    shown === i
                      ? "bg-elevated shadow-[inset_0_0_0_2px_var(--accent)]"
                      : "bg-bg ring-1 ring-inset ring-line hover:bg-elevated",
                  )}
                >
                  <span className="font-display text-xl font-bold">{names[i]}</span>
                  <span className="mt-1 flex h-4 items-center text-xs text-muted">
                    {tuned[i] ? <Check className="size-4 text-success" aria-hidden /> : midiToNote(midi).octave}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {listening ? (
              <Button size="lg" onClick={stop}>
                <MicOff />
                Turn off microphone
              </Button>
            ) : (
              <Button variant="primary" size="lg" onClick={() => void start()}>
                <Mic />
                {error ? "Try again" : "Turn on microphone"}
              </Button>
            )}
            {count > 0 && (
              <Button size="lg" variant="ghost" onClick={reset}>
                Start over
              </Button>
            )}
            {allTuned && (
              <ButtonLink href="/neck-run" size="lg" variant="ghost">
                Play Neck Run
              </ButtonLink>
            )}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={<Caps>Tuning</Caps>} />
        <CardBody className="divide-y divide-line pt-0">
          <Field label="Tune to">
            <Select
              aria-label="Tuning"
              value={tuning.id}
              onChange={(e) => {
                setTuningId(e.target.value);
                reset();
              }}
            >
              {tunings.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label} ({t.description})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Reference pitch" description="Leave this at 440 Hz unless you play with others who tune differently.">
            <Slider
              className="w-56"
              label="Reference pitch for A, in hertz"
              min={430}
              max={450}
              value={a4}
              onChange={(v) => updateSettings({ tunerReferenceHz: v })}
              format={(v) => `${v} Hz`}
            />
          </Field>
        </CardBody>
      </Card>
    </div>
  );
}

const TICKS = Array.from({ length: 21 }, (_, i) => (i - 10) * 5);

/** Fifty cents either way, with the in-tune zone drawn to scale. */
function PitchRuler({ cents }: { cents: number | null }) {
  const at = (v: number) => 50 + clamp(v, -50, 50) * 0.96;
  const inTune = cents !== null && Math.abs(cents) <= IN_TUNE_CENTS;

  return (
    <div>
      <div className="relative h-24 overflow-hidden rounded-lg bg-bg ring-1 ring-inset ring-line" aria-hidden>
        <div
          className={cn("absolute inset-y-0 transition-colors", inTune ? "bg-success/30" : "bg-success/14")}
          style={{ left: `${at(-IN_TUNE_CENTS)}%`, right: `${100 - at(IN_TUNE_CENTS)}%` }}
        />
        {TICKS.map((t) => (
          <span
            key={t}
            className={cn(
              "absolute bottom-0 w-px -translate-x-1/2",
              t === 0 ? "h-full w-0.5 bg-success" : t % 25 === 0 ? "h-8 bg-line-strong" : "h-4 bg-line-strong/70",
            )}
            style={{ left: `${at(t)}%` }}
          />
        ))}
        {cents !== null && (
          <span
            className={cn(
              "absolute inset-y-3 w-2 -translate-x-1/2 rounded-full transition-[left,background-color] duration-100 ease-out",
              inTune ? "bg-success" : "bg-warning",
            )}
            style={{ left: `${at(cents)}%` }}
          />
        )}
      </div>
      <div className="mt-2 grid grid-cols-3 text-xs text-muted">
        <span>Low</span>
        <span className="text-center tabular">
          {cents === null ? "In tune" : `${Math.round(cents) > 0 ? "+" : ""}${Math.round(cents) || 0} cents`}
        </span>
        <span className="text-right">High</span>
      </div>
    </div>
  );
}
