"use client";

import { useLayoutEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/controls";
import { shapesFor, STANDARD_TUNINGS } from "@/lib/chords/shapes";
import { chordName, chordNoteNames, mod12 } from "@/lib/chords/theory";
import type { Chord, ChordInstrumentId, FrettedId, Shape } from "@/lib/chords/types";
import { cn } from "@/lib/utils";
import type { AccidentalPreference } from "@/types";
import { ChordDiagram } from "./chord-diagram";
import { pianoNoteNames, PianoDiagram } from "./piano-diagram";

interface ChordCardProps {
  chord: Chord;
  instrument: ChordInstrumentId;
  leftHanded?: boolean;
  accidentals?: AccidentalPreference;
  /** Open strings as MIDI notes, in chord box order. Leave out for standard tuning. */
  openMidi?: readonly number[];
  className?: string;
}

export function ChordCard({
  chord,
  instrument,
  leftHanded = false,
  accidentals = "sharps",
  openMidi,
  className,
}: ChordCardProps) {
  const key = [chord.root, chord.quality, chord.bass, instrument, openMidi?.join()].join();
  return (
    <Card className={cn("w-full", className)}>
      <CardBody className="flex flex-col items-center gap-4 text-center">
        <div>
          <p className="font-display text-3xl font-bold">{chordName(chord, accidentals)}</p>
          <p className="mt-1 text-sm text-muted">{chordNoteNames(chord, accidentals).join(", ")}</p>
        </div>
        {instrument === "piano" ? (
          <PianoShape chord={chord} accidentals={accidentals} />
        ) : (
          <FrettedShapes key={key} {...{ chord, instrument, leftHanded, accidentals, openMidi }} />
        )}
      </CardBody>
    </Card>
  );
}

function PianoShape({ chord, accidentals }: { chord: Chord; accidentals: AccidentalPreference }) {
  const [bass, ...right] = pianoNoteNames(chord, accidentals);
  return (
    <>
      <PianoDiagram chord={chord} accidentals={accidentals} />
      <p className="text-sm text-muted">
        Left hand: {bass.name}. Right hand: {right.map((n) => n.name).join(", ")}.
      </p>
    </>
  );
}

function FrettedShapes({
  chord,
  instrument,
  leftHanded,
  accidentals,
  openMidi = STANDARD_TUNINGS[instrument],
}: Required<Omit<ChordCardProps, "className" | "instrument" | "openMidi">> & {
  instrument: FrettedId;
  openMidi?: readonly number[];
}) {
  const [shapes, setShapes] = useState<Shape[] | "failed" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [index, setIndex] = useState(0);

  // Before paint, so shapes already in memory replace the last chord without a flash of the skeleton.
  useLayoutEffect(() => {
    let current = true;
    shapesFor(chord, instrument, openMidi).then(
      (found) => current && setShapes(found),
      () => current && setShapes("failed"),
    );
    return () => {
      current = false;
    };
  }, [attempt, chord, instrument, openMidi]);

  if (shapes === null)
    return (
      <div className="flex flex-col items-center gap-4" role="status" aria-label="Loading shapes">
        <Skeleton className="h-[210px] w-44" />
        <Skeleton className="h-10 w-40" />
      </div>
    );

  if (shapes === "failed")
    return (
      <div role="alert" className="space-y-3">
        <p className="text-sm text-muted">The shapes did not load. Check your connection.</p>
        <Button
          onClick={() => {
            setShapes(null);
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </Button>
      </div>
    );

  if (!shapes.length) return <p className="text-sm text-muted">No comfortable shape in this tuning. Play the notes above.</p>;

  const at = Math.min(index, shapes.length - 1);
  const shape = shapes[at];
  const step = (by: number) => setIndex((at + by + shapes.length) % shapes.length);
  const followsBass = instrument === "guitar" || instrument === "bass";
  const plain: Chord = followsBass ? chord : { root: chord.root, quality: chord.quality };
  const dropsBass = !followsBass && chord.bass !== undefined && mod12(chord.bass) !== mod12(chord.root);

  const hint =
    instrument === "bass"
      ? "Play these notes one at a time."
      : dropsBass
        ? `Shown as ${chordName(plain, accidentals)}, without the separate bass note.`
        : instrument === "banjo" && shape.frets.length === 5 && shape.frets[0] === null
          ? "Skip the short fifth string."
          : null;

  return (
    <>
      <ChordDiagram chord={plain} shape={shape} accidentals={accidentals} leftHanded={leftHanded} />
      {shape.origin === "suggested" && <Badge>Suggested shape</Badge>}
      {hint && <p className="text-sm text-muted">{hint}</p>}
      {shapes.length > 1 && (
        <div className="flex items-center gap-2">
          <Button size="icon" variant="ghost" aria-label="Previous shape" onClick={() => step(-1)}>
            <ChevronLeft />
          </Button>
          <span className="tabular min-w-24 text-sm text-muted" aria-live="polite">
            Shape {at + 1} of {shapes.length}
          </span>
          <Button size="icon" variant="ghost" aria-label="Next shape" onClick={() => step(1)}>
            <ChevronRight />
          </Button>
        </div>
      )}
    </>
  );
}
