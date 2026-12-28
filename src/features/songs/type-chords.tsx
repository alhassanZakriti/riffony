"use client";

import { useId, useState } from "react";
import { Caps } from "@/components/training/caps";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Slider } from "@/components/ui/controls";
import { Segmented } from "@/components/ui/segmented";
import { SetupField } from "@/components/training/session-stage";
import { keyOf } from "@/lib/audio/chords/key";
import type { Song } from "@/lib/chords/types";
import { newSong } from "./analyze";
import { BackButton } from "./capture";
import { inputClass, TextField } from "./dialog";
import { readBars, timelineFromBars } from "./timeline";

const MAX_BARS = 400;

export function TypeChords({ title: asked, onDone, onBack }: { title: string; onDone: (song: Song) => void; onBack: () => void }) {
  const id = useId();
  const [title, setTitle] = useState(asked);
  const [text, setText] = useState("");
  const [bpm, setBpm] = useState(90);
  const [beats, setBeats] = useState(4);
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    const read = readBars(text);
    if ("unknown" in read) return setError(`“${read.unknown}” is not a chord we know. Write chords like G, Am, D7 or C/G.`);
    if (!read.bars.some((bar) => bar.some((s) => s.chord))) return setError("Type at least one chord.");
    if (read.bars.length > MAX_BARS) return setError(`That is too long. Use up to ${MAX_BARS} bars.`);
    const timeline = timelineFromBars(read.bars, { bpm, beatsPerBar: beats });
    onDone(newSong(title, "manual", { ...timeline, key: keyOf(timeline.spans) }));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <BackButton onClick={onBack} />
      <Card>
        <CardHeader title={<Caps>Type the chords</Caps>} />
        <CardBody>
          <form
            className="space-y-6"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <TextField label="Song name" placeholder="Untitled song" maxLength={120} value={title} onChange={setTitle} />
            <div>
              <label htmlFor={id} className="text-sm font-medium">
                Chords
              </label>
              <textarea
                id={id}
                rows={4}
                className={`${inputClass} mt-1.5 h-auto py-3`}
                placeholder="G D Em C"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                maxLength={5000}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setError(null);
                }}
                aria-invalid={error ? true : undefined}
                aria-describedby={`${id}-hint`}
              />
              <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
                Each chord lasts one bar. To change chord inside a bar, put lines between the bars: G | C D | G
              </p>
              {error && (
                <p role="alert" className="mt-1.5 text-sm text-error">
                  {error}
                </p>
              )}
            </div>
            <SetupField label="Beats in a bar">
              <Segmented
                label="Beats in a bar"
                value={beats}
                onChange={setBeats}
                options={[2, 3, 4, 6].map((n) => ({ value: n, label: n }))}
              />
            </SetupField>
            <SetupField label="Speed">
              <Slider label="Speed, in beats per minute" min={40} max={220} value={bpm} onChange={setBpm} format={(v) => `${v} BPM`} />
            </SetupField>
            <Button type="submit" variant="primary" size="lg" disabled={!text.trim()}>
              Show chords
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
