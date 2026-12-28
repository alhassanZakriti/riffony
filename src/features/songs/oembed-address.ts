import { readLink } from "./links";

/*
 * The public address (oEmbed) at which a site says what one of its own pages is called. Only four sites,
 * and only addresses put together here from a song's id: what a visitor pasted is never fetched.
 */

const oembed = (endpoint: string, page: string) => `${endpoint}?${new URLSearchParams({ format: "json", url: page })}`;

/** Where to ask about a link, or null for a site that isn't asked. */
export function oembedAddress(link: string): string | null {
  const song = readLink(link);
  if (!song) return null;
  const { embed, key, href } = song;
  if (embed?.site === "youtube") return oembed("https://www.youtube.com/oembed", `https://www.youtube.com/watch?v=${embed.id}`);
  if (embed?.site === "tiktok") return oembed("https://www.tiktok.com/oembed", `https://www.tiktok.com/@/video/${embed.id}`);
  const track = /^spotify:track:(\w+)$/.exec(key)?.[1];
  if (track) return oembed("https://open.spotify.com/oembed", `https://open.spotify.com/track/${track}`);
  const { hostname, pathname } = new URL(href);
  const sound = /^(?:www\.|m\.)?soundcloud\.com$/.test(hostname) && /^\/([\w-]+)\/([\w-]+)\/?$/.exec(pathname);
  if (sound && sound[2] !== "sets") return oembed("https://soundcloud.com/oembed", `https://soundcloud.com/${sound[1]}/${sound[2]}`);
  return null;
}
