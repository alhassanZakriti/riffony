"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { FingerId, FingerName, Hand } from "@/types";
import { fingerDisplay } from "./fingers";

/** How far each pad starts below the middle finger's, so the row follows a real hand. */
const DROP: Record<Exclude<FingerName, "thumb">, string> = {
  pinky: "mt-14",
  ring: "mt-4",
  middle: "mt-0",
  index: "mt-6",
};
const LEFT_TO_RIGHT = ["pinky", "ring", "middle", "index"] as const;

export interface PadLook {
  /** The finger being asked for, when the level points it out. */
  target: FingerId | null;
  /** The pad just touched, and whether it was right. */
  answer: { finger: FingerId; correct: boolean } | null;
  names: boolean;
}

function Pad({ id, look, onTouch, className }: { id: FingerId; look: PadLook; onTouch?: (id: FingerId) => void; className?: string }) {
  const { fingerLabel, handLabel } = fingerDisplay(id);
  const answered = look.answer?.finger === id ? look.answer : null;
  return (
    <button
      type="button"
      aria-label={`${handLabel}, ${fingerLabel.toLowerCase()}`}
      // The moment of contact is what's timed, not the lift that makes a click.
      onPointerDown={() => onTouch?.(id)}
      // Screen readers and switches send a click with no pointer behind it.
      onClick={(e) => e.detail === 0 && onTouch?.(id)}
      onContextMenu={(e) => e.preventDefault()}
      className={cn(
        "flex min-w-0 touch-none items-end justify-center rounded-2xl bg-surface pb-3 text-sm font-medium text-muted ring-1 ring-inset ring-line select-none",
        look.target === id && "bg-skill/25 text-fg ring-2 ring-skill",
        answered && (answered.correct ? "bg-success/25 text-fg ring-2 ring-success" : "bg-error/25 text-fg ring-2 ring-error"),
        className,
      )}
    >
      {look.names && fingerLabel}
    </button>
  );
}

/**
 * Five pads to hold a hand over, for playing without a keyboard. The prompt sits above them, or
 * beside them when a sideways phone has no height to spare.
 */
export function TouchPads({
  hands,
  look,
  onTouch,
  children,
}: {
  hands: Hand[];
  look: PadLook;
  onTouch?: (id: FingerId) => void;
  children: ReactNode;
}) {
  const both = hands.length > 1;
  return (
    <div
      className={cn(
        "grid w-full flex-1 grid-rows-[auto_1fr] gap-x-8 gap-y-4 short:-my-6 short:grid-rows-1 short:gap-x-4",
        both ? "grid-cols-2 short:grid-cols-[1fr_9rem_1fr]" : "short:grid-cols-[1fr_9rem]",
      )}
    >
      <div className="col-span-full flex min-h-28 flex-col items-center justify-center text-center short:col-span-1 short:col-start-2 short:row-start-1">
        {children}
      </div>
      {hands.map((hand, i) => (
        <div
          key={hand}
          className={cn("flex min-w-0 flex-col gap-2 short:row-start-1", i === 0 ? "short:col-start-1" : "short:col-start-3")}
        >
          <div className="grid min-h-28 flex-1 grid-cols-4 gap-2">
            {(hand === "left" ? LEFT_TO_RIGHT : [...LEFT_TO_RIGHT].reverse()).map((finger) => (
              <Pad key={finger} id={`${hand}-${finger}`} look={look} onTouch={onTouch} className={DROP[finger]} />
            ))}
          </div>
          <Pad
            id={`${hand}-thumb`}
            look={look}
            onTouch={onTouch}
            className={cn("h-[18%] max-h-24 min-h-14 w-1/2", hand === "left" ? "self-end" : "self-start")}
          />
        </div>
      ))}
    </div>
  );
}
