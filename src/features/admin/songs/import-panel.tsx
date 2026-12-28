"use client";

import { useRef, useState } from "react";
import { FolderOpen, Upload } from "lucide-react";
import { Caps } from "@/components/training/caps";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/controls";
import { cn, formatPercent } from "@/lib/utils";
import { audioOnly, droppedFiles } from "./dropped";
import type { ImportItem, useImporter } from "./use-importer";

const STATE: Record<ImportItem["state"], string> = {
  waiting: "Waiting",
  working: "Working out the chords",
  saving: "Saving",
  saved: "Saved as a draft",
  failed: "Failed",
};

export function ImportPanel({ importer, onOpen }: { importer: ReturnType<typeof useImporter>; onOpen: (songId: string) => void }) {
  const { items, add, retry, clearDone } = importer;
  const files = useRef<HTMLInputElement>(null);
  const folder = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [empty, setEmpty] = useState(false);

  const take = (found: File[]) => {
    setEmpty(!found.length);
    if (found.length) add(found);
  };
  const picker = {
    type: "file",
    multiple: true,
    className: "hidden",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const found = audioOnly(e.target.files ?? []);
      e.target.value = "";
      take(found);
    },
  } as const;
  const done = items.filter((i) => i.state === "saved").length;

  return (
    <Card>
      <CardHeader
        title={<Caps>Add songs from files</Caps>}
        description="Chords are worked out on this computer, one song after another. The sound is never uploaded. Only names and chords are saved."
      />
      <CardBody className="space-y-5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            void droppedFiles(e.dataTransfer).then(take);
          }}
          className={cn(
            "flex flex-col items-center gap-4 rounded-xl border-2 border-dashed p-6 text-center transition-colors",
            over ? "border-accent bg-accent/10" : "border-line-strong",
          )}
        >
          <p className="text-base text-muted">Drop song files or a folder here.</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="primary" onClick={() => files.current?.click()}>
              <Upload />
              Choose files
            </Button>
            <Button onClick={() => folder.current?.click()}>
              <FolderOpen />
              Choose a folder
            </Button>
          </div>
          <input {...picker} ref={files} accept="audio/*,.mp3,.m4a,.aac,.wav,.flac,.ogg,.opus" aria-label="Song files" />
          <input {...picker} ref={folder} aria-label="Folder of songs" {...{ webkitdirectory: "" }} />
          {empty && (
            <p role="alert" className="text-sm text-error">
              No audio files in there.
            </p>
          )}
        </div>

        {items.length > 0 && (
          <div>
            <div className="flex min-h-9 items-center justify-between gap-3">
              <p className="text-sm font-medium" role="status">
                {done} of {items.length} saved
              </p>
              {done > 0 && (
                <Button size="sm" variant="ghost" onClick={clearDone}>
                  Clear saved
                </Button>
              )}
            </div>
            <ul className="mt-2 divide-y divide-line">
              {items.map((item) => (
                <li key={item.key} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                  <div className="min-w-0 flex-1 basis-60">
                    <p className="truncate font-medium">
                      {item.title}
                      {item.artist && <span className="font-normal text-muted"> by {item.artist}</span>}
                    </p>
                    <p className={cn("text-sm", item.state === "failed" ? "text-error" : "text-muted")}>
                      {item.error ?? STATE[item.state]}
                      {item.state === "saved" && ` · ${formatPercent(item.guesses)} guesses`}
                    </p>
                    {item.state === "working" && (
                      <ProgressBar value={item.progress} label={`Working out ${item.title}`} className="mt-2" />
                    )}
                  </div>
                  {item.songId && (
                    <Button size="sm" onClick={() => onOpen(item.songId!)}>
                      Open
                    </Button>
                  )}
                  {item.state === "failed" && (
                    <Button size="sm" onClick={() => retry(item.key)}>
                      Try again
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
