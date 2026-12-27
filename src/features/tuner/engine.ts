import { TUNINGS } from "@/features/fretboard/engine/tuning";
import type { TuningDefinition } from "@/features/fretboard/types";
import { INSTRUMENTS, type InstrumentProfile } from "@/lib/audio/instruments";
import { frequencyToMidiFloat } from "@/lib/music/notes";
import { median } from "@/lib/utils";

/** Cents either side of the target that count as in tune. */
export const IN_TUNE_CENTS = 5;
/** How long a string must stay in tune before it is ticked off. */
export const HOLD_MS = 700;

/** Reaches lower than the training profile so slack strings and drop tunings still register. */
export const TUNER_PROFILE: InstrumentProfile = {
  ...INSTRUMENTS.guitar,
  minFrequency: 55,
  maxFrequency: 700,
  highpassHz: 35,
  lowpassHz: 2000,
};

export const TUNER_TUNINGS: TuningDefinition[] = [
  ...Object.values(TUNINGS),
  { id: "dadgad", label: "DADGAD", description: "D A D G A D", openMidi: [38, 45, 50, 55, 57, 62] },
  { id: "open-d", label: "Open D", description: "D A D F♯ A D", openMidi: [38, 45, 50, 54, 57, 62] },
];

export const centsFrom = (frequency: number, midi: number, a4: number) =>
  (frequencyToMidiFloat(frequency, a4) - midi) * 100;

/** Index of the string whose open note is closest to what was heard. */
export function nearestString(frequency: number, openMidi: readonly number[], a4: number) {
  let best = 0;
  openMidi.forEach((midi, i) => {
    if (Math.abs(centsFrom(frequency, midi, a4)) < Math.abs(centsFrom(frequency, openMidi[best], a4))) best = i;
  });
  return best;
}

/**
 * Small microphones can lose a low string's fundamental and report its octave. When the string is
 * already known, a reading most of an octave away is folded back onto it.
 */
export function foldToString(frequency: number, midi: number, a4: number) {
  let f = frequency;
  while (centsFrom(f, midi, a4) > 900) f /= 2;
  while (centsFrom(f, midi, a4) < -900) f *= 2;
  return f;
}

/** Steadies the reading for one string and reports when it has been held in tune. */
export class StringHold {
  private readings: number[] = [];
  private since: number | null = null;

  push(cents: number, time: number) {
    this.readings.push(cents);
    if (this.readings.length > 7) this.readings.shift();
    const steady = median(this.readings);
    if (Math.abs(steady) > IN_TUNE_CENTS) this.since = null;
    else this.since ??= time;
    return { cents: steady, held: this.since !== null && time - this.since >= HOLD_MS };
  }

  reset() {
    this.readings = [];
    this.since = null;
  }
}
