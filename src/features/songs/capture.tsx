"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AppWindow, ArrowLeft, Mic, Square } from "lucide-react";
import { MicMeter } from "@/components/audio/mic-meter";
import { Caps } from "@/components/training/caps";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/controls";
import { describeMicError } from "@/lib/audio/microphone";
import type { Song } from "@/lib/chords/types";
import { useAppStore } from "@/lib/store";
import { formatClock } from "@/lib/utils";
import { analyzeSound, newSong } from "./analyze";
import { MAX_MINUTES, readAudioFile, SongError, titleFromFile } from "./audio-file";
import { TextField } from "./dialog";
import { FileButton } from "./file-button";
import { rememberFile } from "./open-files";
import type { SongLink } from "./links";
import { OpenLink } from "./open-link";
import { SongRecorder } from "./recorder";
import type { Sound } from "./samples";
import { describeTabError } from "./tab-audio";
import { useWakeLock } from "./use-wake-lock";

/** Quieter than this for a while means the song isn't reaching the microphone. */
const FAINT = 0.003;

const explain = (error: unknown) =>
  error instanceof SongError ? error.message : "The chords could not be worked out. Please try again.";

/** Runs one analysis at a time and stops it when the page is left. */
function useAnalysis() {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  const cancel = useCallback(() => {
    abort.current?.abort();
    abort.current = null;
    setProgress(null);
  }, []);

  const run = useCallback(async (getSound: () => Promise<Sound> | Sound, trim: boolean) => {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    const { signal } = controller;
    setError(null);
    setProgress(0);
    try {
      const sound = await getSound();
      signal.throwIfAborted();
      const timeline = await analyzeSound(sound, {
        trim,
        signal,
        onProgress: (done) => !signal.aborted && setProgress(done),
      });
      setProgress(null);
      return timeline;
    } catch (e) {
      if (!signal.aborted) {
        setError(explain(e));
        setProgress(null);
      }
      return null;
    }
  }, []);

  return { progress, error, setError, run, cancel };
}

function Working({ progress, onCancel }: { progress: number; onCancel: () => void }) {
  return (
    <div className="space-y-5">
      <p className="text-lg font-medium" role="status">
        Working out the chords
      </p>
      <ProgressBar value={progress} label="Working out the chords" />
      <p className="text-sm text-muted">This runs on your device, so a long song can take a minute or more. Keep this page open.</p>
      <Button size="lg" onClick={onCancel}>
        Cancel
      </Button>
    </div>
  );
}

const Problem = ({ children }: { children: string }) => (
  <p role="alert" className="rounded-lg bg-error/12 px-4 py-3 text-sm text-error ring-1 ring-inset ring-error/30">
    {children}
  </p>
);

export const BackButton = ({ onClick }: { onClick: () => void }) => (
  <Button variant="ghost" className="-ml-4" onClick={onClick}>
    <ArrowLeft />
    Back to songs
  </Button>
);

const STEPS = "list-decimal space-y-3 pl-5 text-base text-muted marker:font-semibold marker:text-fg";

/** Hears a song through the microphone, or straight from another tab of this browser. */
export function Listen({
  from,
  title: asked,
  link,
  onDone,
  onBack,
}: {
  from: "microphone" | "tab";
  title: string;
  /** Where the song plays, if the visitor gave a link. */
  link: SongLink | null;
  onDone: (song: Song) => void;
  onBack: () => void;
}) {
  const tab = from === "tab";
  const deviceId = useAppStore((s) => s.settings.audioInputDeviceId);
  const [title, setTitle] = useState(asked);
  const [state, setState] = useState<"ready" | "starting" | "listening">("ready");
  const [heard, setHeard] = useState({ level: 0, peak: 0, seconds: 0, faint: false });
  const recorder = useRef<SongRecorder | null>(null);
  /** Goes up whenever the microphone should be off, so an answer to an old request is turned away. */
  const turn = useRef(0);
  const { progress, error, setError, run, cancel } = useAnalysis();
  useWakeLock(state === "listening" || progress !== null);

  const release = useCallback(() => {
    turn.current++;
    recorder.current?.close();
    recorder.current = null;
    setState("ready");
  }, []);

  // Leaving the page hides it rather than unmounting it; the microphone must still turn off.
  useEffect(
    () => () => {
      release();
      cancel();
    },
    [cancel, release],
  );

  const stop = useCallback(async () => {
    const sound = recorder.current?.finish();
    release();
    if (!sound) return;
    const timeline = await run(() => sound, true);
    if (timeline) onDone(newSong(title || (link ? `Song from ${link.site}` : ""), "listen", timeline));
  }, [link, onDone, release, run, title]);
  const latestStop = useRef(stop);
  useEffect(() => {
    latestStop.current = stop;
  }, [stop]);

  const start = async () => {
    release();
    setError(null);
    setState("starting");
    const mine = turn.current;
    try {
      const onEnd = () => void latestStop.current();
      const opened = await (tab ? SongRecorder.fromTab(onEnd) : SongRecorder.fromMicrophone(deviceId || undefined, onEnd));
      if (mine !== turn.current) return opened.close();
      recorder.current = opened;
      setHeard({ level: 0, peak: 0, seconds: 0, faint: false });
      setState("listening");
    } catch (e) {
      if (mine !== turn.current) return;
      setState("ready");
      setError(tab ? describeTabError(e) : describeMicError(e));
    }
  };

  useEffect(() => {
    if (state !== "listening") return;
    let lastLoud = 0;
    const timer = setInterval(() => {
      const r = recorder.current;
      if (!r) return;
      if (r.level > FAINT || r.seconds < lastLoud) lastLoud = r.seconds;
      setHeard({ level: r.level, peak: r.peak, seconds: r.seconds, faint: r.seconds - lastLoud > 4 });
    }, 100);
    return () => clearInterval(timer);
  }, [state]);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <BackButton onClick={onBack} />
      <Card>
        <CardHeader title={<Caps>{tab ? "Listen to a tab" : "Listen to a song"}</Caps>} />
        <CardBody className="space-y-6">
          {progress !== null ? (
            <Working progress={progress} onCancel={cancel} />
          ) : state === "listening" ? (
            <>
              <div className="text-center">
                <p className="font-display text-5xl font-bold tabular sm:text-6xl" role="timer" aria-label="Time listened">
                  {formatClock(heard.seconds * 1000)}
                </p>
                <p className="mt-2 text-base text-muted" role="status">
                  {!heard.faint
                    ? "Listening. Let the song play."
                    : tab
                      ? "No sound yet. Press play in the song’s tab and check that it isn’t muted."
                      : "It is very quiet. Turn the song up or move closer to the speaker."}
                </p>
              </div>
              <MicMeter level={heard.level} peak={heard.peak} gate={FAINT} />
              <p className="text-sm text-muted">
                {tab && "Play the song from the start in its own tab, then come back here. If an ad played first, press Start over when the song begins. "}
                Stop when the song ends, or once you have the part you want. It stops by itself after {MAX_MINUTES} minutes.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" size="lg" onClick={() => void stop()}>
                  <Square />
                  Stop and show chords
                </Button>
                <Button size="lg" onClick={() => recorder.current?.restart()}>
                  Start over
                </Button>
                <Button variant="ghost" size="lg" onClick={release}>
                  Cancel
                </Button>
              </div>
            </>
          ) : (
            <>
              <TextField label="Song name" placeholder={link ? `Song from ${link.site}` : "Untitled song"} maxLength={120} value={title} onChange={setTitle} />
              {tab ? (
                <ol className={STEPS}>
                  <li>
                    {link ? (
                      <>
                        Open the song in another tab. If it starts, pause it, let any ad finish, and go back to the start.
                        <span className="mt-2 block">
                          <OpenLink link={link} />
                        </span>
                      </>
                    ) : (
                      "Open the song in another tab of this browser, let any ad finish, and pause it at the start."
                    )}
                  </li>
                  <li>
                    Come back here and press Share the song’s tab. Pick that tab, and leave “Also share tab audio” switched on.
                  </li>
                  <li>Play the song from the start. It has to play through once, at normal speed.</li>
                </ol>
              ) : (
                <ol className={STEPS}>
                  <li>Play it from a speaker or another device. A phone hears its own sound poorly.</li>
                  <li>Put this device close to the speaker, in a quiet room.</li>
                  <li>Press Start listening, then start the song from the beginning.</li>
                </ol>
              )}
              {error && <Problem>{error}</Problem>}
              <Button variant="primary" size="lg" disabled={state === "starting"} onClick={() => void start()}>
                {tab ? <AppWindow /> : <Mic />}
                {tab
                  ? state === "starting"
                    ? "Waiting for a tab"
                    : "Share the song’s tab"
                  : state === "starting"
                    ? "Turning on the microphone"
                    : error
                      ? "Try again"
                      : "Start listening"}
              </Button>
              <p className="text-sm text-muted">
                The sound is used on this device to find the chords, then forgotten. It is never saved or sent.
                {tab && " Only the tab’s sound is used, never its picture."}
              </p>
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

export function OpenFile({
  file,
  title,
  onFile,
  onDone,
  onBack,
}: {
  file: File;
  title: string;
  onFile: (file: File) => void;
  onDone: (song: Song) => void;
  onBack: () => void;
}) {
  const { progress, error, run, cancel } = useAnalysis();
  useWakeLock(progress !== null);
  const finish = useRef(onDone);
  useEffect(() => {
    finish.current = onDone;
  }, [onDone]);

  useEffect(() => {
    void run(() => readAudioFile(file), false).then((timeline) => {
      if (!timeline) return;
      const song = newSong(title || titleFromFile(file.name), "file", timeline);
      rememberFile(song.id, file);
      finish.current(song);
    });
    return cancel;
  }, [cancel, file, run, title]);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <BackButton onClick={onBack} />
      <Card>
        <CardHeader title={<Caps>Open an audio file</Caps>} description={<span className="break-all">{file.name}</span>} />
        <CardBody className="space-y-6">
          {error ? (
            <>
              <Problem>{error}</Problem>
              <FileButton variant="primary" size="lg" onFile={onFile}>
                Choose another file
              </FileButton>
            </>
          ) : (
            <Working progress={progress ?? 0} onCancel={onBack} />
          )}
        </CardBody>
      </Card>
    </div>
  );
}
