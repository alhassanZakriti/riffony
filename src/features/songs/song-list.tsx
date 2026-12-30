"use client";

import { useId, type ReactNode } from "react";
import Link from "next/link";
import { Music } from "lucide-react";
import { accidentalsForKey, chordName } from "@/lib/chords/theory";
import { useAppStore } from "@/lib/store";
import type { ListedSong } from "./catalog";
import { Stars } from "./star-card";
import { starsOf } from "./stars";

/** Songs to open, under a heading. */
export function SongList({
  heading,
  note,
  action,
  songs,
  children,
}: {
  heading: string;
  note?: string;
  action?: ReactNode;
  songs: ListedSong[];
  /** Comes after the songs. */
  children?: ReactNode;
}) {
  const preference = useAppStore((s) => s.settings.fretboard.accidentalPreference);
  const stars = useAppStore((s) => s.songStars);
  const id = useId();
  return (
    <section aria-labelledby={id} className="pt-4">
      <h2 id={id} className="heading-caps text-lg">
        {heading}
      </h2>
      {note && <p className="mt-1 text-sm text-muted">{note}</p>}
      {action && <div className="mt-3">{action}</div>}
      <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {songs.map((song) => {
          const accidentals = accidentalsForKey(song.key, preference);
          const names = song.chords.slice(0, 5).map((c) => chordName(c, accidentals));
          const rest = song.chords.length - names.length;
          return (
            <li key={song.id}>
              <Link
                href={`/songs?song=${encodeURIComponent(song.id)}`}
                className="flex h-full items-center gap-3 rounded-xl bg-surface p-3 ring-1 ring-line transition-colors ring-inset hover:bg-elevated"
              >
                <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent/16 text-accent">
                  <Music className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-semibold">{song.title}</span>
                  {song.artist && <span className="block truncate text-sm text-muted">{song.artist}</span>}
                  <span className="block truncate text-sm text-subtle">
                    {names.join(", ")}
                    {rest > 0 && ` and ${rest} more`}
                  </span>
                </span>
                {starsOf(stars, song.id) > 0 && <Stars earned={starsOf(stars, song.id)} className="shrink-0 text-base" />}
              </Link>
            </li>
          );
        })}
      </ul>
      {children}
    </section>
  );
}
