"use client";

import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { chordName } from "@/lib/chords/theory";
import type { Chord } from "@/lib/chords/types";
import type { AccidentalPreference } from "@/types";
import { cn } from "@/lib/utils";
import { type Word, wordAt, type WordLine } from "./words";

export interface WordsHandle {
  follow: (ms: number) => void;
}

/** Syllables of one word stay together on a line. */
function wholeWords(words: Word[]) {
  const groups: { word: Word; at: number }[][] = [];
  words.forEach((word, at) => {
    if (at && words[at - 1].joined) groups.at(-1)!.push({ word, at });
    else groups.push([{ word, at }]);
  });
  return groups;
}

/** The line to sing now, filling in as it goes, with the chords over it and the next line below. */
export function WordLines({
  lines,
  hands,
  accidentals,
  ref,
}: {
  lines: WordLine[];
  /** The chord to write for the one that sounds. */
  hands: (chord: Chord) => Chord;
  accidentals: AccidentalPreference;
  ref: Ref<WordsHandle>;
}) {
  const [line, setLine] = useState(0);
  const syllables = useRef<(HTMLSpanElement | null)[]>([]);

  useImperativeHandle(
    ref,
    () => ({
      follow: (ms) => {
        const at = wordAt(lines, ms);
        setLine(at.line);
        if (at.line !== line) return;
        syllables.current.forEach((el, i) => el?.toggleAttribute("data-sung", ms > 0 && i < at.sung));
      },
    }),
    [line, lines],
  );

  const write = (words: Word[], now: boolean) => (
    <p className={cn("flex flex-wrap gap-x-2 gap-y-1", now ? "text-xl font-semibold sm:text-2xl" : "text-base text-subtle")}>
      {wholeWords(words).map((group) => (
        <span key={group[0].at} className="inline-flex items-end">
          {group.map(({ word, at }) => (
            <span key={at} className="inline-flex flex-col">
              <span aria-hidden className={cn("h-5 pr-1 text-sm font-bold", now ? "text-accent" : "text-subtle")}>
                {word.chord && chordName(hands(word.chord), accidentals)}
              </span>
              <span
                ref={(el) => {
                  if (now) syllables.current[at] = el;
                }}
                className={cn(now && "text-muted data-sung:text-fg")}
              >
                {word.text}
                {word.joined && at === words.length - 1 && "-"}
              </span>
            </span>
          ))}
        </span>
      ))}
    </p>
  );

  const next = lines[line + 1];
  return (
    <section aria-label="Words">
      <h2 className="text-sm text-muted">Sing along</h2>
      <div className="mt-1 min-h-52 space-y-2 sm:min-h-32">
        <div key={line}>{write(lines[line].words, true)}</div>
        {next && write(next.words, false)}
      </div>
    </section>
  );
}
