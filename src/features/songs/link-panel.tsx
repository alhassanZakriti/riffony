"use client";

import { useEffect, useRef, useState } from "react";
import { AppWindow, Download } from "lucide-react";
import { Caps } from "@/components/training/caps";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { fetchAudioFile, SongError } from "./audio-file";
import { TextField } from "./dialog";
import type { SongLink } from "./links";
import { OpenLink } from "./open-link";

/** What to do with a pasted link. The song has to play once for its chords to be heard. */
export function LinkPanel({
  link,
  title,
  hearsTabs,
  onTitle,
  onTab,
  onFile,
}: {
  link: SongLink;
  title: string;
  /** Whether this browser can hear another tab. */
  hearsTabs: boolean;
  onTitle: (title: string) => void;
  onTab: () => void;
  onFile: (file: File) => void;
}) {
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
    <Card>
      <CardHeader
        title={<Caps>Get the chords</Caps>}
        description={link.isAudio ? `Audio file on ${link.site}` : `Song on ${link.site}`}
      />
      <CardBody className="space-y-5">
        <TextField label="Song name" placeholder={`Song from ${link.site}`} maxLength={120} value={title} onChange={onTitle} />

        {link.isAudio && !error && (
          <Button variant="primary" size="lg" disabled={fetching} onClick={() => void openAudio()}>
            <Download />
            {fetching ? "Opening the file" : "Use this audio file"}
          </Button>
        )}
        {error && (
          <p role="alert" className="text-sm text-error">
            {error}
          </p>
        )}

        {(!link.isAudio || error) &&
          (hearsTabs ? (
            <>
              <p className="text-base text-muted">
                Riffony hears a song while it plays, so it has to play through once. The song opens in a new tab. Come back here to
                share that tab’s sound.
              </p>
              <Button
                variant="primary"
                size="lg"
                onClick={() => {
                  // One click can open the tab or ask to share it, not both, so sharing is the next step.
                  window.open(link.href, "_blank", "noopener,noreferrer");
                  onTab();
                }}
              >
                <AppWindow />
                Open the song and listen
              </Button>
            </>
          ) : (
            <>
              <p className="text-base text-muted">
                This browser can’t hear another tab. Play the song on another device or a speaker and press Listen, or open an audio
                file. The song has to play through once.
              </p>
              <OpenLink link={link} />
            </>
          ))}
      </CardBody>
    </Card>
  );
}
