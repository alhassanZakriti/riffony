import type { Song, Timeline } from "@/lib/chords/types";
import { readBars, timelineFromBars } from "./timeline";

/*
 * Traditional and public-domain songs: the melody and words of each are traditional or were published
 * before 1929. Only plain chords are written here, by bar, with no melody; the words are in words.ts. A "." holds the
 * chord before it, and notes sung before the first full bar are left out.
 *
 * NEEDS A GUITARIST'S CHECK: these were written from memory of the usual campfire chords and have not
 * been played through against a recording by a person yet.
 */

interface Starter {
  id: string;
  title: string;
  origin: string;
  key: NonNullable<Timeline["key"]>;
  /** Beats counted per minute. 6/8 is counted in two. */
  bpm: number;
  meter: "4/4" | "3/4" | "2/4" | "6/8";
  bars: string;
  /** Times through, so short tunes last long enough to practise. */
  repeat?: number;
}

const BEATS = { "4/4": 4, "3/4": 3, "2/4": 2, "6/8": 2 } as const;
const C = { root: 0, mode: "major" } as const;
const G = { root: 7, mode: "major" } as const;
const D = { root: 2, mode: "major" } as const;
const Am = { root: 9, mode: "minor" } as const;

const STARTERS: Starter[] = [
  {
    id: "canon-in-d", title: "Canon in D", origin: "Johann Pachelbel, about 1690", key: D, bpm: 100, meter: "4/4", repeat: 4,
    bars: "D | A | Bm | F#m | G | D | G | A",
  },
  {
    id: "twinkle-twinkle", title: "Twinkle, Twinkle, Little Star", origin: "Traditional tune, 1761", key: C, bpm: 90, meter: "4/4", repeat: 2,
    bars: "C | F C | F C | G C | C F | C G | C F | C G | C | F C | F C | G C",
  },
  {
    id: "skip-to-my-lou", title: "Skip to My Lou", origin: "Traditional, 1840s", key: G, bpm: 100, meter: "2/4", repeat: 4,
    bars: "G | G | D | D | G | G | D | G",
  },
  {
    id: "clementine", title: "Oh My Darling, Clementine", origin: "Traditional, 1884", key: G, bpm: 110, meter: "3/4", repeat: 3,
    bars: "G | G | G | D | D | G | D | G",
  },
  {
    id: "amazing-grace", title: "Amazing Grace", origin: "Words 1779, tune 1829", key: G, bpm: 80, meter: "3/4", repeat: 2,
    bars: "G | G | C | G | G | G | D | D | G | G | C | G | G | D | G | G",
  },
  {
    id: "when-the-saints", title: "When the Saints Go Marching In", origin: "Traditional", key: G, bpm: 120, meter: "4/4", repeat: 2,
    bars: "G | G | G | G | G | G | D | D | G | G7 | C | C | G | D | G | G",
  },
  {
    id: "red-river-valley", title: "Red River Valley", origin: "Traditional, 1890s", key: G, bpm: 100, meter: "4/4", repeat: 2,
    bars: "G | G | G | G | G | G | D7 | D7 | G | G7 | C | C | D7 | D7 | G | G",
  },
  {
    id: "oh-susanna", title: "Oh! Susanna", origin: "Stephen Foster, 1848", key: G, bpm: 100, meter: "2/4", repeat: 2,
    bars: "G | G | G | D | G | G | G D | G | G | G | G | D | G | G | G D | G | C | C | G | D | G | G | G D | G",
  },
  {
    id: "swing-low", title: "Swing Low, Sweet Chariot", origin: "Spiritual, 1870s", key: G, bpm: 80, meter: "4/4", repeat: 2,
    bars: "G | C G | G | D | G | C G | G D | G",
  },
  {
    id: "michael-row", title: "Michael, Row the Boat Ashore", origin: "Spiritual, 1867", key: G, bpm: 100, meter: "4/4", repeat: 3,
    bars: "G | G | C | G | Bm | Am | G D | G",
  },
  {
    id: "jingle-bells", title: "Jingle Bells (chorus)", origin: "J. Pierpont, 1857", key: G, bpm: 120, meter: "4/4", repeat: 2,
    bars: "G | G | G | G | C | G | A7 | D | G | G | G | G | C | G | D | G",
  },
  {
    id: "drunken-sailor", title: "Drunken Sailor", origin: "Sea shanty, 1830s", key: Am, bpm: 110, meter: "2/4", repeat: 4,
    bars: "Am | Am | G | G | Am | Am | G | Am",
  },
  {
    id: "coming-round-the-mountain", title: "She’ll Be Coming ’Round the Mountain", origin: "Traditional, 1890s", key: G, bpm: 100, meter: "2/4", repeat: 2,
    bars: "G | G | G | G | G | G | D | D | G | G7 | C | C | D | D | G | G",
  },
  {
    id: "buffalo-gals", title: "Buffalo Gals", origin: "Traditional, 1844", key: G, bpm: 100, meter: "2/4", repeat: 4,
    bars: "G | G | D | G | G | G | D | G",
  },
  {
    id: "auld-lang-syne", title: "Auld Lang Syne", origin: "Traditional, 1788", key: G, bpm: 90, meter: "4/4", repeat: 2,
    bars: "G | D | G | C | G | D | C D | G | G | D | G | C | G | D | C D | G",
  },
  {
    id: "my-bonnie", title: "My Bonnie Lies Over the Ocean", origin: "Traditional, 1881", key: G, bpm: 120, meter: "3/4",
    bars: "G | C | G | G | G | A7 | D | D | G | C | G | G | C | D | G | G | G | G | C | C | D | D | G | G | G | G | C | C | D | D | G | G",
  },
  {
    id: "silent-night", title: "Silent Night", origin: "F. X. Gruber, 1818", key: G, bpm: 90, meter: "3/4",
    bars: "G | G | G | G | D | D | G | G | C | C | G | G | C | C | G | G | D | D | G | G | G | D | G | G",
  },
  {
    id: "home-on-the-range", title: "Home on the Range", origin: "Traditional, 1870s", key: G, bpm: 110, meter: "3/4",
    bars: "G | G | C | C | G | G | D | D | G | G | C | C | G | D | G | G | G | D | G | G | G | G | D | D | G | G | C | C | G | D | G | G",
  },
  {
    id: "greensleeves", title: "Greensleeves", origin: "English, 1580", key: Am, bpm: 60, meter: "6/8",
    bars: "Am | G | Am | E | Am | G | Am E | Am | C | G | Am | E | C | G | Am E | Am",
  },
  {
    id: "scarborough-fair", title: "Scarborough Fair", origin: "Traditional English", key: Am, bpm: 100, meter: "3/4", repeat: 3,
    bars: "Am | Am | G | Am | C | Am | D | Am | Am | Am | C | G | Am | G | G | Am",
  },
  {
    id: "house-of-the-rising-sun", title: "House of the Rising Sun", origin: "Traditional American", key: Am, bpm: 72, meter: "6/8", repeat: 2,
    bars: "Am | C | D | F | Am | C | E | E | Am | C | D | F | Am | E | Am | E",
  },
];

const PREFIX = "starter-";

function build(s: Starter): Song {
  const read = readBars(s.bars);
  if ("unknown" in read) throw new Error(`${s.title}: ${read.unknown} is not a chord`);
  return {
    id: PREFIX + s.id,
    title: s.title,
    artist: s.origin,
    source: "starter",
    timeline: timelineFromBars(read.bars, { bpm: s.bpm, beatsPerBar: BEATS[s.meter], key: s.key, repeat: s.repeat }),
    createdAt: 0,
    updatedAt: 0,
  };
}

export const STARTER_SONGS: Song[] = STARTERS.map(build);

/** How a starter song is counted. Other songs don't know theirs. */
export function meterOf(songId: string): { name: string; beats: number } | null {
  const starter = STARTERS.find((s) => PREFIX + s.id === songId);
  return starter ? { name: starter.meter, beats: BEATS[starter.meter] } : null;
}
