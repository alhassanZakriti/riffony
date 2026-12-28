"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { chordName, parseChord, spokenChordName } from "@/lib/chords/theory";
import type { Chord, Song } from "@/lib/chords/types";
import type { AccidentalPreference } from "@/types";
import { Dialog, TextField } from "./dialog";
import { sameChord } from "./timeline";

/** Lets someone put the right chord in place of the one shown. Chords here are written as the song screen shows them. */
export function CorrectDialog({
  chord,
  choices,
  count,
  guess,
  accidentals,
  onSave,
  onPlayFrom,
  onClose,
  inline,
}: {
  chord: Chord | null;
  choices: Chord[];
  /** How often this same chord comes up in the song. */
  count: number;
  guess: boolean;
  accidentals: AccidentalPreference;
  onSave: (chord: Chord | null, everywhere: boolean) => void;
  onPlayFrom: () => void;
  onClose: () => void;
  inline: boolean;
}) {
  const [text, setText] = useState("");
  const [everywhere, setEverywhere] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = chord ? chordName(chord, accidentals) : "No chord";

  const save = () => {
    const typed = parseChord(text);
    if (typed === undefined) setError("That is not a chord we know. Try something like G, Am, D7 or C/G.");
    else onSave(typed, everywhere);
  };

  return (
    <Dialog title={guess ? `${name}, a guess` : name} onClose={onClose} inline={inline}>
      <p className="mt-1 text-sm text-muted">Not right? Pick the chord you hear, or type it.</p>

      {count > 1 && (
        <div className="mt-4 flex items-center justify-between gap-4">
          <span>
            Change all {count} {chord ? `${name} chords` : "gaps"}
          </span>
          <Switch checked={everywhere} onChange={setEverywhere} label={`Change all ${count}, not only this one`} />
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {choices
          .filter((c) => !sameChord(c, chord))
          .map((c) => (
            <Button key={chordName(c, accidentals)} aria-label={`Change to ${spokenChordName(c, accidentals)}`} onClick={() => onSave(c, everywhere)}>
              {chordName(c, accidentals)}
            </Button>
          ))}
        {chord && (
          <Button variant="ghost" onClick={() => onSave(null, everywhere)}>
            No chord
          </Button>
        )}
      </div>

      <form
        className="mt-4 flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div className="min-w-0 flex-1">
          <TextField
            label="Another chord"
            placeholder="Am7"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            maxLength={12}
            value={text}
            onChange={(v) => {
              setText(v);
              setError(null);
            }}
          />
        </div>
        <Button type="submit" variant="primary" size="lg" disabled={!text.trim()}>
          Change
        </Button>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-sm text-error">
          {error}
        </p>
      )}

      <Button variant="ghost" className="mt-3 -ml-4" onClick={onPlayFrom}>
        Play from here
      </Button>
    </Dialog>
  );
}

export function RenameDialog({
  song,
  onSave,
  onClose,
  inline,
}: {
  song: Song;
  onSave: (title: string, artist: string) => void;
  onClose: () => void;
  inline: boolean;
}) {
  const [title, setTitle] = useState(song.title);
  const [artist, setArtist] = useState(song.artist);
  return (
    <Dialog title="Rename song" onClose={onClose} inline={inline}>
      <form
        className="mt-3 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim()) onSave(title.trim(), artist.trim());
        }}
      >
        <TextField label="Song name" maxLength={120} required value={title} onChange={setTitle} />
        <TextField label="Artist (optional)" maxLength={120} value={artist} onChange={setArtist} />
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={!title.trim()}>
          Save
        </Button>
      </form>
    </Dialog>
  );
}
