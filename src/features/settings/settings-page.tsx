"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/training/page-header";
import { Caps } from "@/components/training/caps";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Kbd, Select, Skeleton, Slider, Switch } from "@/components/ui/controls";
import { Segmented } from "@/components/ui/segmented";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { signOutAction } from "@/features/auth/actions";
import { authClient } from "@/lib/auth/client";
import { PlanCard } from "@/features/billing/plan-card";
import { ALL_FINGERS, fingerDisplay } from "@/features/finger-training/fingers";
import { INSTRUMENTS } from "@/lib/audio/instruments";
import { MAX_LATENCY_MS } from "@/lib/audio/latency";
import { listAudioInputs } from "@/lib/audio/microphone";
import { playClick, playFeedback } from "@/lib/audio/sounds";
import { resumeAudio } from "@/lib/audio/context";
import { TUNINGS } from "@/features/fretboard/engine/tuning";
import { DEFAULT_FRETBOARD, DEFAULT_KEY_MAPPING, DEFAULT_SETTINGS, SESSION_LENGTHS } from "@/lib/store/defaults";
import { useHydrated } from "@/hooks/use-hydrated";
import { useAppStore } from "@/lib/store";
import { progressSync } from "@/lib/store/progress-sync";
import { keyLabel } from "@/lib/utils";
import { LatencyCalibration } from "./latency-calibration";
import type {
  AccidentalPreference,
  FingerId,
  FretboardHandedness,
  InstrumentId,
  MetronomeSound,
  NoteInputSource,
  SessionLength,
  ThemePreference,
  TuningId,
} from "@/types";

export function SettingsPage({ footer }: { footer?: ReactNode }) {
  const hydrated = useHydrated();
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const updateFretboardSettings = useAppStore((s) => s.updateFretboardSettings);
  const resetProgress = useAppStore((s) => s.resetProgress);
  const restoreSnapshot = useAppStore((s) => s.restoreSnapshot);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [listeningFor, setListeningFor] = useState<FingerId | null>(null);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const router = useRouter();

  const signOut = async () => {
    setSigningOut(true);
    try {
      const { synced } = await progressSync.signOut(async () => {
        const { ok } = await signOutAction();
        if (!ok) throw new Error("Sign-out failed");
      });
      if (!synced) {
        toast("Signed out. Some progress hasn’t synced, so it stays in this browser until you sign in again.");
      }
      router.push("/");
    } catch {
      toast("Couldn’t sign you out. Check your connection and try again.");
      setSigningOut(false);
    }
  };

  useEffect(() => {
    void authClient.getSession().then(({ data }) => {
      setAccountEmail(data?.user?.email ?? null);
    });
  }, []);

  useEffect(() => {
    void listAudioInputs().then(setDevices).catch(() => {});
  }, [settings.audioInputDeviceId]);

  useEffect(() => {
    if (!listeningFor) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      updateSettings({
        keyMapping: { ...settings.keyMapping, [listeningFor]: e.code },
      });
      setListeningFor(null);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [listeningFor, settings.keyMapping, updateSettings]);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Settings" />

      <div className="space-y-4">
        <Card>
          <CardHeader
            title={<Caps>Account</Caps>}
            description={
              accountEmail
                ? "Your progress is saved to your account and follows you to any device."
                : "Sign in to keep your progress on every device."
            }
          />
          <CardBody className="space-y-4 pt-0">
            <Field label="Display name">
              <input
                className="h-11 w-56 rounded-lg border border-line-strong bg-bg px-3 text-sm text-fg hover:border-subtle"
                aria-label="Display name"
                value={settings.displayName}
                placeholder="Your name"
                onChange={(e) => updateSettings({ displayName: e.target.value.slice(0, 40) })}
              />
            </Field>
            {accountEmail ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-muted">
                  Signed in as <span className="text-fg">{accountEmail}</span>
                </div>
                <Button variant="secondary" size="sm" disabled={signingOut} onClick={() => void signOut()}>
                  {signingOut ? "Signing out…" : "Sign out"}
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <ButtonLink href="/login" variant="primary" size="sm">
                  Sign in
                </ButtonLink>
                <ButtonLink href="/register" variant="secondary" size="sm">
                  Create account
                </ButtonLink>
              </div>
            )}
          </CardBody>
        </Card>

        <PlanCard />

        <Card>
          <CardHeader title={<Caps>Sound</Caps>} />
          <CardBody className="divide-y divide-line pt-0">
            <Field label="Master volume" description="For everything you hear.">
              <Slider
                className="w-48"
                label="Master volume"
                min={0}
                max={1}
                step={0.05}
                value={settings.masterVolume}
                onChange={(v) => updateSettings({ masterVolume: v })}
                format={(v) => `${Math.round(v * 100)}%`}
              />
            </Field>
            <Field label="Metronome volume">
              <Slider
                className="w-48"
                label="Metronome volume"
                min={0}
                max={1}
                step={0.05}
                value={settings.metronomeVolume}
                onChange={(v) => updateSettings({ metronomeVolume: v })}
                format={(v) => `${Math.round(v * 100)}%`}
              />
            </Field>
            <Field label="Metronome sound">
              <div className="flex items-center gap-2">
                <Segmented
                  label="Metronome sound"
                  size="sm"
                  value={settings.metronomeSound}
                  onChange={(v) => updateSettings({ metronomeSound: v as MetronomeSound })}
                  options={[
                    { value: "click", label: "Click" },
                    { value: "woodblock", label: "Wood" },
                    { value: "beep", label: "Beep" },
                    { value: "soft", label: "Soft" },
                  ]}
                />
                <Button
                  size="sm"
                  onClick={async () => {
                    const ctx = await resumeAudio();
                    playClick(ctx.currentTime + 0.02, {
                      sound: settings.metronomeSound,
                      volume: settings.metronomeVolume * settings.masterVolume,
                      accent: true,
                    });
                  }}
                >
                  Preview
                </Button>
              </div>
            </Field>
            <Field label="Feedback sounds" description="A short sound when you get one right or wrong.">
              <div className="flex items-center gap-2">
                <Switch
                  label="Feedback sounds"
                  checked={settings.feedbackSounds}
                  onChange={(v) => updateSettings({ feedbackSounds: v })}
                />
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await resumeAudio();
                    playFeedback("success", settings.masterVolume * 0.5);
                  }}
                >
                  Test
                </Button>
              </div>
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={<Caps>Training defaults</Caps>} />
          <CardBody className="divide-y divide-line pt-0">
            <Field label="Session length" description="How long each exercise runs.">
              <Segmented
                label="Session length"
                size="sm"
                value={settings.sessionLength}
                onChange={(v) => updateSettings({ sessionLength: v as SessionLength })}
                options={(Object.keys(SESSION_LENGTHS) as SessionLength[]).map((k) => ({
                  value: k,
                  label: SESSION_LENGTHS[k].label,
                }))}
              />
            </Field>
            <Field label="Difficulty preference" description="Adaptive remembers your last unlocked tier per exercise.">
              <Segmented
                label="Difficulty preference"
                size="sm"
                value={settings.difficultyPreference}
                onChange={(v) => updateSettings({ difficultyPreference: v })}
                options={[
                  { value: "adaptive", label: "Adaptive" },
                  { value: "manual", label: "Manual" },
                ]}
              />
            </Field>
            <Field label="Daily goal (minutes)">
              <Slider
                className="w-48"
                label="Daily goal"
                min={5}
                max={60}
                step={5}
                value={settings.dailyGoalMinutes}
                onChange={(v) => updateSettings({ dailyGoalMinutes: v })}
                format={(v) => `${v} min`}
              />
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={<Caps>Finger keys</Caps>}
            description="Choose a finger, then press the key you want for it."
            action={
              <Button size="sm" variant="ghost" onClick={() => updateSettings({ keyMapping: DEFAULT_KEY_MAPPING })}>
                Reset keys
              </Button>
            }
          />
          <CardBody className="pt-0">
            <div className="grid gap-4 sm:grid-cols-2">
              {(["left", "right"] as const).map((hand) => (
                <div key={hand} className="space-y-2">
                  <div className="text-sm font-medium">{hand === "left" ? "Left hand" : "Right hand"}</div>
                  {ALL_FINGERS.filter((f) => f.startsWith(hand)).map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setListeningFor(id)}
                      className="flex w-full items-center justify-between min-h-11 rounded-lg bg-bg px-3 text-left text-sm ring-1 ring-inset ring-line transition-colors hover:bg-elevated"
                    >
                      <span className="text-muted">{fingerDisplay(id).fingerLabel}</span>
                      {listeningFor === id ? (
                        <span className="text-accent">Press a key…</span>
                      ) : (
                        <Kbd size="sm">{keyLabel(settings.keyMapping[id])}</Kbd>
                      )}
                    </button>
                  ))}
                </div>
              ))}
            </div>
            <p className="mt-3 text-sm text-muted">
              Both thumbs can share the space bar.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={<Caps>Audio input</Caps>} description="For notes, voice and playing along on the fretboard." />
          <CardBody className="divide-y divide-line pt-0">
            <Field label="Instrument profile">
              <Select
                value={settings.instrument}
                onChange={(e) => updateSettings({ instrument: e.target.value as InstrumentId })}
              >
                {(Object.keys(INSTRUMENTS) as InstrumentId[]).map((id) => (
                  <option key={id} value={id}>
                    {INSTRUMENTS[id].name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Note input source">
              <Segmented
                label="Note input"
                size="sm"
                value={settings.noteInputSource}
                onChange={(v) => updateSettings({ noteInputSource: v as NoteInputSource })}
                options={[
                  { value: "microphone", label: "Microphone" },
                  { value: "midi", label: "MIDI" },
                ]}
              />
            </Field>
            <Field label="Input device">
              <Select
                className="max-w-[220px]"
                value={settings.audioInputDeviceId}
                onChange={(e) => updateSettings({ audioInputDeviceId: e.target.value })}
              >
                <option value="">System default</option>
                {devices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || "Microphone"}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Noise gate" description="Sounds quieter than this are ignored. Notes can set it for you.">
              <Slider
                className="w-48"
                label="Noise gate"
                min={0.002}
                max={0.08}
                step={0.001}
                value={settings.noiseGate}
                onChange={(v) => updateSettings({ noiseGate: v })}
                format={(v) => v.toFixed(3)}
              />
            </Field>
            <Field label="Latency offset (ms)" description="Added to every tap. If taps read as late when they feel right, use a negative number.">
              <Slider
                className="w-48"
                label="Latency offset"
                min={-MAX_LATENCY_MS}
                max={MAX_LATENCY_MS}
                step={1}
                value={settings.latencyOffsetMs}
                onChange={(v) => updateSettings({ latencyOffsetMs: v })}
                format={(v) => `${v} ms`}
              />
            </Field>
            <LatencyCalibration />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={<Caps>Fretboard</Caps>}
            description="Changing the tuning updates every position."
            action={
              <Button size="sm" variant="ghost" onClick={() => updateFretboardSettings({ ...DEFAULT_FRETBOARD })}>
                Reset
              </Button>
            }
          />
          <CardBody className="divide-y divide-line pt-0">
            <Field label="Tuning">
              <Select
                value={settings.fretboard.tuningId}
                onChange={(e) => updateFretboardSettings({ tuningId: e.target.value as TuningId })}
              >
                {(Object.keys(TUNINGS) as Exclude<TuningId, "custom">[]).map((id) => (
                  <option key={id} value={id}>
                    {TUNINGS[id].label} ({TUNINGS[id].description})
                  </option>
                ))}
                <option value="custom">Custom</option>
              </Select>
            </Field>
            <Field label="Fret count">
              <Segmented
                label="Fret count"
                size="sm"
                value={settings.fretboard.fretCount}
                onChange={(v) =>
                  updateFretboardSettings({
                    fretCount: v as 12 | 15 | 17 | 21 | 24,
                    maxFret: Math.min(settings.fretboard.maxFret, v as number),
                  })
                }
                options={[12, 15, 17, 21, 24].map((n) => ({ value: n, label: String(n) }))}
              />
            </Field>
            <Field label="Handedness" description="Mirrors the fretboard for left-handed visualization.">
              <Segmented
                label="Handedness"
                size="sm"
                value={settings.fretboard.handedness}
                onChange={(v) => updateFretboardSettings({ handedness: v as FretboardHandedness })}
                options={[
                  { value: "right", label: "Right" },
                  { value: "left", label: "Left" },
                ]}
              />
            </Field>
            <Field label="Accidentals">
              <Segmented
                label="Accidentals"
                size="sm"
                value={settings.fretboard.accidentalPreference}
                onChange={(v) => updateFretboardSettings({ accidentalPreference: v as AccidentalPreference })}
                options={[
                  { value: "sharps", label: "Sharps" },
                  { value: "flats", label: "Flats" },
                ]}
              />
            </Field>
            <Field label="Show octave numbers">
              <Switch
                label="Show octave numbers"
                checked={settings.fretboard.showOctaves}
                onChange={(v) => updateFretboardSettings({ showOctaves: v })}
              />
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={<Caps>Finger training help</Caps>}
            description="Harder levels hide this help. Change it here without affecting your score."
          />
          <CardBody className="divide-y divide-line pt-0">
            <Field label="Show hand illustrations" description="When off, only PIMA labels and prompts remain.">
              <Switch
                label="Show hand illustrations"
                checked={settings.showFingerHands}
                onChange={(v) => updateSettings({ showFingerHands: v })}
              />
            </Field>
            <Field
              label="Show finger names"
              description="Adds thumb, index and so on beside the letters P, I, M, A and C."
            >
              <Switch
                label="Show finger names"
                checked={settings.showFingerAnatomicalNames}
                onChange={(v) => updateSettings({ showFingerAnatomicalNames: v })}
              />
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={<Caps>Visual feedback</Caps>} />
          <CardBody className="divide-y divide-line pt-0">
            <Field label="Beat flash" description="Light up the tempo pad on each click.">
              <Switch
                label="Beat flash"
                checked={settings.showBeatFlash}
                onChange={(v) => updateSettings({ showBeatFlash: v })}
              />
            </Field>
            <Field label="Timing offsets" description="Show early/late deviation graph and stats after Maintain the Tempo.">
              <Switch
                label="Timing offsets"
                checked={settings.showTimingOffsets}
                onChange={(v) => updateSettings({ showTimingOffsets: v })}
              />
            </Field>
            <Field label="Reduce motion">
              <Switch
                label="Reduce motion"
                checked={settings.reducedMotion}
                onChange={(v) => updateSettings({ reducedMotion: v })}
              />
            </Field>
            <Field label="Theme">
              <Segmented
                label="Theme"
                size="sm"
                value={settings.theme}
                onChange={(v) => updateSettings({ theme: v as ThemePreference })}
                options={[
                  { value: "dark", label: "Dark" },
                  { value: "light", label: "Light" },
                  { value: "system", label: "System" },
                ]}
              />
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={<Caps>Data</Caps>} description="Both can be undone right after." />
          <CardBody className="flex flex-wrap gap-2 pt-0">
            <Button
              variant="secondary"
              onClick={() => {
                const previous = settings;
                updateSettings({ ...DEFAULT_SETTINGS, displayName: settings.displayName });
                toast("Settings restored to defaults", { label: "Undo", onClick: () => updateSettings(previous) });
              }}
            >
              Reset settings
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                const snap = resetProgress();
                toast("Progress cleared", {
                  label: "Undo",
                  onClick: () => restoreSnapshot(snap),
                });
              }}
            >
              Clear progress
            </Button>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={<Caps>Help</Caps>}
            description="Questions, problems and ideas are all welcome."
            action={<ButtonLink href="/contact">Contact us</ButtonLink>}
          />
          <CardBody className="pt-0" />
        </Card>

        {footer}
      </div>
    </div>
  );
}
