import type { Song } from "@/lib/chords/types";

/** A video that its own site lets other pages play. */
export interface Embed {
  site: "youtube" | "tiktok";
  id: string;
}

export interface SongLink {
  /** Tidied, without anything that only tracks who shared it. */
  href: string;
  /** Where it leads, as people call it. */
  site: string;
  /** The same for every way of writing a link to the same song. */
  key: string;
  embed: Embed | null;
  /** The address of an audio file rather than a page. */
  isAudio: boolean;
}

const SITES: Record<string, string> = {
  "youtube.com": "YouTube",
  "youtu.be": "YouTube",
  "youtube-nocookie.com": "YouTube",
  "tiktok.com": "TikTok",
  "instagram.com": "Instagram",
  "soundcloud.com": "SoundCloud",
  "spotify.com": "Spotify",
  "music.apple.com": "Apple Music",
  "facebook.com": "Facebook",
  "vimeo.com": "Vimeo",
  "deezer.com": "Deezer",
  "bandcamp.com": "Bandcamp",
  "dailymotion.com": "Dailymotion",
};

const AUDIO = /\.(?:mp3|wav|m4a|ogg|flac)$/i;
const TRACKING = /^(?:utm_.*|fbclid|gclid|mc_.*|igshid?|si|feature|ref|ref_src|is_from_webapp|sender_device|share_.*|_[rt])$/i;

/** "m.youtube.com" belongs to "youtube.com"; "notyoutube.com" does not. */
const belongsTo = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

function youtubeId(host: string, url: URL): string | null {
  const parts = url.pathname.split("/").filter(Boolean);
  const id = host === "youtu.be" ? parts[0] : /^(?:shorts|embed|live|v)$/.test(parts[0] ?? "") ? parts[1] : url.searchParams.get("v");
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

/** Reads a web address. Anything but http and https is turned away. */
export function readLink(address: string): SongLink | null {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  // A name before the site's own is only ever there to mislead.
  url.username = url.password = "";

  const host = url.hostname.replace(/^www\./, "");
  const domain = Object.keys(SITES).find((d) => belongsTo(host, d));
  const site = domain ? SITES[domain] : host;
  const known = (href: string, key: string, embed: Embed | null = null): SongLink => ({ href, site, key, embed, isAudio: false });

  if (site === "YouTube") {
    const id = youtubeId(host, url);
    if (id) return known(`https://www.youtube.com/watch?v=${id}`, `youtube:${id}`, { site: "youtube", id });
  }
  if (site === "TikTok") {
    const [, user, id] = /^(?:\/(@[^/]+))?\/(?:video|v|embed(?:\/v2)?|player\/v1)\/(\d+)/.exec(url.pathname) ?? [];
    if (id) return known(`https://www.tiktok.com/${user ?? "@"}/video/${id}`, `tiktok:${id}`, { site: "tiktok", id });
  }
  if (site === "Instagram") {
    const [, id] = /\/(?:p|reels?|tv)\/([\w-]+)/.exec(url.pathname) ?? [];
    if (id) return known(`https://www.instagram.com/reel/${id}/`, `instagram:${id}`);
  }
  if (site === "Spotify") {
    const [, kind, id] = /\/(track|album|playlist|episode)\/(\w+)/.exec(url.pathname) ?? [];
    if (id) return known(`https://open.spotify.com/${kind}/${id}`, `spotify:${kind}:${id}`);
  }

  for (const name of [...url.searchParams.keys()]) if (TRACKING.test(name)) url.searchParams.delete(name);
  if (site === "TikTok" || site === "SoundCloud") url.search = "";
  const params = new URLSearchParams(url.search);
  params.sort();
  return {
    href: url.href,
    site,
    key: `${host}${url.pathname.replace(/\/$/, "")}?${params}${url.hash}`,
    embed: null,
    isAudio: AUDIO.test(url.pathname),
  };
}

/**
 * The first web link in what was typed. Phones often share a link with words around it, and people
 * leave out the https. Any other kind of address is treated as a song name.
 */
export function findLink(text: string): SongLink | null {
  const written = /https?:\/\/\S+/i.exec(text)?.[0];
  if (written) return readLink(written);
  const bare = text.trim();
  return /^(?:[\w-]+\.)+[a-z]{2,}\/\S*$/i.test(bare) ? readLink(`https://${bare}`) : null;
}

export const linkOf = (song: Song): SongLink | null => (typeof song.link === "string" ? readLink(song.link) : null);

/** The song saved for a link, however either of them was written. */
export const songForLink = (link: SongLink, songs: readonly Song[]): Song | null =>
  songs.find((s) => linkOf(s)?.key === link.key) ?? null;
