"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/controls";
import { useHydrated } from "@/hooks/use-hydrated";
import type { Song } from "@/lib/chords/types";
import { Listen, OpenFile } from "./capture";
import { songById, useLibrary } from "./library";
import { openLibrarySong } from "./library-api";
import { findLink, type SongLink, songForLink } from "./links";
import { SongHome, SongsHeader } from "./song-home";
import { SongScreen } from "./song-screen";
import { TypeChords } from "./type-chords";

type Task = { title: string; link: SongLink | null } & (
  | { kind: "listen"; from: "microphone" | "tab" }
  | { kind: "file"; file: File }
  | { kind: "type" }
);

/** The page before the browser takes over, and what search engines read. `children` is the guide. */
export function SongsFallback({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="mx-auto max-w-3xl space-y-4">
        <SongsHeader />
        <Skeleton className="h-32" />
        <Skeleton className="h-80" />
      </div>
      {children}
    </>
  );
}

/** A song that was opened because of a link, so the visitor can say it was the wrong one. */
interface Arrival {
  songId: string;
  link: string;
  /** What the link's site calls the page. */
  called: string;
}

const hrefOf = (songId: string) => `/songs?song=${encodeURIComponent(songId)}`;

export function SongsPage({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const id = useSearchParams().get("song");
  const { songs, loaded, load, save } = useLibrary();
  const [query, setQuery] = useState("");
  const [task, setTask] = useState<Task | null>(null);
  const [arrival, setArrival] = useState<Arrival | null>(null);
  /** The link whose song turned out to be the wrong one. */
  const [refused, setRefused] = useState<string | null>(null);

  useEffect(() => {
    void load();
  }, [load]);

  const back = () => setTask(null);
  const add = (song: Song) => {
    const saved = task?.link ? { ...song, link: task.link.href } : song;
    save(saved);
    setTask(null);
    setQuery("");
    router.push(hrefOf(saved.id));
  };
  /** A link that has been here before goes straight to its song. */
  const search = (text: string) => {
    const link = findLink(text);
    const known = link && link.key !== refused && songForLink(link, songs);
    if (!known) return setQuery(text);
    setQuery("");
    router.push(hrefOf(known.id));
  };
  const actionsFor = (title: string, link: SongLink | null) => ({
    onListen: () => setTask({ kind: "listen", from: "microphone", title, link }),
    onTab: () => setTask({ kind: "listen", from: "tab", title, link }),
    onFile: (file: File) => setTask({ kind: "file", file, title, link }),
    onType: () => setTask({ kind: "type", title, link }),
  });

  // A shared song needs nothing from the device, but it may have been corrected there.
  if (!hydrated || !loaded) return <SongsFallback>{id ? null : children}</SongsFallback>;

  if (id) {
    const banner = arrival?.songId === id && (
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-surface p-4 ring-1 ring-line ring-inset">
        <p className="min-w-0 text-sm text-muted [overflow-wrap:anywhere]">Opened from your link: “{arrival.called}”</p>
        <Button
          size="sm"
          onClick={() => {
            setQuery(arrival.link);
            setRefused(findLink(arrival.link)?.key ?? null);
            setArrival(null);
            router.push("/songs");
          }}
        >
          Not this song?
        </Button>
      </div>
    );
    const song = songById(id, songs);
    if (song) return <SongScreen key={song.id} song={song} saved={songs.includes(song)} banner={banner} />;
    if (id.startsWith("lib-")) return <LibrarySong key={id} id={id} banner={banner} />;
    return <NoSong heading="Song not found">Songs you add are saved in one browser, on one device. This one may be on another, or it was deleted.</NoSong>;
  }

  if (task?.kind === "listen") return <Listen from={task.from} title={task.title} link={task.link} onDone={add} onBack={back} />;
  if (task?.kind === "type") return <TypeChords title={task.title} onDone={add} onBack={back} />;
  if (task?.kind === "file")
    return <OpenFile file={task.file} title={task.title} onFile={(file) => setTask({ ...task, file })} onDone={add} onBack={back} />;

  return (
    <>
      <SongHome
        query={query}
        songs={songs}
        mayOpen={findLink(query)?.key !== refused}
        onQuery={search}
        onOpen={(songId, called) => {
          setArrival({ songId, link: query, called });
          setQuery("");
          router.push(hrefOf(songId));
        }}
        actionsFor={actionsFor}
      />
      {children}
    </>
  );
}

/** A song from the shared library, fetched when it is opened. */
function LibrarySong({ id, banner }: { id: string; banner: ReactNode }) {
  const [song, setSong] = useState<Song | "missing" | "failed" | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void openLibrarySong(id, controller.signal).then((found) => !controller.signal.aborted && setSong(found));
    return () => controller.abort();
  }, [id]);

  if (song === null)
    return (
      <div role="status" aria-label="Opening the song" className="mx-auto max-w-5xl space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96" />
      </div>
    );
  if (song === "missing") return <NoSong heading="Song not found">This song isn’t in the library any more.</NoSong>;
  if (song === "failed") return <NoSong heading="The song did not open">Check your connection, then load this page again.</NoSong>;
  return <SongScreen song={song} saved={false} banner={banner} />;
}

const NoSong = ({ heading, children }: { heading: string; children: string }) => (
  <div className="mx-auto max-w-3xl space-y-4">
    <h1 className="heading-caps text-3xl">{heading}</h1>
    <p className="text-base text-muted">{children}</p>
    <ButtonLink href="/songs" variant="primary">
      See all songs
    </ButtonLink>
  </div>
);
