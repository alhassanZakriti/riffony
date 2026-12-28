import { spokenChordName } from "@/lib/chords/theory";
import type { Chord, Shape } from "@/lib/chords/types";
import { cn } from "@/lib/utils";
import type { AccidentalPreference } from "@/types";

const STRING_GAP = 22;
const FRET_GAP = 27;
const ROWS = 4;
const TOP = 26;
/** Room for "10fr", kept on both sides so the box stays centred. */
const SIDE = 34;
const DOT = 9.5;

/** Pixels per drawing unit. */
const SCALE = { sm: 0.7, lg: 1.5 };

/** "C major: string 6 not played, string 5 fret 3 with finger 3, ...", from the lowest-drawn string up. */
export function describeShape(name: string, shape: Shape) {
  const strings = shape.frets.map((fret, i) => {
    const string = `string ${shape.frets.length - i}`;
    if (fret === null) return `${string} not played`;
    if (fret === 0) return `${string} open`;
    const finger = shape.fingers?.[i];
    return `${string} fret ${fret}${finger ? ` with finger ${finger}` : ""}`;
  });
  return `${name}: ${strings.join(", ")}`;
}

/** Strings covered by one finger at each barred fret. */
function barreRuns({ frets, fingers, barres }: Shape) {
  return barres.flatMap((fret) => {
    const at = frets.flatMap((f, i) => (f === fret ? [i] : []));
    const groups = new Map<number, number[]>();
    for (const i of at) {
      const finger = fingers?.[i] ?? 0;
      groups.set(finger, [...(groups.get(finger) ?? []), i]);
    }
    return [...groups].filter(([, on]) => on.length > 1).map(([finger, on]) => ({ fret, finger, from: on[0], to: on.at(-1)! }));
  });
}

export function ChordDiagram({
  chord,
  shape,
  accidentals = "sharps",
  leftHanded = false,
  size = "lg",
  className,
}: {
  chord: Chord;
  shape: Shape;
  accidentals?: AccidentalPreference;
  leftHanded?: boolean;
  size?: "sm" | "lg";
  className?: string;
}) {
  const strings = shape.frets.length;
  const held = shape.frets.filter((f): f is number => !!f);
  const highest = Math.max(0, ...held);
  const start = highest <= ROWS ? 1 : Math.min(...held);
  const rows = Math.max(ROWS, highest - start + 1);

  const boxWidth = (strings - 1) * STRING_GAP;
  const width = boxWidth + SIDE * 2;
  const height = TOP + rows * FRET_GAP + 6;
  const x = (string: number) => SIDE + (leftHanded ? strings - 1 - string : string) * STRING_GAP;
  const y = (fret: number) => TOP + (fret - start + 0.5) * FRET_GAP;
  const large = size === "lg";

  const runs = barreRuns(shape);
  const inRun = (string: number) =>
    runs.some((r) => shape.frets[string] === r.fret && (shape.fingers?.[string] ?? 0) === r.finger);
  const number = (finger: number | undefined, cx: number, cy: number) =>
    large && finger ? (
      <text x={cx} y={cy} dy="0.36em" textAnchor="middle" className="fill-accent-fg text-[12px] font-bold">
        {finger}
      </text>
    ) : null;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width * SCALE[size]}
      height={height * SCALE[size]}
      role="img"
      aria-label={describeShape(spokenChordName(chord, accidentals), shape)}
      className={cn("h-auto max-w-full select-none", className)}
    >
      <g className="stroke-line-strong" strokeWidth={1.5}>
        {Array.from({ length: rows + 1 }, (_, i) => (
          <line key={i} x1={SIDE} x2={SIDE + boxWidth} y1={TOP + i * FRET_GAP} y2={TOP + i * FRET_GAP} strokeLinecap="square" />
        ))}
        {shape.frets.map((_, i) => (
          <line key={i} x1={x(i)} x2={x(i)} y1={TOP} y2={TOP + rows * FRET_GAP} />
        ))}
      </g>

      {start === 1 ? (
        <rect x={SIDE - 1} y={TOP - 4} width={boxWidth + 2} height={5} rx={1} className="fill-fg" />
      ) : (
        <text
          x={leftHanded ? SIDE + boxWidth + 13 : SIDE - 13}
          y={y(start)}
          dy="0.36em"
          textAnchor={leftHanded ? "start" : "end"}
          className={cn("fill-muted font-medium", large ? "text-[11px]" : "text-[15px]")}
        >
          {large ? `${start}fr` : start}
        </text>
      )}

      {shape.frets.map((fret, i) => {
        if (fret === null)
          return (
            <path
              key={i}
              d={`M${x(i) - 4} ${TOP - 17}l8 8m0 -8l-8 8`}
              strokeWidth={1.75}
              strokeLinecap="round"
              className="stroke-subtle"
            />
          );
        if (fret === 0)
          return <circle key={i} cx={x(i)} cy={TOP - 13} r={4.5} strokeWidth={1.75} className="fill-none stroke-fg" />;
        if (inRun(i)) return null;
        return (
          <g key={i}>
            <circle cx={x(i)} cy={y(fret)} r={DOT} className="fill-accent" />
            {number(shape.fingers?.[i], x(i), y(fret))}
          </g>
        );
      })}

      {runs.map((run) => {
        const left = Math.min(x(run.from), x(run.to));
        const right = Math.max(x(run.from), x(run.to));
        return (
          <g key={`${run.fret}-${run.finger}`}>
            <rect
              x={left - DOT}
              y={y(run.fret) - DOT}
              width={right - left + DOT * 2}
              height={DOT * 2}
              rx={DOT}
              className="fill-accent"
            />
            {number(run.finger, x(run.from), y(run.fret))}
          </g>
        );
      })}
    </svg>
  );
}
