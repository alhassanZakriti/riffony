"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/controls";
import { useHydrated } from "@/hooks/use-hydrated";
import type { Song } from "@/lib/chords/types";
import { Listen, OpenFile } from "./capture";
import { songById, useLibrary } from "./library";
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

export function SongsPage({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const id = useSearchParams().get("song");
  const { songs, loaded, load, save } = useLibrary();
  const [query, setQuery] = useState("");
  const [linkTitle, setLinkTitle] = useState("");
  const [task, setTask] = useState<Task | null>(null);

  useEffect(() => {
    void load();
  }, [load]);

  const back = () => setTask(null);
  const show = (song: Song) => {
    setTask(null);
    setQuery("");
    setLinkTitle("");
    router.push(`/songs?song=${encodeURIComponent(song.id)}`);
  };
  const add = (song: Song) => {
    const saved = task?.link ? { ...song, link: task.link.href } : song;
    save(saved);
    show(saved);
  };
  /** A link that has been here before goes straight to its song. */
  const search = (text: string) => {
    const link = findLink(text);
    const known = link && songForLink(link, songs);
    if (known) show(known);
    else setQuery(text);
  };

  // A starter song needs nothing from the device, but it may have been corrected there.
  if (!hydrated || !loaded) return <SongsFallback>{id ? null : children}</SongsFallback>;

  if (id) {
    const song = songById(id, songs);
    if (song) return <SongScreen key={song.id} song={song} saved={songs.includes(song)} />;
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <h1 className="heading-caps text-3xl">Song not found</h1>
        <p className="text-base text-muted">
          Songs are saved in one browser, on one device. This one may be on another, or it was deleted.
        </p>
        <ButtonLink href="/songs" variant="primary">
          See all songs
        </ButtonLink>
      </div>
    );
  }

  if (task?.kind === "listen") return <Listen from={task.from} title={task.title} link={task.link} onDone={add} onBack={back} />;
  if (task?.kind === "type") return <TypeChords title={task.title} onDone={add} onBack={back} />;
  if (task?.kind === "file")
    return <OpenFile file={task.file} title={task.title} onFile={(file) => setTask({ ...task, file })} onDone={add} onBack={back} />;

  return (
    <>
      <SongHome
        query={query}
        linkTitle={linkTitle}
        onQuery={search}
        onLinkTitle={setLinkTitle}
        songs={songs}
        onListen={(title, link) => setTask({ kind: "listen", from: "microphone", title, link })}
        onTab={(title, link) => setTask({ kind: "listen", from: "tab", title, link })}
        onFile={(file, title, link) => setTask({ kind: "file", file, title, link })}
        onType={(title, link) => setTask({ kind: "type", title, link })}
      />
      {children}
    </>
  );
}
