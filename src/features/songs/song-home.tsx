"use client";

import { useEffect, useId, useState } from "react";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/training/page-header";
import { Card, CardBody } from "@/components/ui/card";
import type { Song } from "@/lib/chords/types";
import { AddItYourself, type AddActions } from "./add-it-yourself";
import { HITS_LISTED, joinLists, listed, type ListedSong, STARTERS_LISTED, VIDEO_SONGS_LISTED } from "./catalog";
import { inputClass } from "./dialog";
import { searchLibrary } from "./library-api";
import { findLink, type SongLink } from "./links";
import { PopularSongs } from "./popular-songs";
import { RequestCard } from "./request-card";
import { findSongs } from "./search";
import { SongFinder } from "./song-finder";
import { SongList } from "./song-list";

export function SongsHeader() {
  return (
    <PageHeader
      title="Learn the chords of a song"
      description="Paste a link or type a name, and play along with the chords. If we don’t have the song yet, you can ask for it."
    />
  );
}

export function SongHome({
  query,
  songs,
  mayOpen,
  onQuery,
  onOpen,
  actionsFor,
}: {
  query: string;
  /** The visitor's own. */
  songs: Song[];
  /** Whether a link may open the song it surely leads to. */
  mayOpen: boolean;
  onQuery: (v: string) => void;
  onOpen: (songId: string, called: string) => void;
  actionsFor: (title: string, link: SongLink | null) => AddActions;
}) {
  const id = useId();
  const link = findLink(query);
  const title = link ? "" : query.trim();

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <SongsHeader />

      <Card>
        <CardBody>
          <form role="search" onSubmit={(e) => e.preventDefault()}>
            <label htmlFor={id} className="text-sm font-medium">
              Song name or link
            </label>
            <div className="relative mt-1.5">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-subtle" />
              <input
                id={id}
                type="search"
                className={`${inputClass} pl-11`}
                placeholder="Johnny B. Goode"
                autoComplete="off"
                enterKeyHint="search"
                maxLength={2000}
                value={query}
                onChange={(e) => onQuery(e.target.value)}
              />
            </div>
          </form>
        </CardBody>
      </Card>

      {link ? (
        <SongFinder
          key={link.key}
          link={link}
          own={songs}
          mayOpen={mayOpen}
          onOpen={onOpen}
          actionsFor={(name) => actionsFor(name, link)}
        />
      ) : title ? (
        <NameSearch key="name" title={title} own={songs} actions={actionsFor(title, null)} />
      ) : (
        <>
          <SongList heading="From our videos" note="Pick one and play along. No account needed." songs={VIDEO_SONGS_LISTED} />
          <PopularSongs />
          <SongList heading="Starter songs" note="Traditional songs with simple chords." songs={STARTERS_LISTED} />
          {songs.length > 0 && <SongList heading="Your songs" songs={songs.map(listed)} />}
          <div className="pt-4">
            <AddItYourself title="" link={null} {...actionsFor("", null)} />
          </div>
        </>
      )}
    </div>
  );
}

/** Songs that fit a typed name, then a way to ask for one we don't have. */
function NameSearch({ title, own, actions }: { title: string; own: Song[]; actions: AddActions }) {
  const [library, setLibrary] = useState<{ title: string; songs: ListedSong[] }>({ title: "", songs: [] });
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void searchLibrary({ q: title.slice(0, 200) }, controller.signal).then(
        ({ songs }) => !controller.signal.aborted && setLibrary({ title, songs }),
      );
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [title]);

  const found = findSongs(title, joinLists(own.map(listed), library.songs, HITS_LISTED, STARTERS_LISTED));
  const settled = library.title === title;
  return (
    <>
      <p role="status" className="sr-only">
        {settled && (found.length ? `${found.length} ${found.length === 1 ? "song" : "songs"} found` : "No songs found")}
      </p>
      {found.length > 0 && <SongList heading="Songs found" songs={found} />}
      {(settled || found.length > 0) && (
        <>
          <NamedRequest key={title} title={title} heading={found.length ? "Not the song you want?" : `We don’t have “${title}” yet`} />
          <AddItYourself title={title} link={null} {...actions} />
        </>
      )}
    </>
  );
}

function NamedRequest({ title, heading }: { title: string; heading: string }) {
  const [guess, setGuess] = useState({ title, artist: "" });
  return <RequestCard guess={guess} onGuess={setGuess} heading={heading} />;
}
