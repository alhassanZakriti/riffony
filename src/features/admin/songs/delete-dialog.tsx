"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { Dialog } from "@/features/songs/dialog";
import type { AdminSongSummary } from "@/lib/songs/schema";
import { libraryApi, messageOf } from "./api";

export function DeleteDialog({
  song,
  onClose,
  onDeleted,
}: {
  song: Pick<AdminSongSummary, "id" | "title" | "status">;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const remove = async () => {
    setBusy(true);
    try {
      await libraryApi.remove(song.id);
      toast("Song deleted.");
      onClose();
      onDeleted();
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  };
  return (
    <Dialog title={`Delete “${song.title}”?`} onClose={onClose}>
      <p className="mt-1 text-base text-muted">
        {song.status === "published" ? "It disappears for everyone. " : ""}This can’t be undone.
      </p>
      {error && (
        <p role="alert" className="mt-3 text-sm text-error">
          {error}
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="danger" disabled={busy} onClick={() => void remove()}>
          Delete the song
        </Button>
        <Button onClick={onClose}>Keep it</Button>
      </div>
    </Dialog>
  );
}
