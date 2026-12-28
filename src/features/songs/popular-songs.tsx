"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { type Filter, isUnchecked, keepOnly, type ListedSong, popularSongs } from "./catalog";
import { searchLibrary } from "./library-api";
import { SongList } from "./song-list";

const FIRST = 12;
const MORE = 24;
const FIRST_PAGES = 4;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "easy", label: "Easy chords" },
  { value: "rock-and-roll", label: "Rock and roll" },
];

/** Songs that open at once: the hits that come with the app and everything published in the library. */
export function PopularSongs() {
  const [filter, setFilter] = useState<Filter>("all");
  const [count, setCount] = useState(FIRST);
  const [library, setLibrary] = useState<ListedSong[]>([]);
  /** The next page to ask for, or null when there are no more. */
  const [page, setPage] = useState<number | null>(0);

  const songs = keepOnly(filter, popularSongs(library));
  // The first pages always, because a published song takes the place of a chart shown above. After that,
  // enough for "Show more" to have something to show.
  const wanted = page !== null && (page < FIRST_PAGES || songs.length < count + MORE);

  useEffect(() => {
    if (!wanted) return;
    const controller = new AbortController();
    void searchLibrary({ page }, controller.signal).then((found) => {
      if (controller.signal.aborted) return;
      setLibrary((before) => [...before, ...found.songs]);
      setPage(found.more ? page + 1 : null);
    });
    return () => controller.abort();
  }, [page, wanted]);

  const shown = songs.slice(0, count);
  return (
    <SongList
      heading="Popular songs"
      note={shown.some(isUnchecked) ? "Many of these charts are new and haven’t been checked by a musician yet." : undefined}
      songs={shown}
      action={
        <Segmented
          label="Which songs to show"
          size="sm"
          value={filter}
          options={FILTERS}
          onChange={(v) => {
            setFilter(v);
            setCount(FIRST);
          }}
        />
      }
    >
      {!shown.length && page === null && <p className="text-base text-muted">No songs here yet.</p>}
      {songs.length > count && (
        <Button className="mt-3 w-full" onClick={() => setCount(count + MORE)}>
          Show more songs
        </Button>
      )}
    </SongList>
  );
}
