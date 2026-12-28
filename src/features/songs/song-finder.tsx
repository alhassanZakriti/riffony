"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardBody } from "@/components/ui/card";
import type { Song } from "@/lib/chords/types";
import { AddItYourself, type AddActions } from "./add-it-yourself";
import { HITS_LISTED, joinLists, listed, type ListedSong, STARTERS_LISTED } from "./catalog";
import { TextField } from "./dialog";
import { lookUpTitle, searchLibrary } from "./library-api";
import type { SongLink } from "./links";
import { type Match, matchSongs } from "./match";
import { oembedAddress } from "./oembed-address";
import { RequestCard } from "./request-card";
import { SongList } from "./song-list";
import { type Guess, readTitle } from "./titles";

const NOTHING: Guess = { title: "", artist: "" };

/** Everything a name could be, the visitor's own songs first. */
async function findMatches(guess: Guess, own: Song[], signal: AbortSignal): Promise<Match<ListedSong>> {
  const { songs } = await searchLibrary({ within: `${guess.artist} ${guess.title}`.slice(0, 500) }, signal);
  return matchSongs(guess, joinLists(own.map(listed), songs, HITS_LISTED, STARTERS_LISTED));
}

/**
 * From a pasted link to a song. The link's site is asked what the page is called, and that name is looked
 * up in every song we have. One sure match opens by itself.
 */
export function SongFinder({
  link,
  own,
  mayOpen,
  onOpen,
  actionsFor,
}: {
  link: SongLink;
  own: Song[];
  /** False once someone has said the song we opened was the wrong one. */
  mayOpen: boolean;
  onOpen: (songId: string, called: string) => void;
  actionsFor: (title: string) => AddActions;
}) {
  const [looking, setLooking] = useState(true);
  /** Whether the link's site gave us a name to go by. */
  const [named, setNamed] = useState(false);
  const [guess, setGuess] = useState(NOTHING);
  const [match, setMatch] = useState<Match<ListedSong>>({ sure: null, maybe: [] });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void (async () => {
      const [known, page] = await Promise.all([
        searchLibrary({ link: link.key }, signal),
        oembedAddress(link.href) ? lookUpTitle(link.href, signal) : null,
      ]);
      if (signal.aborted) return;
      // On TikTok the author is whoever posted the video, who is seldom the artist.
      const read = page ? readTitle(page.title, link.site === "TikTok" ? "" : page.author) : NOTHING;
      const found = read.title ? await findMatches(read, own, signal) : { sure: null, maybe: [] };
      if (signal.aborted) return;
      const [exact] = known.songs;
      const sure = exact ?? found.sure;
      if (sure && mayOpen) return onOpen(sure.id, page?.title ?? sure.title);
      setGuess(read);
      setNamed(!!read.title);
      setMatch({ sure, maybe: joinLists(known.songs, found.maybe) });
      setLooking(false);
    })();
    return () => controller.abort();
    // Looked up once for each link. Later changes to the list of songs don't start it over.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [link.key]);

  // A name typed by hand is looked up as it is written.
  const typed = !looking && !named && guess.title.trim() ? guess : null;
  const typedMatches = useTypedMatches(typed, own);
  const maybe = typed ? typedMatches : match.maybe;

  if (looking)
    return (
      <Card>
        <CardBody>
          <p role="status" className="text-lg font-medium">
            Looking for the song from {link.site}
          </p>
          <div className="shimmer mt-4 h-2 rounded-full" aria-hidden />
        </CardBody>
      </Card>
    );

  const actions = actionsFor(guess.title.trim());
  return (
    <>
      {!named && (
        <Card>
          <CardBody>
            <TextField
              label="What is the song called?"
              hint={`We couldn’t read the name from this ${link.site} link, so type it here.`}
              maxLength={160}
              value={guess.title}
              onChange={(title) => setGuess({ ...guess, title })}
            />
          </CardBody>
        </Card>
      )}
      {maybe.length > 0 && <SongList heading={maybe.length === 1 ? "Is it this one?" : "Is it one of these?"} songs={maybe} />}
      {guess.title.trim() && (
        <RequestCard
          guess={guess}
          onGuess={setGuess}
          heading={maybe.length ? "Not the song you want?" : `We don’t have “${guess.title.trim()}” yet`}
        />
      )}
      <AddItYourself title={guess.title.trim()} link={link} {...actions} />
    </>
  );
}

/** Songs that fit a name being typed, waiting for a pause before asking the library. */
function useTypedMatches(guess: Guess | null, own: Song[]): ListedSong[] {
  const title = guess?.title ?? "";
  const artist = guess?.artist ?? "";
  const [library, setLibrary] = useState<ListedSong[]>([]);
  useEffect(() => {
    if (!title.trim()) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void searchLibrary({ within: `${artist} ${title}`.slice(0, 500) }, controller.signal).then(
        ({ songs }) => !controller.signal.aborted && setLibrary(songs),
      );
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [artist, title]);
  return useMemo(
    () =>
      title.trim()
        ? matchSongs({ title, artist }, joinLists(own.map(listed), library, HITS_LISTED, STARTERS_LISTED)).maybe
        : [],
    [artist, library, own, title],
  );
}
