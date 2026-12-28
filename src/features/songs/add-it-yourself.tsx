"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AppWindow, Download, ExternalLink, FileAudio, Mic, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { fetchAudioFile, SongError } from "./audio-file";
import { FileButton } from "./file-button";
import type { SongLink } from "./links";
import { songsterrSearch } from "./search";
import { canHearTabs } from "./tab-audio";

export interface AddActions {
  onListen: () => void;
  onTab: () => void;
  onFile: (file: File) => void;
  onType: () => void;
}

/** The ways to get chords for a song nobody has added, kept quiet below everything that needs no work. */
export function AddItYourself({
  title,
  link,
  onListen,
  onTab,
  onFile,
  onType,
}: AddActions & {
  title: string;
  link: SongLink | null;
}) {
  const hearsTabs = canHearTabs();
  return (
    <Card>
      <CardHeader
        title="Add it yourself"
        description="Riffony can work out the chords from a recording. The song has to play through once, and some chords will be wrong until you fix them."
      />
      <CardBody className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-2">
          {link?.isAudio && <LinkedFile key={link.key} link={link} onFile={onFile} />}
          <Choice text="Use a song file you have on this device.">
            <FileButton className="w-full" onFile={onFile}>
              <FileAudio />
              Open an audio file
            </FileButton>
          </Choice>
          <Choice text="Play the song from a speaker or another device.">
            <Button className="w-full" onClick={onListen}>
              <Mic />
              Listen
            </Button>
          </Choice>
          {hearsTabs && (
            <Choice text="Play the song in another tab of this browser.">
              <Button className="w-full" onClick={onTab}>
                <AppWindow />
                Listen to a tab
              </Button>
            </Choice>
          )}
          <Choice text="Write them down if you already know them.">
            <Button className="w-full" onClick={onType}>
              <Pencil />
              Type the chords
            </Button>
          </Choice>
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
          Sound is used on this device to find the chords. It is never saved or sent. Songs you add are kept in this browser only, so
          clearing its data removes them.
        </p>
      </CardBody>
    </Card>
  );
}

const Choice = ({ text, children }: { text: string; children: ReactNode }) => (
  <div className="flex flex-col justify-between gap-3 rounded-xl bg-bg p-3 ring-1 ring-line ring-inset">
    <p className="text-sm text-muted">{text}</p>
    {children}
  </div>
);

/** A link that is itself an audio file, which the browser may open if its site allows that. */
function LinkedFile({ link, onFile }: { link: SongLink; onFile: (file: File) => void }) {
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      abort.current?.abort();
      setFetching(false);
    },
    [],
  );

  const openAudio = async () => {
    const controller = new AbortController();
    abort.current = controller;
    setError(null);
    setFetching(true);
    try {
      const file = await fetchAudioFile(link.href, controller.signal);
      if (!controller.signal.aborted) onFile(file);
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof SongError ? e.message : "The file could not be opened. Please try again.");
    }
    if (!controller.signal.aborted) setFetching(false);
  };

  return (
    <div className="space-y-3 sm:col-span-2">
      <Choice text={`Your link is an audio file on ${link.site}.`}>
        <Button variant="primary" disabled={fetching} onClick={() => void openAudio()}>
          <Download />
          {fetching ? "Opening the file" : "Use this audio file"}
        </Button>
      </Choice>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
