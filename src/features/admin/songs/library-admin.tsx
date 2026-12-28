"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/training/page-header";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/controls";
import { Segmented } from "@/components/ui/segmented";
import { toast } from "@/components/ui/toast";
import { HITS_LISTED } from "@/features/songs/catalog";
import { TextField } from "@/features/songs/dialog";
import { HIT_SONGS, meterOfHit, partOfHit } from "@/features/songs/hits";
import { songSearchText } from "@/features/songs/library-text";
import { findSongs } from "@/features/songs/search";
import { accidentalsForKey, chordName } from "@/lib/chords/theory";
import type { Song } from "@/lib/chords/types";
import type { AdminSongSummary } from "@/lib/songs/schema";
import { formatPercent } from "@/lib/utils";
import { libraryApi, messageOf, type Library } from "./api";
import { DeleteDialog } from "./delete-dialog";
import { ImportPanel } from "./import-panel";
import { SongEditor } from "./song-editor";
import { useImporter } from "./use-importer";

type View = "songs" | "add" | "charts" | "requests";

const nameOf = (song: { title: string; artist: string }) => songSearchText(song.title, song.artist);
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const rowClass = "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0";
const Empty = ({ children }: { children: string }) => <p className="text-base text-muted">{children}</p>;

export function LibraryAdmin() {
  const [view, setView] = useState<View>("songs");
  const [library, setLibrary] = useState<Library | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ song: Song; summary: AdminSongSummary } | null>(null);

  const load = useCallback(async (): Promise<Library | null> => {
    try {
      const found = await libraryApi.load();
      setLibrary(found);
      setError(null);
      return found;
    } catch (e) {
      setError(messageOf(e));
      return null;
    }
  }, []);
  useEffect(() => {
    // The state is set once the server has answered, not while the page is being drawn.
    void Promise.resolve().then(load);
  }, [load]);

  const importer = useImporter(() => void load());

  const open = async (songId: string) => {
    try {
      const [song, found] = await Promise.all([libraryApi.open(songId), libraryApi.load()]);
      setLibrary(found);
      const summary = found.songs.find((s) => s.id === songId);
      if (summary) setEditing({ song, summary });
    } catch (e) {
      toast(messageOf(e));
    }
  };

  if (editing)
    return (
      <SongEditor
        key={editing.song.id}
        song={editing.song}
        summary={editing.summary}
        onSaved={() => void load()}
        onBack={() => setEditing(null)}
      />
    );

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <PageHeader
        title="Song library"
        description="The songs everyone can open, and what people ask for."
        action={<ButtonLink href="/admin">Statistics</ButtonLink>}
      />
      <Segmented
        label="Part of the library"
        value={view}
        onChange={setView}
        options={[
          { value: "songs", label: "Songs" },
          { value: "add", label: "Add songs" },
          { value: "charts", label: "Draft charts" },
          { value: "requests", label: "Requests" },
        ]}
      />
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-error/12 px-4 py-3 text-sm text-error ring-1 ring-error/30 ring-inset">
          {error}
          <Button size="sm" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      )}
      {view === "add" ? (
        <ImportPanel importer={importer} onOpen={(id) => void open(id)} />
      ) : view === "charts" ? (
        <Charts library={library} onOpen={open} />
      ) : library ? (
        view === "songs" ? (
          <Songs songs={library.songs} onOpen={open} onChanged={load} />
        ) : (
          <Requests library={library} onChanged={load} />
        )
      ) : (
        !error && <Skeleton className="h-80" />
      )}
    </div>
  );
}

function Songs({
  songs,
  onOpen,
  onChanged,
}: {
  songs: AdminSongSummary[];
  onOpen: (id: string) => Promise<void>;
  onChanged: () => Promise<unknown>;
}) {
  const [search, setSearch] = useState("");
  const [show, setShow] = useState<"all" | "draft" | "published">("all");
  const [deleting, setDeleting] = useState<AdminSongSummary | null>(null);
  const found = (search.trim() ? findSongs(search, songs) : songs).filter((s) => show === "all" || s.status === show);

  const setStatus = async (song: AdminSongSummary, status: AdminSongSummary["status"]) => {
    try {
      await libraryApi.change(song.id, { status });
      toast(status === "published" ? "Published. Everyone can open it now." : "Taken down. It is a draft again.");
      await onChanged();
    } catch (e) {
      toast(messageOf(e));
    }
  };

  return (
    <Card>
      <CardBody className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="w-full sm:w-72">
            <TextField label="Find a song" type="search" value={search} onChange={setSearch} />
          </div>
          <Segmented
            label="Which songs to show"
            value={show}
            onChange={setShow}
            options={[
              { value: "all", label: "All" },
              { value: "draft", label: "Drafts" },
              { value: "published", label: "Published" },
            ]}
          />
        </div>
        {!found.length && <Empty>{songs.length ? "No songs fit." : "No songs yet. Add some from files, or copy a draft chart."}</Empty>}
        <ul className="divide-y divide-line">
          {found.map((song) => (
            <li key={song.id} className={rowClass}>
              <div className="min-w-0 flex-1 basis-60">
                <p className="truncate font-medium">
                  {song.title}
                  {song.artist && <span className="font-normal text-muted"> by {song.artist}</span>}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                  <Badge tone={song.status === "published" ? "success" : "neutral"}>
                    {song.status === "published" ? "Published" : "Draft"}
                  </Badge>
                  <span>{song.checked ? "Checked" : "Not checked"}</span>
                  <span aria-hidden>·</span>
                  <span>{song.meter ? "Written chart" : `${formatPercent(song.guesses)} guesses`}</span>
                  <span aria-hidden>·</span>
                  <span>Changed {day(song.updatedAt)}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" aria-label={`Open ${song.title}`} onClick={() => void onOpen(song.id)}>
                  Open
                </Button>
                <Button
                  size="sm"
                  aria-label={`${song.status === "published" ? "Unpublish" : "Publish"} ${song.title}`}
                  onClick={() => void setStatus(song, song.status === "published" ? "draft" : "published")}
                >
                  {song.status === "published" ? "Unpublish" : "Publish"}
                </Button>
                <Button size="sm" variant="danger" aria-label={`Delete ${song.title}`} onClick={() => setDeleting(song)}>
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
        {deleting && <DeleteDialog song={deleting} onClose={() => setDeleting(null)} onDeleted={() => void onChanged()} />}
      </CardBody>
    </Card>
  );
}

/** The charts that come with the app. Copying one lets it be fixed and published in its place. */
function Charts({ library, onOpen }: { library: Library | null; onOpen: (id: string) => Promise<void> }) {
  const [busy, setBusy] = useState<string | null>(null);
  const copies = new Map(library?.songs.map((s) => [nameOf(s), s]));

  const copy = async (hit: Song) => {
    setBusy(hit.id);
    try {
      const id = await libraryApi.add({
        title: hit.title,
        artist: hit.artist,
        meter: meterOfHit(hit.id)?.name ?? null,
        timeline: hit.timeline,
      });
      await onOpen(id);
    } catch (e) {
      toast(messageOf(e));
    }
    setBusy(null);
  };

  return (
    <Card>
      <CardBody className="space-y-5">
        <p className="text-base text-muted">
          These come with the app and are already on the Songs page with a note that nobody has checked them. Copy one into the
          library to fix it. Once published, your version takes its place.
        </p>
        <ul className="divide-y divide-line">
          {HIT_SONGS.map((hit, i) => {
            const copied = copies.get(nameOf(hit));
            const part = partOfHit(hit.id);
            return (
              <li key={hit.id} className={rowClass}>
                <div className="min-w-0 flex-1 basis-60">
                  <p className="truncate font-medium">
                    {hit.title}
                    <span className="font-normal text-muted"> by {hit.artist}</span>
                  </p>
                  <p className="truncate text-sm text-muted">
                    {HITS_LISTED[i].chords.map((c) => chordName(c, accidentalsForKey(hit.timeline.key, "sharps"))).join(", ")}
                    {part && ` · ${part}`}
                  </p>
                </div>
                {copied ? (
                  <Button size="sm" variant="ghost" onClick={() => void onOpen(copied.id)}>
                    {copied.status === "published" ? "Published, open it" : "Copied, open it"}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    disabled={!library || busy !== null}
                    aria-label={`Copy ${hit.title} into the library`}
                    onClick={() => void copy(hit)}
                  >
                    {busy === hit.id ? "Copying" : "Copy into the library"}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </CardBody>
    </Card>
  );
}

function Requests({ library, onChanged }: { library: Library; onChanged: () => Promise<unknown> }) {
  const published = new Set(library.songs.filter((s) => s.status === "published").flatMap((s) => [nameOf(s), songSearchText(s.title, "")]));
  const drop = async (key: string) => {
    try {
      await libraryApi.dropRequest(key);
      await onChanged();
    } catch (e) {
      toast(messageOf(e));
    }
  };
  return (
    <Card>
      <CardBody>
        {!library.requests.length && <Empty>Nobody has asked for a song yet.</Empty>}
        <ul className="divide-y divide-line">
          {library.requests.map((r) => (
            <li key={r.key} className={rowClass}>
              <div className="min-w-0 flex-1 basis-60">
                <p className="font-medium [overflow-wrap:anywhere]">
                  {r.title}
                  {r.artist && <span className="font-normal text-muted"> by {r.artist}</span>}
                </p>
                <p className="mt-0.5 text-sm text-muted">
                  Asked for {r.times === 1 ? "once" : `${r.times} times`}, last on {day(r.lastAsked)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {published.has(r.key) && <Badge tone="success">Published</Badge>}
                <Button size="sm" variant="ghost" aria-label={`Remove the request for ${r.title}`} onClick={() => void drop(r.key)}>
                  Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}
