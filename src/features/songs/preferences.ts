import type { ChordInstrumentId } from "@/lib/chords/types";

export const INSTRUMENTS: { id: ChordInstrumentId; name: string; capo: boolean }[] = [
  { id: "guitar", name: "Guitar", capo: true },
  { id: "piano", name: "Piano", capo: false },
  { id: "ukulele", name: "Ukulele", capo: true },
  { id: "bass", name: "Bass", capo: false },
  { id: "mandolin", name: "Mandolin", capo: true },
  { id: "banjo", name: "Banjo", capo: true },
];

const KEY = "riffony-songs-instrument";

export function rememberedInstrument(): ChordInstrumentId {
  try {
    const saved = localStorage.getItem(KEY);
    return INSTRUMENTS.find((i) => i.id === saved)?.id ?? "guitar";
  } catch {
    return "guitar";
  }
}

export function rememberInstrument(id: ChordInstrumentId) {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // Nothing to do: the choice lasts until the page closes.
  }
}
