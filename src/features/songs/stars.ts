/** The speeds a song is played through at, each worth a star. */
export const STAR_SPEEDS = [0.5, 0.75, 1] as const;

export interface SongStars {
  title: string;
  /** Speeds played from start to end. */
  done: number[];
  /** When the last star was earned. */
  at: string;
}
export type StarMap = Record<string, SongStars>;

export const starsOf = (stars: StarMap, songId: string) => stars[songId]?.done.length ?? 0;

/** The slowest speed still without a star, or null once a song has them all. */
export const nextSpeed = (stars: StarMap, songId: string) =>
  STAR_SPEEDS.find((s) => !stars[songId]?.done.includes(s)) ?? null;

/** Unchanged when the speed already has its star. */
export function withStar(stars: StarMap, song: { id: string; title: string }, speed: number, at: string): StarMap {
  const done = stars[song.id]?.done ?? [];
  if (done.includes(speed) || !(STAR_SPEEDS as readonly number[]).includes(speed)) return stars;
  return { ...stars, [song.id]: { title: song.title, done: [...done, speed].sort((a, b) => a - b), at } };
}

/** Stars are only ever earned, so two copies are joined and none is lost. */
export function joinStars(a: StarMap = {}, b: StarMap = {}): StarMap {
  const all = { ...a };
  for (const [id, theirs] of Object.entries(b)) {
    const mine = all[id];
    all[id] = mine
      ? {
          title: mine.title,
          done: [...new Set([...mine.done, ...theirs.done])].sort((x, y) => x - y),
          at: mine.at > theirs.at ? mine.at : theirs.at,
        }
      : theirs;
  }
  return all;
}

/** The song played last that still has a star to earn. */
export function unfinishedSong(stars: StarMap) {
  const open = Object.entries(stars).filter(([id]) => nextSpeed(stars, id) !== null);
  open.sort(([, a], [, b]) => b.at.localeCompare(a.at));
  return open[0] ? { id: open[0][0], ...open[0][1], next: nextSpeed(stars, open[0][0])! } : null;
}

/** In the address of a song: the stars to add when it opens, as percentages. */
export const STARS_PARAM = "stars";

/** The song's address with its stars in it, so they survive a change of browser on the way to an account. */
export function hrefWithStars(stars: StarMap, songId: string) {
  const done = (stars[songId]?.done ?? []).map((s) => s * 100).join("-");
  return `/songs?song=${encodeURIComponent(songId)}${done && `&${STARS_PARAM}=${done}`}`;
}

export const speedsIn = (param: string | null) =>
  STAR_SPEEDS.filter((s) => param?.split("-").includes(String(s * 100)));
