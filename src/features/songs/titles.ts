/** What a video or track is called on its own site, sorted into the song and who plays it. */
export interface Guess {
  title: string;
  /** Empty when the site doesn't say, or says who posted it rather than who plays it. */
  artist: string;
}

/** Words that describe the upload and not the song. */
const NOISE =
  "official|video|audio|lyrics?|visuali[sz]er|remaster(?:ed)?|hd|hq|uhd|4k|8k|1080p|720p|explicit|clip|music video|mv|m/v|mono|stereo|single version|album version|high quality|with lyrics|full song|karaoke|vevo";
const YEAR = String.raw`(?:19|20)\d\d`;

const NOISY_BRACKETS = new RegExp(String.raw`\s*[([{][^)\]}]*\b(?:${NOISE})\b[^)\]}]*[)\]}]`, "gi");
const YEAR_BRACKETS = new RegExp(String.raw`\s*[([{]\s*${YEAR}\s*[)\]}]`, "g");
const FEATURING = /\s*[([]\s*(?:ft|feat|featuring|with)\b\.?[^)\]]*[)\]]|\s+(?:ft|feat|featuring)\b\.?\s.*$/gi;
/** "- Remastered 2011", "- 2009 Remaster", "| Official Video", at the end. */
const NOISY_ENDING = new RegExp(
  String.raw`\s*(?:[-–|/•]+\s*)?(?:${YEAR}\s+)?\b(?:${NOISE})(?:\s+(?:${NOISE}|version|${YEAR}))*\s*$`,
  "i",
);

const tidy = (text: string) =>
  text
    .replace(/\s+/g, " ")
    .replace(/^[\s\-–—|:,"“”]+|[\s\-–—|:,"“”]+$/g, "")
    .trim();

function strip(text: string): string {
  let clean = text
    .replace(/[#@][\p{L}\p{N}_.]+/gu, " ")
    .replace(/\p{Extended_Pictographic}|\u200d|\ufe0f/gu, " ")
    .replace(NOISY_BRACKETS, " ")
    .replace(YEAR_BRACKETS, " ")
    .replace(FEATURING, " ");
  // One ending at a time: "Official Video | HD" has two. A song called "Video" keeps its name.
  for (let next = tidy(clean.replace(NOISY_ENDING, "")); next && next !== clean; next = tidy(clean.replace(NOISY_ENDING, "")))
    clean = next;
  return tidy(clean);
}

/** A channel name as an artist: "ChuckBerryVEVO", "Chuck Berry - Topic". */
export const artistFromChannel = (channel: string) =>
  tidy(
    channel
      .replace(/\s+-\s+Topic$/i, "")
      .replace(/VEVO$/i, "")
      .replace(/\bofficial(?:\s+(?:channel|music))?\b/gi, "")
      // "ChuckBerry" is how these channels write "Chuck Berry".
      .replace(/^\S+$/, (word) => word.replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2")),
  );

/** Reads "Artist - Song", "Artist “Song”" or "Song by Artist". `channel` helps where the title names no one. */
export function readTitle(raw: string, channel = ""): Guess {
  // The part after a bar is almost always the channel's own words.
  const [main] = raw.split(/\s[|•]\s|\s\/\/\s/);
  const title = strip(main) || tidy(raw);
  const quoted = /^(.+?)\s*[-:]?\s*["“”]([^"“”]+)["“”]$/.exec(`${title}${/["“][^"“”]*$/.test(title) ? "”" : ""}`);
  if (quoted) return { title: tidy(quoted[2]), artist: tidy(quoted[1]) };
  const [first, ...rest] = title.split(/\s+[-–—]\s+/);
  if (rest.length) return { title: tidy(rest.join(" - ")), artist: tidy(first) };
  const by = /^(.+)\s+by\s+(.+)$/i.exec(title);
  if (by && !channel) return { title: tidy(by[1]), artist: tidy(by[2]) };
  return { title, artist: artistFromChannel(channel) };
}
