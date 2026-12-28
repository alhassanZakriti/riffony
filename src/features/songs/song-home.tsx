"use client";

import { useId, type ReactNode } from "react";
import Link from "next/link";
import { AppWindow, ExternalLink, FileAudio, Mic, Music, Pencil, Search } from "lucide-react";
import { Caps } from "@/components/training/caps";
import { PageHeader } from "@/components/training/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { accidentalsForKey, chordName } from "@/lib/chords/theory";
import type { Song } from "@/lib/chords/types";
import { useAppStore } from "@/lib/store";
import { inputClass } from "./dialog";
import { FileButton } from "./file-button";
import { findLink, type SongLink } from "./links";
import { LinkPanel } from "./link-panel";
import { findSongs, songsterrSearch } from "./search";
import { STARTER_SONGS } from "./starters";
import { canHearTabs } from "./tab-audio";
import { chordsUsed } from "./timeline";

export function SongsHeader() {
  return (
    <PageHeader
      title="Learn the chords of a song"
      description="Look up a song or paste its link, play it through once, and see its chords. Riffony works them out on this device and makes some mistakes, which you can fix."
    />
  );
}

export function SongHome({
  query,
  linkTitle,
  onQuery,
  onLinkTitle,
  songs,
  onListen,
  onTab,
  onFile,
  onType,
}: {
  query: string;
  /** The song's name, asked for when a link was pasted. */
  linkTitle: string;
  onQuery: (v: string) => void;
  onLinkTitle: (v: string) => void;
  songs: Song[];
  onListen: (title: string, link: SongLink | null) => void;
  onTab: (title: string, link: SongLink | null) => void;
  onFile: (file: File, title: string, link: SongLink | null) => void;
  onType: (title: string, link: SongLink | null) => void;
}) {
  const id = useId();
  const link = findLink(query);
  const hearsTabs = canHearTabs();
  const title = (link ? linkTitle : query).trim();
  const starters = STARTER_SONGS.filter((s) => !songs.some((own) => own.id === s.id));
  const found = findSongs(title, [...songs, ...starters]);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <SongsHeader />

      <Card>
        <CardBody className="space-y-4">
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
                placeholder="Amazing Grace"
                autoComplete="off"
                enterKeyHint="search"
                maxLength={2000}
                value={query}
                onChange={(e) => onQuery(e.target.value)}
              />
            </div>
          </form>
        </CardBody>
        <p role="status" className="sr-only">
          {title && (found.length ? `${found.length} ${found.length === 1 ? "song" : "songs"} found` : "No songs found")}
        </p>
      </Card>

      {title && found.length > 0 && <SongList heading="Songs found" songs={found} />}

      {link && (
        <LinkPanel
          key={link.key}
          link={link}
          title={linkTitle}
          hearsTabs={hearsTabs}
          onTitle={onLinkTitle}
          onTab={() => onTab(title, link)}
          onFile={(file) => onFile(file, title, link)}
        />
      )}

      <Card>
        <CardHeader
          title={link ? <Caps>{hearsTabs ? "Other ways" : "Ways to get the chords"}</Caps> : title ? <span className="break-words">Get the chords for “{title}”</span> : <Caps>Get the chords of any song</Caps>}
          description={!link && title && !found.length ? "It isn’t in your songs or the starter songs yet." : undefined}
        />
        <CardBody className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-2">
            <Choice
              text="Play the song from a speaker or another device."
              button={
                <Button variant={hearsTabs ? "secondary" : "primary"} className="w-full" onClick={() => onListen(title, link)}>
                  <Mic />
                  Listen
                </Button>
              }
            />
            {hearsTabs && !link && (
              <Choice
                text="Play the song in another tab of this browser."
                button={
                  <Button variant="primary" className="w-full" onClick={() => onTab(title, null)}>
                    <AppWindow />
                    Listen to a tab
                  </Button>
                }
              />
            )}
            <Choice
              text="Use a song file you have on this device."
              button={
                <FileButton className="w-full" onFile={(file) => onFile(file, title, link)}>
                  <FileAudio />
                  Open an audio file
                </FileButton>
              }
            />
            <Choice
              text="Write them down if you already know them."
              button={
                <Button className="w-full" onClick={() => onType(title, link)}>
                  <Pencil />
                  Type the chords
                </Button>
              }
            />
          </div>
          {title && (
            <a
              href={songsterrSearch(title)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-accent underline-offset-4 hover:underline"
            >
              See tabs on Songsterr
              <ExternalLink className="size-4" aria-hidden />
              <span className="sr-only">, in a new tab</span>
            </a>
          )}
          <p className="text-sm text-muted">
            Sound is used on this device to find the chords. It is never saved or sent. Your songs are kept in this browser only, so
            clearing its data removes them.
          </p>
        </CardBody>
      </Card>

      {!title && songs.length > 0 && <SongList heading="Your songs" songs={songs} />}
      {!title && <SongList heading="Starter songs" songs={starters} />}
    </div>
  );
}

const Choice = ({ text, button }: { text: string; button: ReactNode }) => (
  <div className="flex flex-col justify-between gap-3 rounded-xl bg-bg p-3 ring-1 ring-line ring-inset">
    <p className="text-sm text-muted">{text}</p>
    {button}
  </div>
);

function SongList({ heading, songs }: { heading: string; songs: Song[] }) {
  const preference = useAppStore((s) => s.settings.fretboard.accidentalPreference);
  const id = useId();
  return (
    <section aria-labelledby={id} className="pt-4">
      <h2 id={id} className="heading-caps text-lg">
        {heading}
      </h2>
      <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {songs.map((song) => {
          const used = chordsUsed(song.timeline);
          const accidentals = accidentalsForKey(song.timeline.key, preference);
          const names = used.slice(0, 5).map((c) => chordName(c, accidentals));
          return (
            <li key={song.id}>
              <Link
                href={`/songs?song=${encodeURIComponent(song.id)}`}
                className="flex h-full items-center gap-3 rounded-xl bg-surface p-3 ring-1 ring-line transition-colors ring-inset hover:bg-elevated"
              >
                <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent/16 text-accent">
                  <Music className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-base font-semibold">{song.title}</span>
                  <span className="block truncate text-sm text-muted">
                    {names.join(", ")}
                    {used.length > names.length && ` and ${used.length - names.length} more`}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
