import type { Song } from "@/lib/chords/types";

/** Lower case, no accents, no punctuation: "Oh! Susanna" and "oh susanna" are the same song. */
export const normalize = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Songs whose title or artist has a word starting with every word typed, best first. */
export function findSongs<T extends Pick<Song, "title" | "artist">>(query: string, songs: readonly T[]): T[] {
  const wanted = normalize(query);
  if (!wanted) return [];
  const words = wanted.split(" ");
  const rank = (song: T) => {
    const title = normalize(song.title);
    if (title === wanted) return 0;
    if (title.startsWith(wanted)) return 1;
    return 2;
  };
  return songs
    .filter((s) => {
      const known = normalize(`${s.title} ${s.artist}`).split(" ");
      return words.every((w) => known.some((k) => k.startsWith(w)));
    })
    .map((song) => ({ song, rank: rank(song) }))
    .sort((a, b) => a.rank - b.rank)
    .map((r) => r.song);
}

export const songsterrSearch = (title: string) => `https://www.songsterr.com/?pattern=${encodeURIComponent(title.trim())}`;
