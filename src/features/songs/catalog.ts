import { needsBarre } from "@/lib/chords/theory";
import type { Chord, Song, SongSource, Timeline } from "@/lib/chords/types";
import { HIT_SONGS, meterOfHit, styleOfHit } from "./hits";
import { songSearchText } from "./library-text";
import { meterOf, STARTER_SONGS } from "./starters";
import { chordsUsed } from "./timeline";

/** What a list needs to know about a song, wherever it is kept. */
export interface ListedSong {
  id: string;
  title: string;
  artist: string;
  source: SongSource;
  /** Most played first. */
  chords: Chord[];
  key: Timeline["key"];
  checked?: boolean;
}

/** Songs everyone has, as opposed to someone's own. */
export const isShared = ({ source }: Pick<Song, "source">) => source === "starter" || source === "chart" || source === "library";

/** Shared chords that no musician has looked at yet. */
export const isUnchecked = (song: Pick<Song, "source" | "checked">) => isShared(song) && !song.checked;

export function meterOfSong(song: Song): { name: string; beats: number } | null {
  if (!song.meter) return meterOfHit(song.id) ?? meterOf(song.id);
  // 6/8 is counted in two.
  return { name: song.meter, beats: song.meter === "6/8" ? 2 : Number.parseInt(song.meter, 10) };
}

export const listed = (song: Song): ListedSong => ({
  id: song.id,
  title: song.title,
  artist: song.artist,
  source: song.source,
  chords: chordsUsed(song.timeline),
  key: song.timeline.key,
  checked: song.checked,
});

export const HITS_LISTED = HIT_SONGS.map(listed);
export const STARTERS_LISTED = STARTER_SONGS.map(listed);

/** The songs taught in Riffony's own videos, newest first, so a visitor who comes from one finds it at once. */
const IN_VIDEOS = [
  "starter-canon-in-d",
  "hit-creep",
  "hit-knockin-on-heavens-door",
  "hit-wish-you-were-here",
  "hit-nothing-else-matters",
  "hit-stairway-to-heaven",
  "hit-zombie",
  "hit-let-it-be",
];
export const VIDEO_SONGS_LISTED = IN_VIDEOS.flatMap((id) => [...HITS_LISTED, ...STARTERS_LISTED].find((s) => s.id === id) ?? []);

const nameOf = (song: ListedSong) => songSearchText(song.title, song.source === "starter" ? "" : song.artist);

/** Joins lists into one. A song that is in several is taken from the first. */
export function joinLists(...lists: ListedSong[][]): ListedSong[] {
  const seen = new Set<string>();
  return lists.flat().filter((song) => {
    if (seen.has(song.id) || seen.has(nameOf(song))) return false;
    seen.add(song.id).add(nameOf(song));
    return true;
  });
}

/** The hits in their own order, each from the library where it has been published there, then the rest of the library. */
export function popularSongs(library: ListedSong[]): ListedSong[] {
  const published = new Map(library.map((s) => [nameOf(s), s]));
  return joinLists(HITS_LISTED.map((hit) => published.get(nameOf(hit)) ?? hit), library);
}

export type Filter = "all" | "easy" | "rock-and-roll";

const ROCK_AND_ROLL = new Set(HITS_LISTED.filter((s) => styleOfHit(s.id) === "rock-and-roll").map(nameOf));

export function keepOnly(filter: Filter, songs: ListedSong[]): ListedSong[] {
  if (filter === "easy") return songs.filter((s) => s.chords.length > 0 && !s.chords.some(needsBarre));
  if (filter === "rock-and-roll") return songs.filter((s) => ROCK_AND_ROLL.has(nameOf(s)));
  return songs;
}
