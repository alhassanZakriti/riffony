import type { ReactNode } from "react";
import type { Category } from "@/types";
import { cn } from "@/lib/utils";

/** The skill's own light falling in from the top right. The parent needs `relative overflow-hidden` and a .skill-* class. */
export function SkillLight({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "skill-light pointer-events-none absolute inset-0 bg-[radial-gradient(90%_130%_at_100%_0%,color-mix(in_srgb,var(--skill)_34%,transparent),transparent_70%)]",
        className,
      )}
    />
  );
}

const LINE = "var(--line-strong)";
const LIT = "var(--skill)";

/** Four counted beats, then the ones you keep on your own. */
function Tempo() {
  return (
    <>
      <line x1={8} x2={232} y1={128} y2={128} stroke={LINE} strokeWidth={2} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const heard = i < 4;
        const height = i % 4 === 0 ? 92 : 60;
        return (
          <rect
            key={i}
            x={14 + i * 28}
            y={128 - height}
            width={14}
            height={height}
            rx={7}
            fill={heard ? LIT : "none"}
            stroke={LIT}
            strokeWidth={2}
            strokeDasharray={heard ? undefined : "4 5"}
          />
        );
      })}
    </>
  );
}

/** One finger of five called on. */
function Fingers() {
  const tops = [84, 40, 22, 34, 58];
  return (
    <>
      {tops.map((top, i) => {
        const lit = i === 2;
        return (
          <g key={top}>
            <rect
              x={16 + i * 43}
              y={top}
              width={34}
              height={160 - top}
              rx={17}
              fill={lit ? LIT : "var(--elevated)"}
              stroke={lit ? LIT : LINE}
              strokeWidth={2}
            />
            <circle cx={33 + i * 43} cy={top + 18} r={8} fill={lit ? "var(--bg)" : LINE} />
          </g>
        );
      })}
    </>
  );
}

/** A single note on the staff. */
function Notes() {
  return (
    <>
      {[40, 62, 84, 106, 128].map((y) => (
        <line key={y} x1={8} x2={232} y1={y} y2={y} stroke={LINE} strokeWidth={2} />
      ))}
      <line x1={143} x2={143} y1={24} y2={94} stroke={LIT} strokeWidth={5} strokeLinecap="round" />
      <ellipse cx={126} cy={95} rx={19} ry={13} transform="rotate(-20 126 95)" fill={LIT} />
    </>
  );
}

/** One position lit on the neck. */
function Fretboard() {
  return (
    <>
      <rect x={8} y={20} width={224} height={120} rx={8} fill="var(--elevated)" />
      {[64, 120, 176].map((x) => (
        <line key={x} x1={x} x2={x} y1={20} y2={140} stroke={LINE} strokeWidth={3} />
      ))}
      {[32, 51, 70, 89, 108, 127].map((y, i) => (
        <line key={y} x1={8} x2={232} y1={y} y2={y} stroke="var(--muted)" strokeWidth={3 - i * 0.4} />
      ))}
      <circle cx={92} cy={80} r={6} fill={LINE} />
      <circle cx={204} cy={80} r={6} fill={LINE} />
      <circle cx={148} cy={70} r={16} fill={LIT} />
    </>
  );
}

/** A sung pitch settling onto its target. */
function Voice() {
  return (
    <>
      <rect x={8} y={58} width={224} height={36} rx={8} fill={LIT} opacity={0.18} />
      <line x1={8} x2={232} y1={76} y2={76} stroke={LINE} strokeWidth={2} strokeDasharray="4 6" />
      <path
        d="M10 138 C 34 134, 42 28, 72 34 S 98 104, 124 98 S 146 66, 168 70 S 194 79, 230 76"
        fill="none"
        stroke={LIT}
        strokeWidth={6}
        strokeLinecap="round"
      />
    </>
  );
}

const VISUALS: Record<Category, () => ReactNode> = {
  tempo: Tempo,
  fingers: Fingers,
  notes: Notes,
  fretboard: Fretboard,
  voice: Voice,
};

/** A small still picture of what the exercise asks for. Decorative: the text beside it says the same. */
export function SkillVisual({ skill, className }: { skill: Category; className?: string }) {
  const Drawing = VISUALS[skill];
  return (
    <svg viewBox="0 0 240 160" aria-hidden className={cn("skill-visual h-auto w-full", className)}>
      <Drawing />
    </svg>
  );
}
