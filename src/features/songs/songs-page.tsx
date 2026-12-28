"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/controls";
import { useHydrated } from "@/hooks/use-hydrated";
import type { Song } from "@/lib/chords/types";
import { Listen, OpenFile } from "./capture";
import { songById, useLibrary } from "./library";
import { SongHome, SongsHeader } from "./song-home";
import { SongScreen } from "./song-screen";
import { TypeChords } from "./type-chords";

type Task = { kind: "listen"; title: string } | { kind: "file"; title: string; file: File } | { kind: "type"; title: string };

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
  const open = (song: Song) => {
    save(song);
    setTask(null);
    setQuery("");
    setLinkTitle("");
    router.push(`/songs?song=${encodeURIComponent(song.id)}`);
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

  if (task?.kind === "listen") return <Listen title={task.title} onDone={open} onBack={back} />;
  if (task?.kind === "type") return <TypeChords title={task.title} onDone={open} onBack={back} />;
  if (task?.kind === "file")
    return <OpenFile file={task.file} title={task.title} onFile={(file) => setTask({ ...task, file })} onDone={open} onBack={back} />;

  return (
    <>
      <SongHome
        query={query}
        linkTitle={linkTitle}
        onQuery={setQuery}
        onLinkTitle={setLinkTitle}
        songs={songs}
        onListen={(title) => setTask({ kind: "listen", title })}
        onFile={(file, title) => setTask({ kind: "file", file, title })}
        onType={(title) => setTask({ kind: "type", title })}
      />
      {children}
    </>
  );
}
