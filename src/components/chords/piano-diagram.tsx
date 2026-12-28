import { PIANO_HIGH, PIANO_LOW, pianoNotes } from "@/lib/chords/shapes";
import { chordNoteNames, chordTones, mod12, spokenChordName } from "@/lib/chords/theory";
import type { Chord } from "@/lib/chords/types";
import { cn } from "@/lib/utils";
import type { AccidentalPreference } from "@/types";

const WHITE = 24;
const BLACK = 15;
const TOP = 22;
const WHITE_HEIGHT = 92;
const BLACK_HEIGHT = 56;

const isBlack = (midi: number) => [1, 3, 6, 8, 10].includes(mod12(midi));

const KEYS = Array.from({ length: PIANO_HIGH - PIANO_LOW + 1 }, (_, i) => PIANO_LOW + i);
const WHITE_KEYS = KEYS.filter((midi) => !isBlack(midi));
const WIDTH = WHITE_KEYS.length * WHITE;

/** Left edge of a key. A black key sits over the line between its neighbours. */
function left(midi: number) {
  const whites = WHITE_KEYS.filter((w) => w < midi).length;
  return isBlack(midi) ? whites * WHITE - BLACK / 2 : whites * WHITE;
}

/** Name of each note in `pianoNotes`, spelled to suit the chord. */
export function pianoNoteNames(chord: Chord, accidentals: AccidentalPreference) {
  const tones = chordTones(chord);
  const names = chordNoteNames(chord, accidentals);
  return pianoNotes(chord).map((midi) => ({ midi, name: names[tones.indexOf(mod12(midi))] }));
}

export function PianoDiagram({
  chord,
  accidentals = "sharps",
  className,
}: {
  chord: Chord;
  accidentals?: AccidentalPreference;
  className?: string;
}) {
  const notes = pianoNoteNames(chord, accidentals);
  const [bass, ...right] = notes;
  const lit = new Map(notes.map((n) => [n.midi, n.name]));
  const label = `${spokenChordName(chord, accidentals)}: left hand ${bass.name}, right hand ${right.map((n) => n.name).join(", ")}`
    .replaceAll("♯", " sharp")
    .replaceAll("♭", " flat");

  return (
    <svg
      viewBox={`-1 0 ${WIDTH + 2} ${TOP + WHITE_HEIGHT + 1}`}
      role="img"
      aria-label={label}
      className={cn("h-auto w-full max-w-md select-none", className)}
    >
      {WHITE_KEYS.map((midi) => (
        <g key={midi}>
          <rect
            x={left(midi)}
            y={TOP}
            width={WHITE}
            height={WHITE_HEIGHT}
            rx={3}
            strokeWidth={1.25}
            className={cn("stroke-line-strong", lit.has(midi) ? "fill-accent" : "fill-white")}
          />
          {lit.has(midi) && (
            <text
              x={left(midi) + WHITE / 2}
              y={TOP + WHITE_HEIGHT - 12}
              textAnchor="middle"
              className="fill-accent-fg text-[14px] font-bold"
            >
              {lit.get(midi)}
            </text>
          )}
        </g>
      ))}
      {KEYS.filter(isBlack).map((midi) => (
        <g key={midi}>
          <rect
            x={left(midi)}
            y={TOP}
            width={BLACK}
            height={BLACK_HEIGHT}
            rx={2}
            strokeWidth={1.25}
            className={cn("stroke-line-strong", lit.has(midi) ? "fill-accent" : "fill-[#1a1a1e]")}
          />
          {/* Black keys are too narrow for a name, so it sits above. */}
          {lit.has(midi) && (
            <text x={left(midi) + BLACK / 2} y={TOP - 7} textAnchor="middle" className="fill-fg text-[14px] font-bold">
              {lit.get(midi)}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
