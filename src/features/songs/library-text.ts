import { readLink } from "./links";
import { titleKey } from "./match";
import { normalize } from "./search";

/** What a song is looked up by: its title without brackets or "The", then its artist. */
export const songSearchText = (title: string, artist: string) => `${titleKey(title)} ${normalize(artist)}`.trim();

export const linkKeys = (links: readonly string[]) => [...new Set(links.flatMap((l) => readLink(l)?.key ?? []))];

/** A title as it is written in an address. */
export const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’'.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
