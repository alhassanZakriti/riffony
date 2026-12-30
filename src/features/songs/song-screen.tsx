"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import { ArrowLeft, Pause, Pencil, Play, Repeat, SkipBack, Trash2, TvMinimalPlay } from "lucide-react";
import { ChordCard } from "@/components/chords/chord-card";
import { Caps } from "@/components/training/caps";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, Field, Select, Slider, Switch } from "@/components/ui/controls";
import { Segmented } from "@/components/ui/segmented";
import { toast } from "@/components/ui/toast";
import {
  accidentalsForKey,
  bestCapo,
  chordName,
  needsBarre,
  simplify,
  spokenChordName,
  transpose,
  transposeTimeline,
} from "@/lib/chords/theory";
import { type Chord, type ChordInstrumentId, LOW_CONFIDENCE, type Song } from "@/lib/chords/types";
import { useAppStore } from "@/lib/store";
import { countStep } from "@/lib/visits/track";
import { formatClock } from "@/lib/utils";
import { isShared, isUnchecked, meterOfSong } from "./catalog";
import { ChordLane, type LaneHandle } from "./chord-lane";
import type { EmbedPlayer } from "./embed";
import { partOfHit } from "./hits";
import { useLibrary } from "./library";
import { linkOf } from "./links";
import { fileFor } from "./open-files";
import { OpenLink } from "./open-link";
import type { Sound } from "./player";
import {
  INSTRUMENTS,
  type Practice,
  practiceFor,
  rememberBand,
  rememberedBand,
  rememberedInstrument,
  rememberInstrument,
  rememberPractice,
  SPEEDS,
} from "./preferences";
import { CorrectDialog, RenameDialog } from "./song-dialogs";
import { chordsUsed, correctChord, type Loop, loopBetween, nextChange, sameChord } from "./timeline";
import { StrumRow, type StrumHandle } from "./strum-row";
import { grooveFor } from "./strumming";
import { StarCard, Stars } from "./star-card";
import { speedsIn, STARS_PARAM, starsOf } from "./stars";
import { usePlayback } from "./use-playback";
import { WordLines, type WordsHandle } from "./word-lines";
import { wordsOf } from "./words";
import { useWakeLock } from "./use-wake-lock";
import { VideoBox } from "./video-box";

const NUDGE_MS = 100;
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

export function SongScreen({
  song,
  saved,
  banner,
  editor,
}: {
  song: Song;
  saved: boolean;
  /** Something to say about how the song was opened. */
  banner?: ReactNode;
  /** For admins working on a shared song: where changes go in place of this device, and the form around it. */
  editor?: { onChange: (song: Song) => void; onBack: () => void; form: ReactNode };
}) {
  const router = useRouter();
  const keep = useLibrary((s) => s.save);
  const save = editor?.onChange ?? keep;
  const remove = useLibrary((s) => s.remove);
  const settings = useAppStore((s) => s.settings);
  const updateFretboard = useAppStore((s) => s.updateFretboardSettings);
  const systemStill = useReducedMotion();
  const still = systemStill || settings.reducedMotion;
  const leftHanded = settings.fretboard.handedness === "left";
  const { timeline } = song;
  const shared = isShared(song);

  const [instrument, setInstrument] = useState<ChordInstrumentId>(rememberedInstrument);
  const [practice, setPractice] = useState(() => practiceFor(song.id));
  const { capo: capoFret, steps, speed, videoStartMs } = practice;
  const adjust = (patch: Partial<Practice>) => {
    const next = { ...practice, ...patch };
    setPractice(next);
    rememberPractice(song.id, next);
  };
  const [easy, setEasy] = useState(false);
  const [band, setBand] = useState(rememberedBand);
  const [fileUrl] = useState(() => fileFor(song.id));
  const [sound, setSound] = useState<Sound>(fileUrl ? "file" : "chords");
  const link = useMemo(() => linkOf(song), [song]);
  // A chart written by the bar keeps its own time, so it can't follow a video.
  const embed = isShared(song) && meterOfSong(song) ? null : (link?.embed ?? null);
  const [video, setVideo] = useState<EmbedPlayer | null>(null);
  const [videoProblem, setVideoProblem] = useState<string | null>(null);
  const withVideo = sound === "video";
  /** What just changed, where a message over the page could cover the video. */
  const [notice, setNotice] = useState<{ message: string; undo: () => void } | null>(null);
  const [loop, setLoop] = useState<Loop | null>(null);
  /** Choosing a part to loop: waiting for the first chord, then for the last. */
  const [picking, setPicking] = useState<"first" | number | null>(null);
  const [fixing, setFixing] = useState<number | null>(null);
  const [renaming, setRenaming] = useState(false);
  /** The song has just been played to the end. */
  const [ended, setEnded] = useState(false);
  const earned = useAppStore((s) => starsOf(s.songStars, song.id));
  const earnStar = useAppStore((s) => s.earnStar);

  const takesCapo = INSTRUMENTS.find((i) => i.id === instrument)!.capo;
  const capo = takesCapo ? capoFret : 0;
  const meter = meterOfSong(song);
  // Only a chart written by the bar says where the bars are.
  const groove = useMemo(() => {
    const written = isShared(song) || song.meter ? meterOfSong(song) : null;
    return written && song.timeline.bpm ? grooveFor(song.title, written, song.timeline.bpm) : null;
  }, [song]);

  /** What the song sounds like, and what the player's hands do, which differ once a capo is on. */
  const sounding = useMemo(() => transposeTimeline(timeline, steps), [steps, timeline]);
  const hands = useCallback((c: Chord) => transpose(c, steps - capo), [capo, steps]);
  const shown = useMemo(
    () => timeline.spans.map(({ chord }) => chord && (easy ? simplify(hands(chord)) : hands(chord))),
    [easy, hands, timeline.spans],
  );
  const accidentals = accidentalsForKey(
    sounding.key && { ...sounding.key, root: (sounding.key.root - capo + 12) % 12 },
    settings.fretboard.accidentalPreference,
  );
  const soundingAccidentals = accidentalsForKey(sounding.key, settings.fretboard.accidentalPreference);

  const lane = useRef<LaneHandle | null>(null);
  const strumRow = useRef<StrumHandle | null>(null);
  const wordLines = useRef<WordsHandle | null>(null);
  const beats = meter?.beats ?? 4;
  const lines = useMemo(() => wordsOf(song.id, timeline, beats), [beats, song.id, timeline]);
  const { spans } = timeline;
  const onMove = useCallback(
    (ms: number) => {
      // Without motion the lane steps from chord to chord.
      const start = still ? spans.findLast((s) => s.startMs <= ms)?.startMs : undefined;
      lane.current?.follow(start ?? ms);
      strumRow.current?.follow(ms);
      wordLines.current?.follow(ms);
    },
    [spans, still],
  );
  const { playing, index, shownMs, count, setPlaying, toggle, jump, nudge } = usePlayback({
    timeline: sounding,
    groove,
    band,
    sound,
    fileUrl,
    speed,
    loop,
    countIn: meter?.beats === 3 ? 3 : 4,
    video,
    videoStartMs,
    onMove,
    onFinish: () => {
      if (editor) return;
      earnStar(song, speed);
      countStep("try_finished", "song");
      setEnded(true);
    },
  });
  const start = () => {
    if (!playing && !editor) {
      countStep("try_started", "song");
      setEnded(false);
    }
    toggle();
  };
  useWakeLock(playing);

  // Stars earned in another browser, such as Instagram's, arrive in the address.
  const { id: songId, title: songTitle } = song;
  useEffect(() => {
    const url = new URL(location.href);
    if (editor || !url.searchParams.has(STARS_PARAM)) return;
    for (const s of speedsIn(url.searchParams.get(STARS_PARAM))) earnStar({ id: songId, title: songTitle }, s);
    url.searchParams.delete(STARS_PARAM);
    history.replaceState(null, "", url);
  }, [earnStar, editor, songId, songTitle]);

  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  const now = shown[index] ?? null;
  const next = nextChange(spans, index);
  const nextChord = next < 0 ? null : shown[next];
  // Before the first chord sounds, it is the one to get ready.
  const drawn = now ?? nextChord;
  const isGuess = (i: number) => spans[i]?.chord != null && spans[i].confidence < LOW_CONFIDENCE;
  const guesses = spans.some((_, i) => isGuess(i));

  const used = useMemo(() => chordsUsed(timeline), [timeline]);
  const suggestion = useMemo(() => {
    if (!easy || instrument !== "guitar") return null;
    const plain = used.map((c) => simplify(transpose(c, steps)));
    const best = bestCapo(plain);
    const barres = plain.filter((c) => needsBarre(transpose(c, -capo))).length;
    return best.barres < barres ? best : null;
  }, [capo, easy, instrument, steps, used]);

  const change = (patch: Partial<Song>, message: string) => {
    const wasSaved = saved || !!editor;
    save({ ...song, createdAt: song.createdAt || Date.now(), ...patch, updatedAt: Date.now() });
    const undo = () => (wasSaved ? save(song) : remove(song.id));
    if (withVideo) setNotice({ message, undo });
    else toast(message, { label: "Undo", onClick: undo });
  };

  const chooseSound = (next: Sound) => {
    setPlaying(false);
    setVideoProblem(null);
    setNotice(null);
    setSound(next);
  };

  /** Moves the chords against a song that keeps its own time. Positive shows them sooner. */
  const shift = (ms: number) => (withVideo ? adjust({ videoStartMs: videoStartMs - ms }) : nudge(ms));

  const onPick = (i: number) => {
    if (picking === null) return setFixing(i);
    if (picking === "first") return setPicking(i);
    const part = loopBetween(spans, picking, i);
    setPicking(null);
    setLoop(part);
    jump(part.startMs);
  };

  const onDelete = () => {
    remove(song.id);
    toast(shared ? "Back to the original chords." : "Song deleted.", {
      label: "Undo",
      onClick: () => save(song),
    });
    if (!shared) router.push("/songs");
  };

  const facts = [
    song.artist,
    sounding.key && `Key of ${chordName({ root: sounding.key.root, quality: "maj" }, soundingAccidentals)} ${sounding.key.mode}`,
    timeline.bpm && `${Math.round(timeline.bpm)} BPM`,
    meter?.name,
    partOfHit(song.id),
  ].filter(Boolean);

  const sounds: { value: Sound; label: string }[] = [
    ...(fileUrl ? [{ value: "file" as const, label: "Your file" }] : []),
    ...(embed ? [{ value: "video" as const, label: "Video" }] : []),
    { value: "chords", label: "Chords" },
    { value: "silent", label: "Play along" },
  ];

  const dialogs = (
    <>
      {fixing !== null && spans[fixing] && (
        <CorrectDialog
          key={fixing}
          inline={withVideo}
          chord={spans[fixing].chord && hands(spans[fixing].chord)}
          choices={used.slice(0, 8).map(hands)}
          count={spans.filter((s) => sameChord(s.chord, spans[fixing].chord)).length}
          guess={isGuess(fixing)}
          accidentals={accidentals}
          onClose={() => setFixing(null)}
          onPlayFrom={() => {
            setLoop(null);
            jump(spans[fixing].startMs);
            if (!playing) toggle();
            setFixing(null);
          }}
          onSave={(chord, everywhere) => {
            const heard = chord && transpose(chord, capo - steps);
            change({ timeline: correctChord(timeline, fixing, heard, everywhere) }, "Chord changed.");
            setFixing(null);
          }}
        />
      )}
      {renaming && (
        <RenameDialog
          inline={withVideo}
          song={song}
          onClose={() => setRenaming(false)}
          onSave={(title, artist) => {
            change({ title, artist }, "Song renamed.");
            setRenaming(false);
          }}
        />
      )}
    </>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {editor ? (
        <Button variant="ghost" className="-ml-4" onClick={editor.onBack}>
          <ArrowLeft />
          Back to the library
        </Button>
      ) : (
        <ButtonLink href="/songs" variant="ghost" className="-ml-4">
          <ArrowLeft />
          All songs
        </ButtonLink>
      )}
      {banner}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 ref={heading} tabIndex={-1} className="font-display text-2xl font-bold break-words outline-none sm:text-3xl">
            {song.title}
          </h1>
          <p className="mt-1 text-sm text-muted">{facts.join(" · ")}</p>
          {!editor && (
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              <Stars earned={earned} className="text-xl" />
              {earned === 0 && <p className="text-sm text-muted">Play it to the end for your first star.</p>}
            </div>
          )}
          {isUnchecked(song) && !editor && <Badge className="mt-2">Chords not checked yet</Badge>}
          {link && (
            <div className="mt-3 flex flex-wrap gap-2">
              {embed && !withVideo && (
                <Button onClick={() => chooseSound("video")}>
                  <TvMinimalPlay />
                  Play with video
                </Button>
              )}
              <OpenLink link={link} />
            </div>
          )}
        </div>
        {saved && !editor && (
          <div className="flex gap-1">
            {!shared && (
              <Button variant="ghost" onClick={() => setRenaming(true)}>
                <Pencil />
                Rename
              </Button>
            )}
            <Button variant="ghost" onClick={onDelete}>
              <Trash2 />
              {shared ? "Undo my changes" : "Delete"}
            </Button>
          </div>
        )}
      </div>

      {editor?.form}

      {ended && (
        <StarCard
          song={song}
          speed={speed}
          onNext={(next) => {
            setEnded(false);
            adjust({ speed: next });
            jump(0);
            if (!playing) toggle();
          }}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card className="min-w-0">
          <CardBody className="space-y-5">
            {withVideo && embed && link && (
              videoProblem ? (
                <div className="space-y-3">
                  <p role="alert" className="text-base">
                    {videoProblem} Open it on {link.site} and use Play along instead.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <OpenLink link={link} />
                    <Button onClick={() => chooseSound("silent")}>Use Play along</Button>
                  </div>
                </div>
              ) : (
                <VideoBox embed={embed} onPlayer={setVideo} onPlaying={setPlaying} onProblem={setVideoProblem} />
              )
            )}
            <div className="grid min-h-28 grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-end gap-4">
              <div className="min-w-0">
                <p className="text-sm text-muted">{count > 0 ? "Starts in" : "Now"}</p>
                <p className="mt-1 truncate font-display text-5xl leading-tight font-bold sm:text-6xl sm:leading-tight">
                  {count > 0 ? count : now ? chordName(now, accidentals) + (isGuess(index) ? "?" : "") : "–"}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-sm text-muted">Next</p>
                <p className="mt-1 truncate font-display text-3xl leading-tight font-semibold text-muted sm:text-4xl sm:leading-tight">
                  {nextChord ? chordName(nextChord, accidentals) : "–"}
                </p>
              </div>
            </div>

            <ChordLane
              timeline={timeline}
              shown={shown}
              current={index}
              loop={loop}
              accidentals={accidentals}
              onPick={onPick}
              ref={lane}
            />

            {lines.length > 0 && <WordLines lines={lines} hands={(c) => (easy ? simplify(hands(c)) : hands(c))} accidentals={accidentals} ref={wordLines} />}

            {groove && !withVideo && instrument !== "piano" && instrument !== "bass" && (
              <StrumRow timeline={timeline} groove={groove} ref={strumRow} />
            )}

            {notice && (
              <div className="flex items-center justify-between gap-3 rounded-lg bg-elevated py-1.5 pr-1.5 pl-4 text-sm" role="status">
                {notice.message}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    notice.undo();
                    setNotice(null);
                  }}
                >
                  Undo
                </Button>
              </div>
            )}
            {withVideo && dialogs}

            <Slider
              label="Place in the song, in seconds"
              min={0}
              max={Math.max(1, Math.floor(timeline.durationMs / 1000))}
              value={Math.floor(shownMs / 1000)}
              onChange={(s) => jump(s * 1000)}
              format={() => formatClock(shownMs)}
            />

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" size="lg" className="min-w-28 px-4" disabled={withVideo && !video} onClick={start}>
                {playing ? <Pause /> : <Play />}
                {playing ? "Pause" : "Play"}
              </Button>
              <Button size="lg" className="px-4" aria-label="Back to the start" onClick={() => jump(loop?.startMs ?? 0)}>
                <SkipBack />
              </Button>
              <Button
                size="lg"
                className="px-4"
                aria-pressed={loop !== null}
                onClick={() => {
                  setPicking(loop || picking !== null ? null : "first");
                  setLoop(null);
                }}
              >
                <Repeat />
                {loop ? "Stop loop" : picking !== null ? "Cancel" : "Loop"}
              </Button>
            </div>

            <p className="text-sm text-muted" role="status">
              {picking === "first"
                ? "Tap the first chord of the part."
                : picking !== null
                  ? "Now tap the last chord of the part."
                  : guesses
                    ? "Dashed chords with a ? are guesses. Tap any chord to fix it."
                    : "Tap any chord to change it."}
            </p>

            {(sound === "silent" || (withVideo && !videoProblem)) && (
              <div className="space-y-3">
                <p className="text-sm text-muted">
                  {withVideo
                    ? "If the chords and the video don’t line up, move the chords. This is remembered for the song."
                    : "Press Play, then start the song on your other device right after the count. If the chords drift from the song, move them."}
                </p>
                <div className="flex flex-wrap gap-2">
                  {(withVideo ? [1000, NUDGE_MS] : [NUDGE_MS]).map((ms) => (
                    <div key={ms} className="flex gap-2">
                      <Button disabled={!withVideo && !playing} onClick={() => shift(ms)}>
                        {ms === 1000 ? "1 second earlier" : "Chords earlier"}
                      </Button>
                      <Button disabled={!withVideo && !playing} onClick={() => shift(-ms)}>
                        {ms === 1000 ? "1 second later" : "Chords later"}
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardBody>
        </Card>

        <div className="min-w-0 space-y-3">
          {drawn && <ChordCard chord={drawn} instrument={instrument} leftHanded={leftHanded} accidentals={accidentals} />}
          {capo > 0 && drawn && (
            <p className="text-sm text-muted">
              With the capo on fret {capo}, this sounds as {spokenChordName(transpose(drawn, capo), soundingAccidentals)}.
            </p>
          )}
          <Select
            aria-label="Instrument"
            className="w-full"
            value={instrument}
            onChange={(e) => {
              const id = e.target.value as ChordInstrumentId;
              setInstrument(id);
              rememberInstrument(id);
            }}
          >
            {INSTRUMENTS.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <Card>
        <CardHeader title={<Caps>Practice options</Caps>} />
        <CardBody className="divide-y divide-line pt-0">
          <Field
            label="What you hear"
            description={
              sound === "silent"
                ? "Nothing but a count, while the song plays on another device."
                : embed && `Video loads ${link?.site}’s own player, which may set its own cookies.`
            }
          >
            <Segmented label="What you hear" value={sound} options={sounds} onChange={chooseSound} />
          </Field>
          {groove && sound === "chords" && (
            <Field label="Drums and bass" description="A small band behind the guitar.">
              <Switch
                label="Drums and bass"
                checked={band}
                onChange={(on) => {
                  setBand(on);
                  rememberBand(on);
                }}
              />
            </Field>
          )}
          {/* TikTok's player has only one speed. */}
          {!(withVideo && embed?.site === "tiktok") && (
            <Field label="Speed" description={sound === "silent" ? "Set the same speed where the song plays." : undefined}>
              <Segmented
                label="Speed"
                value={speed}
                options={SPEEDS.map((v) => ({ value: v, label: `${v * 100}%` }))}
                onChange={(v) => adjust({ speed: v })}
              />
            </Field>
          )}
          <Field label="Easy chords" description="Plain major and minor chords in place of the richer ones.">
            <Switch label="Easy chords" checked={easy} onChange={setEasy} />
          </Field>
          {suggestion && (
            <div className="flex flex-wrap items-center justify-between gap-3 py-4">
              <p className="text-base">
                {suggestion.fret === 0 ? "Without a capo" : `With a capo on fret ${suggestion.fret}`} you need{" "}
                {suggestion.barres === 0 ? "no barre chords" : `fewer barre chords (${suggestion.barres})`}.
              </p>
              <Button onClick={() => adjust({ capo: suggestion.fret })}>{suggestion.fret === 0 ? "Take it off" : "Use this capo"}</Button>
            </div>
          )}
          {takesCapo && (
            <Field label="Capo" description="Shows the shapes to play with a capo on. The song sounds the same.">
              <Slider
                className="w-56"
                label="Capo fret"
                min={0}
                max={7}
                value={capoFret}
                onChange={(v) => adjust({ capo: v })}
                format={(v) => (v === 0 ? "None" : `Fret ${v}`)}
              />
            </Field>
          )}
          <Field
            label="Transpose"
            description={
              (sound === "file" || withVideo) && steps !== 0
                ? `The ${withVideo ? "video" : "file"} still plays in its own key. Pick Chords above to hear the new one.`
                : "Moves every chord up or down, in half steps, to suit your voice."
            }
          >
            <Slider className="w-56" label="Transpose, in half steps" min={-6} max={6} value={steps} onChange={(v) => adjust({ steps: v })} format={signed} />
          </Field>
          {instrument !== "piano" && (
            <Field label="Left-handed" description="Mirrors the chord drawings and the fretboard.">
              <Switch
                label="Left-handed"
                checked={leftHanded}
                onChange={(v) => updateFretboard({ handedness: v ? "left" : "right" })}
              />
            </Field>
          )}
        </CardBody>
      </Card>

      <p className="text-sm text-muted">
        {song.source === "listen" || song.source === "file"
          ? "These chords were worked out by listening, so some will be wrong. The ones you fix are saved."
          : song.source === "starter"
            ? "A traditional song with simple chords. Other versions may use different ones."
            : song.source === "chart"
              ? "The song’s main chords at its usual speed. The chart isn’t timed to a recording, and other versions may use other chords. The strumming is a common way to play it, not a copy of the record."
              : null}{" "}
        {editor ? "Changes here are saved when you press Save." : "What you change is saved in this browser, on this device only."}
      </p>

      {!withVideo && dialogs}
    </div>
  );
}
