import type { Song } from "@/lib/chords/types";
import { normalize } from "./search";
import type { Guess } from "./titles";

type Named = Pick<Song, "title" | "artist" | "source">;

/** A title to compare by: no brackets, no "The" in front. */
export const titleKey = (title: string) => normalize(title.replace(/\s*[([][^)\]]*[)\]]/g, "") || title).replace(/^the (?=\S)/, "");

/** `part` as whole words somewhere in `text`. */
const says = (text: string, part: string) => !!part && ` ${text} `.includes(` ${part} `);

/** "chuck berry" and "chuckberry" are one artist, and so is "bill haley and his comets" for "bill haley". */
function sameArtist(a: string, b: string) {
  const [x, y] = [a, b].map((n) => normalize(n).replace(/^the /, ""));
  return says(x, y) || says(y, x) || x.replaceAll(" ", "") === y.replaceAll(" ", "");
}

export interface Match<T> {
  /** The one song it surely is. */
  sure: T | null;
  /** Songs it may be, best first, with `sure` among them. */
  maybe: T[];
}

/**
 * Finds a song from what its page is called. Sure only when the title is the same and nothing speaks against
 * the artist: another artist's name means another song, or a version with other chords.
 */
export function matchSongs<T extends Named>(guess: Guess, songs: readonly T[]): Match<T> {
  const title = titleKey(guess.title);
  const whole = normalize(`${guess.artist} ${guess.title}`);
  if (!title) return { sure: null, maybe: [] };

  const ranked = songs
    .map((song) => {
      const name = titleKey(song.title);
      // A starter's second line says where the song is from, and an own song may have no artist.
      const artist = song.source === "starter" ? "" : song.artist;
      const artistFits = !!artist && (sameArtist(artist, guess.artist || "-") || says(whole, normalize(artist).replace(/^the /, "")));
      const swapped = !!artist && name === titleKey(guess.artist) && sameArtist(artist, guess.title);
      const same = name === title;
      if (swapped || (same && artistFits)) return { song, rank: 0 };
      if (same && (!artist || !guess.artist)) return { song, rank: 1 };
      if (says(whole, name) && artistFits) return { song, rank: 2 };
      if (same) return { song, rank: 3 };
      // A short title inside a longer one is mostly chance.
      if (says(whole, name) && name.includes(" ")) return { song, rank: 4 };
      return null;
    })
    .filter((r) => r !== null)
    .sort((a, b) => a.rank - b.rank);

  const best = ranked.filter((r) => r.rank === ranked[0].rank);
  const sure = best.length === 1 && best[0].rank <= 1 ? best[0].song : null;
  return { sure, maybe: ranked.map((r) => r.song).slice(0, 6) };
}
