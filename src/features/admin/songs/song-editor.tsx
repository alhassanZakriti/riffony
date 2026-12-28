"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Badge, Field, Switch } from "@/components/ui/controls";
import { toast } from "@/components/ui/toast";
import { Dialog, inputClass, TextField } from "@/features/songs/dialog";
import { SongScreen } from "@/features/songs/song-screen";
import type { Song } from "@/lib/chords/types";
import type { AdminSongSummary, LibrarySongChange, Status } from "@/lib/songs/schema";
import { libraryApi, messageOf } from "./api";
import { DeleteDialog } from "./delete-dialog";

/** One shared song: its chords in the usual song screen, and its name, links and state above them. */
export function SongEditor({
  song: opened,
  summary,
  onSaved,
  onBack,
}: {
  song: Song;
  summary: AdminSongSummary;
  onSaved: () => void;
  onBack: () => void;
}) {
  const id = useId();
  const [song, setSong] = useState(opened);
  const [title, setTitle] = useState(opened.title);
  const [artist, setArtist] = useState(opened.artist);
  const [links, setLinks] = useState(summary.links.join("\n"));
  const [checked, setChecked] = useState(summary.checked);
  const [status, setStatus] = useState<Status>(summary.status);
  /** What the server has, to tell whether anything is still to be saved. */
  const [kept, setKept] = useState({ timeline: opened.timeline, title, artist, links, checked });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState<"leave" | "delete" | null>(null);

  const dirty =
    song.timeline !== kept.timeline ||
    title !== kept.title ||
    artist !== kept.artist ||
    links !== kept.links ||
    checked !== kept.checked;

  const save = async (next: Status) => {
    const lines = links.split("\n").map((l) => l.trim()).filter(Boolean);
    const change: LibrarySongChange = {
      title: title.trim(),
      artist: artist.trim(),
      links: lines,
      checked,
      status: next,
      ...(song.timeline !== kept.timeline && { timeline: song.timeline }),
    };
    setBusy(true);
    setError(null);
    try {
      await libraryApi.change(song.id, change);
      setKept({ timeline: song.timeline, title, artist, links, checked });
      setStatus(next);
      toast(next === status ? "Saved." : next === "published" ? "Published. Everyone can open it now." : "Taken down. It is a draft again.");
      onSaved();
    } catch (e) {
      setError(messageOf(e));
    }
    setBusy(false);
  };

  const form = (
    <Card>
      <CardBody className="space-y-4">
        <div className="flex items-center gap-2">
          <Badge tone={status === "published" ? "success" : "neutral"}>{status === "published" ? "Published" : "Draft"}</Badge>
          {dirty && <span className="text-sm text-warning">Not saved yet</span>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Song name" required maxLength={160} value={title} onChange={setTitle} />
          <TextField label="Artist" maxLength={160} value={artist} onChange={setArtist} />
        </div>
        <div>
          <label htmlFor={id} className="text-sm font-medium">
            Links to this song, one on each line
          </label>
          <textarea
            id={id}
            rows={2}
            className={`${inputClass} mt-1.5 h-auto py-3`}
            placeholder="https://www.youtube.com/watch?v="
            spellCheck={false}
            value={links}
            onChange={(e) => setLinks(e.target.value)}
          />
          <p className="mt-1.5 text-sm text-muted">Anyone who pastes one of these gets this song at once. The first one is shown with it.</p>
        </div>
        <Field label="Chords checked" description="Turn this on once a musician has been through them. Until then people see a note." className="py-0">
          <Switch label="Chords checked" checked={checked} onChange={setChecked} />
        </Field>
        {error && (
          <p role="alert" className="text-sm text-error">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" disabled={busy || !dirty || !title.trim()} onClick={() => void save(status)}>
            {status === "published" ? "Save" : "Save as draft"}
          </Button>
          <Button disabled={busy || !title.trim()} onClick={() => void save(status === "published" ? "draft" : "published")}>
            {status === "published" ? "Unpublish" : dirty ? "Save and publish" : "Publish"}
          </Button>
          <Button variant="danger" disabled={busy} onClick={() => setAsking("delete")}>
            Delete
          </Button>
        </div>
      </CardBody>
    </Card>
  );

  return (
    <>
      <SongScreen
        song={{ ...song, title: title || opened.title, artist }}
        saved
        editor={{
          onChange: (next) => setSong({ ...song, timeline: next.timeline }),
          onBack: () => (dirty ? setAsking("leave") : onBack()),
          form,
        }}
      />
      {asking === "leave" && (
        <Dialog title="Leave without saving?" onClose={() => setAsking(null)}>
          <p className="mt-1 text-base text-muted">Your changes to this song will be lost.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="danger" onClick={onBack}>
              Leave
            </Button>
            <Button onClick={() => setAsking(null)}>Keep editing</Button>
          </div>
        </Dialog>
      )}
      {asking === "delete" && (
        <DeleteDialog
          song={summary}
          onClose={() => setAsking(null)}
          onDeleted={() => {
            onSaved();
            onBack();
          }}
        />
      )}
    </>
  );
}
