import { parseChord } from "@/lib/chords/theory";
import type { Song, Timeline } from "@/lib/chords/types";
import { readBars, timelineFromBars } from "./timeline";

/*
 * Popular songs as plain chord charts: chords, tempo and bars only, never words, melody or tabs. They
 * show a song's main chords in the key of the well-known recording, not its whole arrangement, and
 * aren't timed to that recording.
 *
 * DRAFTS: written from general knowledge and not yet checked by a musician.
 */

export type HitStyle = "rock-and-roll" | "rock" | "pop";

interface Hit {
  title: string;
  artist: string;
  style: HitStyle;
  key: string;
  bpm: number;
  /** 6/8 is counted in two. */
  meter?: "6/8";
  /** Which part of the song this is, where it isn't the same all through. */
  part?: string;
  repeat: number;
  bars: string;
}

const HITS: Hit[] = [
  { title: "Johnny B. Goode", artist: "Chuck Berry", style: "rock-and-roll", key: "Bb", bpm: 168, repeat: 3,
    bars: "Bb | Bb | Bb | Bb | Eb | Eb | Bb | Bb | F | F | Bb | Bb" },
  { title: "Hound Dog", artist: "Elvis Presley", style: "rock-and-roll", key: "C", bpm: 175, repeat: 3,
    bars: "C | C | C | C | F | F | C | C | G | F | C | C" },
  { title: "Rock Around the Clock", artist: "Bill Haley & His Comets", style: "rock-and-roll", key: "A", bpm: 180, part: "Verse", repeat: 3,
    bars: "A | A | A | A | D | D | A | A | E | E | A | A" },
  { title: "Blue Suede Shoes", artist: "Elvis Presley", style: "rock-and-roll", key: "A", bpm: 180, repeat: 3,
    bars: "A | A | A | A | D | D | A | A | E | D | A | A" },
  { title: "Tutti Frutti", artist: "Little Richard", style: "rock-and-roll", key: "F", bpm: 180, repeat: 3,
    bars: "F | F | F | F | Bb | Bb | F | F | C | Bb | F | F" },
  { title: "Whole Lotta Shakin’ Goin’ On", artist: "Jerry Lee Lewis", style: "rock-and-roll", key: "C", bpm: 160, repeat: 3,
    bars: "C | C | C | C | F | F | C | C | G | F | C | C" },
  { title: "Be-Bop-A-Lula", artist: "Gene Vincent", style: "rock-and-roll", key: "E", bpm: 125, repeat: 2,
    bars: "E | E | E | E | A | A | E | E | B | A | E | E" },
  { title: "No Particular Place to Go", artist: "Chuck Berry", style: "rock-and-roll", key: "G", bpm: 128, repeat: 3,
    bars: "G | G | G | G | C | C | G | G | D | D | G | G" },
  { title: "Jailhouse Rock", artist: "Elvis Presley", style: "rock-and-roll", key: "Eb", bpm: 167, part: "Verse and chorus", repeat: 2,
    bars: "Eb | Eb | Eb | Eb | Eb | Eb | Eb | Eb | Ab | Ab | Eb | Eb | Bb | Ab | Eb | Eb" },
  { title: "Great Balls of Fire", artist: "Jerry Lee Lewis", style: "rock-and-roll", key: "C", bpm: 160, part: "Verse", repeat: 4,
    bars: "C | C | F | F | G | F | C | C" },
  { title: "La Bamba", artist: "Ritchie Valens", style: "rock-and-roll", key: "C", bpm: 150, repeat: 12,
    bars: "C F | G" },
  { title: "Louie Louie", artist: "The Kingsmen", style: "rock-and-roll", key: "A", bpm: 120, repeat: 12,
    bars: "A D | Em D" },
  { title: "Twist and Shout", artist: "The Beatles", style: "rock-and-roll", key: "D", bpm: 124, repeat: 12,
    bars: "D G | A" },
  { title: "Stand by Me", artist: "Ben E. King", style: "rock-and-roll", key: "A", bpm: 118, repeat: 4,
    bars: "A | A | F#m | F#m | D | E | A | A" },
  { title: "Surfin’ U.S.A.", artist: "The Beach Boys", style: "rock-and-roll", key: "Eb", bpm: 160, part: "Verse", repeat: 2,
    bars: "Bb | Bb | Eb | Eb | Bb | Bb | Eb | Eb | Ab | Ab | Eb | Eb | Bb | Ab | Eb | Eb" },
  { title: "Runaway", artist: "Del Shannon", style: "rock-and-roll", key: "Bbm", bpm: 150, part: "Verse", repeat: 3,
    bars: "Bbm | Bbm | Ab | Ab | Gb | Gb | F | F" },
  { title: "I Saw Her Standing There", artist: "The Beatles", style: "rock-and-roll", key: "E", bpm: 160, part: "Verse", repeat: 2,
    bars: "E7 | E7 | A7 | E7 | E7 | E7 | B7 | B7 | E | E7 | A | C | E | B7 | E7 | E7" },
  { title: "Can’t Help Falling in Love", artist: "Elvis Presley", style: "rock-and-roll", key: "D", bpm: 68, meter: "6/8", part: "Verse", repeat: 2,
    bars: "D | F#m | Bm | Bm | G | D | A | A | G | A | Bm | G | D | A | D | D" },
  { title: "Love Me Tender", artist: "Elvis Presley", style: "rock-and-roll", key: "D", bpm: 72, part: "Verse", repeat: 4,
    bars: "D | E7 | A7 | D" },
  { title: "Wild Thing", artist: "The Troggs", style: "rock", key: "A", bpm: 105, part: "Chorus", repeat: 10,
    bars: "A D | E D" },
  { title: "Eight Days a Week", artist: "The Beatles", style: "rock", key: "D", bpm: 138, repeat: 2,
    bars: "D | E | G | D | D | E | G | D | Bm | G | Bm | E | D | E | G | D" },
  { title: "Let It Be", artist: "The Beatles", style: "rock", key: "C", bpm: 72, part: "Verse and chorus", repeat: 2,
    bars: "C G | Am F | C G | F C | C G | Am F | C G | F C | Am G | F C | C G | F C" },
  { title: "Hey Jude", artist: "The Beatles", style: "rock", key: "F", bpm: 74, part: "Verse", repeat: 3,
    bars: "F | C | C7 | F | Bb | F | C | F" },
  { title: "Bad Moon Rising", artist: "Creedence Clearwater Revival", style: "rock", key: "D", bpm: 179, part: "Verse and chorus", repeat: 2,
    bars: "D | A G | D | D | D | A G | D | D | G | G | D | D | A | G | D | D" },
  { title: "Proud Mary", artist: "Creedence Clearwater Revival", style: "rock", key: "D", bpm: 121, part: "Verse and chorus", repeat: 2,
    bars: "D | D | D | D | D | D | D | D | A | A | Bm | Bm | D | D | D | D" },
  { title: "Have You Ever Seen the Rain", artist: "Creedence Clearwater Revival", style: "rock", key: "C", bpm: 116, part: "Verse and chorus", repeat: 2,
    bars: "C | C | C | C | G | G | C | C | F | G | C | Am | F | G | C | Am | F | G | C | C" },
  { title: "Down on the Corner", artist: "Creedence Clearwater Revival", style: "rock", key: "C", bpm: 108, part: "Verse and chorus", repeat: 2,
    bars: "C | G C | C | G C | F | C | C | G C | F C | G C | F C | G C" },
  { title: "Brown Eyed Girl", artist: "Van Morrison", style: "rock", key: "G", bpm: 148, part: "Verse", repeat: 2,
    bars: "G | C | G | D | G | C | G | D | G | C | G | D | G | C | G | D | C | D | G | Em | C | D | G | D" },
  { title: "Knockin’ on Heaven’s Door", artist: "Bob Dylan", style: "rock", key: "G", bpm: 70, repeat: 6,
    bars: "G D | Am | G D | C" },
  { title: "Sweet Home Alabama", artist: "Lynyrd Skynyrd", style: "rock", key: "D", bpm: 98, repeat: 12,
    bars: "D C | G" },
  { title: "I Love Rock ’n’ Roll", artist: "Joan Jett & the Blackhearts", style: "rock", key: "E", bpm: 94, part: "Chorus", repeat: 3,
    bars: "E | E | A | B | E | E | A | B" },
  { title: "Old Time Rock and Roll", artist: "Bob Seger", style: "rock", key: "F#", bpm: 125, repeat: 4,
    bars: "F# | F# | B | B | C# | C# | F# | F#" },
  { title: "A Horse with No Name", artist: "America", style: "rock", key: "Em", bpm: 123, repeat: 16,
    bars: "Em | D6" },
  { title: "Dreams", artist: "Fleetwood Mac", style: "rock", key: "Am", bpm: 120, repeat: 16,
    bars: "Fmaj7 | G" },
  { title: "Born in the U.S.A.", artist: "Bruce Springsteen", style: "rock", key: "B", bpm: 122, repeat: 4,
    bars: "B | B | B | B | E | E | E | E" },
  { title: "Learning to Fly", artist: "Tom Petty and the Heartbreakers", style: "rock", key: "C", bpm: 117, repeat: 12,
    bars: "F C | Am G" },
  { title: "Don’t Stop Believin’", artist: "Journey", style: "rock", key: "E", bpm: 119, part: "Verse", repeat: 4,
    bars: "E | B | C#m | A | E | B | G#m | A" },
  { title: "Livin’ on a Prayer", artist: "Bon Jovi", style: "rock", key: "Em", bpm: 123, part: "Chorus", repeat: 6,
    bars: "Em C | D | G C | D" },
  { title: "With or Without You", artist: "U2", style: "rock", key: "D", bpm: 110, repeat: 8,
    bars: "D | A | Bm | G" },
  { title: "Sweet Child o’ Mine", artist: "Guns N’ Roses", style: "rock", key: "Db", bpm: 125, part: "Verse and chorus", repeat: 3,
    bars: "Db | Db | B | B | Gb | Gb | Db | Db | Ab | B | Db | Db" },
  { title: "Smells Like Teen Spirit", artist: "Nirvana", style: "rock", key: "Fm", bpm: 117, repeat: 12,
    bars: "F5 Bb5 | Ab5 Db5" },
  { title: "What’s Up?", artist: "4 Non Blondes", style: "rock", key: "A", bpm: 67, repeat: 6,
    bars: "A | Bm | D | A" },
  { title: "Zombie", artist: "The Cranberries", style: "rock", key: "Em", bpm: 84, repeat: 10,
    bars: "Em C | G D" },
  { title: "Wish You Were Here", artist: "Pink Floyd", style: "rock", key: "G", bpm: 62, part: "Verse", repeat: 3,
    bars: "C | D | Am | G | D | C | Am | G" },
  { title: "Stairway to Heaven", artist: "Led Zeppelin", style: "rock", key: "Am", bpm: 100, part: "Ending", repeat: 10,
    bars: "Am G | Fmaj7" },
  { title: "Nothing Else Matters", artist: "Metallica", style: "rock", key: "Em", bpm: 47, meter: "6/8", part: "Verse", repeat: 3,
    bars: "Em | D C | Em | D C | Em | D C | G B7 | Em" },
  { title: "Creep", artist: "Radiohead", style: "rock", key: "G", bpm: 92, repeat: 4,
    bars: "G | G | B | B | C | C | Cm | Cm" },
  { title: "Wonderwall", artist: "Oasis", style: "rock", key: "F#m", bpm: 87, part: "Verse", repeat: 10,
    bars: "F#m7 A | Esus4 B7sus4" },
  { title: "Good Riddance (Time of Your Life)", artist: "Green Day", style: "rock", key: "G", bpm: 95, part: "Verse", repeat: 2,
    bars: "G | G | Cadd9 | D | G | G | Cadd9 | D | Em | D | C | G | Em | D | C | G" },
  { title: "Chasing Cars", artist: "Snow Patrol", style: "rock", key: "A", bpm: 104, repeat: 4,
    bars: "A | A | E/G# | E/G# | D | D | A | A" },
  { title: "Take Me Home, Country Roads", artist: "John Denver", style: "pop", key: "A", bpm: 82, part: "Verse and chorus", repeat: 2,
    bars: "A | F#m | E | D A | A | F#m | E | D A | A | E | F#m | D | A | E | D | A" },
  { title: "No Woman, No Cry", artist: "Bob Marley and the Wailers", style: "pop", key: "C", bpm: 77, repeat: 10,
    bars: "C G | Am F" },
  { title: "Three Little Birds", artist: "Bob Marley and the Wailers", style: "pop", key: "A", bpm: 74, part: "Chorus and verse", repeat: 2,
    bars: "A | A | D | A | A | A | D | A | A | E | A | D | A | E | D | A" },
  { title: "One Love", artist: "Bob Marley and the Wailers", style: "pop", key: "Bb", bpm: 76, part: "Chorus", repeat: 5,
    bars: "Bb | F | Eb Bb | F Bb" },
  { title: "I’m Yours", artist: "Jason Mraz", style: "pop", key: "B", bpm: 75, repeat: 6,
    bars: "B | F# | G#m | E" },
  { title: "Hey, Soul Sister", artist: "Train", style: "pop", key: "E", bpm: 97, repeat: 8,
    bars: "E | B | C#m | A" },
  { title: "Viva la Vida", artist: "Coldplay", style: "pop", key: "Ab", bpm: 138, repeat: 8,
    bars: "Db | Eb7 | Ab | Fm" },
  { title: "Someone Like You", artist: "Adele", style: "pop", key: "A", bpm: 67, part: "Verse", repeat: 6,
    bars: "A | E/G# | F#m | D" },
  { title: "Rolling in the Deep", artist: "Adele", style: "pop", key: "Cm", bpm: 105, part: "Verse", repeat: 8,
    bars: "Cm | Gm | Bb | Gm Bb" },
  { title: "Riptide", artist: "Vance Joy", style: "pop", key: "Db", bpm: 102, repeat: 8,
    bars: "Bbm | Ab | Db | Db" },
  { title: "Counting Stars", artist: "OneRepublic", style: "pop", key: "C#m", bpm: 122, repeat: 8,
    bars: "C#m | E | B | A" },
  { title: "All of Me", artist: "John Legend", style: "pop", key: "Fm", bpm: 120, part: "Verse", repeat: 8,
    bars: "Fm | Db | Ab | Eb" },
  { title: "Stay with Me", artist: "Sam Smith", style: "pop", key: "C", bpm: 84, repeat: 10,
    bars: "Am7 F | C" },
  { title: "Thinking Out Loud", artist: "Ed Sheeran", style: "pop", key: "D", bpm: 79, part: "Verse", repeat: 10,
    bars: "D D/F# | G A" },
  { title: "Photograph", artist: "Ed Sheeran", style: "pop", key: "E", bpm: 108, part: "Verse", repeat: 4,
    bars: "E | E | C#m | C#m | B | B | A | A" },
  { title: "Perfect", artist: "Ed Sheeran", style: "pop", key: "Ab", bpm: 63, meter: "6/8", part: "Verse", repeat: 3,
    bars: "Ab | Ab | Fm | Fm | Db | Db | Eb | Eb" },
  { title: "Shape of You", artist: "Ed Sheeran", style: "pop", key: "C#m", bpm: 96, repeat: 12,
    bars: "C#m F#m | A B" },
  { title: "Despacito", artist: "Luis Fonsi", style: "pop", key: "Bm", bpm: 89, repeat: 8,
    bars: "Bm | G | D | A" },
];

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’'.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const idOf = (h: Hit) => `hit-${slug(h.title)}`;

function keyOf(h: Hit): Timeline["key"] {
  const chord = parseChord(h.key);
  if (!chord) throw new Error(`${h.title}: ${h.key} is not a key`);
  return { root: chord.root, mode: chord.quality === "min" ? "minor" : "major" };
}

function build(h: Hit): Song {
  const read = readBars(h.bars);
  if ("unknown" in read) throw new Error(`${h.title}: ${read.unknown} is not a chord`);
  return {
    id: idOf(h),
    title: h.title,
    artist: h.artist,
    source: "chart",
    timeline: timelineFromBars(read.bars, { bpm: h.bpm, beatsPerBar: h.meter ? 2 : 4, key: keyOf(h), repeat: h.repeat }),
    createdAt: 0,
    updatedAt: 0,
  };
}

export const HIT_SONGS: Song[] = HITS.map(build);

const BY_ID = new Map(HITS.map((h) => [idOf(h), h]));

export const styleOfHit = (songId: string): HitStyle | null => BY_ID.get(songId)?.style ?? null;

/** The part of the song a chart covers, such as "Chorus". */
export const partOfHit = (songId: string): string | null => BY_ID.get(songId)?.part ?? null;

export function meterOfHit(songId: string): { name: string; beats: number } | null {
  const hit = BY_ID.get(songId);
  if (!hit) return null;
  return hit.meter ? { name: hit.meter, beats: 2 } : { name: "4/4", beats: 4 };
}
