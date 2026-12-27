import type { Category } from "@/types";
import "./motion.css";

/** Negative delays start each loop mid-cycle, so nothing pops in on load. */
const at = (ms: number, rest?: number) => ({ ["--at" as string]: `${ms - 6000}ms`, ["--rest" as string]: rest });
const skill = "var(--skill)";
const line = "var(--line-strong)";

/** Eight beats: four you hear, four you keep yourself. */
function Tempo() {
  return (
    <>
      {Array.from({ length: 8 }, (_, i) => (
        <rect
          key={i}
          x={22 + i * 38}
          y={50}
          width={10}
          height={80}
          rx={5}
          fill={i < 4 ? skill : "transparent"}
          stroke={skill}
          strokeWidth={2}
          strokeDasharray={i < 4 ? undefined : "4 4"}
          className="mk-beat"
          style={at(i * 600 + 1200)}
        />
      ))}
      <rect x={26} y={26} width={2} height={128} fill="var(--fg)" className="mk-playhead" />
    </>
  );
}

const FINGERS = [
  { x: 62, y: 92, h: 58 },
  { x: 104, y: 46, h: 104 },
  { x: 146, y: 30, h: 120 },
  { x: 188, y: 42, h: 108 },
  { x: 230, y: 66, h: 84 },
] as const;
const FINGER_ORDER = [1, 3, 0, 4, 2] as const;

/** Five fingers, one called at a time. */
function Fingers() {
  return (
    <>
      {FINGERS.map((f, i) => (
        <g key={f.x}>
          <rect x={f.x} y={f.y} width={30} height={f.h} rx={15} fill="var(--elevated)" stroke={line} />
          <rect
            x={f.x}
            y={f.y}
            width={30}
            height={f.h}
            rx={15}
            fill={skill}
            className="mk-lit"
            style={at(FINGER_ORDER.findIndex((o) => o === i) * 1000 + 1000, i === 1 ? 1 : 0)}
          />
        </g>
      ))}
    </>
  );
}

const STAFF_NOTES = [
  { x: 74, y: 85 },
  { x: 132, y: 115 },
  { x: 190, y: 55 },
  { x: 248, y: 95 },
] as const;

/** Notes shown on the staff, then filled in as they are played. */
function Notes() {
  return (
    <>
      {[50, 70, 90, 110, 130].map((y) => (
        <line key={y} x1={24} x2={296} y1={y} y2={y} stroke={line} strokeWidth={1.5} />
      ))}
      {STAFF_NOTES.map((n, i) => (
        <g key={n.x}>
          <g transform={`rotate(-18 ${n.x} ${n.y})`}>
            <ellipse cx={n.x} cy={n.y} rx={13} ry={9.5} fill="var(--surface)" stroke={skill} strokeWidth={2.5} />
            <ellipse cx={n.x} cy={n.y} rx={13} ry={9.5} fill={skill} className="mk-stay" style={at(i * 700)} />
          </g>
          <line
            x1={n.y > 90 ? n.x + 12 : n.x - 12}
            x2={n.y > 90 ? n.x + 12 : n.x - 12}
            y1={n.y}
            y2={n.y > 90 ? n.y - 56 : n.y + 56}
            stroke={skill}
            strokeWidth={2.5}
          />
        </g>
      ))}
    </>
  );
}

/** Every C in the first five frets, high string on top. */
const EVERY_C = [
  { string: 1, fret: 1 },
  { string: 4, fret: 3 },
  { string: 2, fret: 5 },
] as const;

function Fretboard() {
  const string = (i: number) => 35 + i * 22;
  const fret = (i: number) => 30 + i * 52;
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => (
        <line key={i} x1={fret(0)} x2={320} y1={string(i)} y2={string(i)} stroke={line} strokeWidth={1 + i * 0.3} />
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <line
          key={i}
          x1={fret(i)}
          x2={fret(i)}
          y1={string(0)}
          y2={string(5)}
          stroke={i === 0 ? "var(--subtle)" : line}
          strokeWidth={i === 0 ? 5 : 1.5}
        />
      ))}
      {EVERY_C.map((c, i) => (
        <g key={c.string} className="mk-stay" style={at(i * 800)}>
          <circle cx={fret(c.fret) - 26} cy={string(c.string)} r={13} fill={skill} />
          <text
            x={fret(c.fret) - 26}
            y={string(c.string) + 5}
            textAnchor="middle"
            fontSize={14}
            fontWeight={700}
            fill="var(--bg)"
          >
            C
          </text>
        </g>
      ))}
    </>
  );
}

/** A sung pitch wavering, then settling on the target. */
function Voice() {
  return (
    <>
      <rect x={0} y={76} width={320} height={28} fill={skill} opacity={0.18} />
      <line x1={0} x2={320} y1={90} y2={90} stroke={skill} strokeWidth={1.5} strokeDasharray="4 6" />
      <path
        d="M14 148 C 40 140, 48 48, 78 44 S 112 124, 140 122 S 170 72, 194 74 S 220 98, 240 96 S 270 89, 306 90"
        pathLength={1}
        fill="none"
        stroke={skill}
        strokeWidth={6}
        strokeLinecap="round"
        className="mk-draw"
      />
    </>
  );
}

const PREVIEWS: Record<Category, () => React.ReactNode> = {
  tempo: Tempo,
  fingers: Fingers,
  notes: Notes,
  fretboard: Fretboard,
  voice: Voice,
};

/** A small silent loop of the exercise. Expects a .skill-* class on a parent. */
export function SkillPreview({ id }: { id: Category }) {
  const Preview = PREVIEWS[id];
  return (
    <svg viewBox="0 0 320 180" className="mk-preview h-full w-full" aria-hidden>
      <Preview />
    </svg>
  );
}
