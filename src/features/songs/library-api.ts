import type { Song } from "@/lib/chords/types";
import type { PageTitle } from "@/lib/songs/oembed";
import type { SongSummary } from "@/lib/songs/schema";
import type { ListedSong } from "./catalog";

/** Every call here may fail: offline, or before the library exists. The page works without it. */

interface Page {
  songs: ListedSong[];
  more: boolean;
}

const EMPTY: Page = { songs: [], more: false };

export async function searchLibrary(
  search: { q?: string; within?: string; link?: string; page?: number },
  signal?: AbortSignal,
): Promise<Page> {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(search)) if (value !== undefined) params.set(name, String(value));
  try {
    const response = await fetch(`/api/songs?${params}`, { signal });
    if (!response.ok) return EMPTY;
    const { songs, more } = (await response.json()) as { songs: SongSummary[]; more: boolean };
    return { songs: songs.map((s) => ({ ...s, source: "library" })), more };
  } catch {
    return EMPTY;
  }
}

/** The song, "missing" if there is none, or "failed" if we couldn't ask. */
export async function openLibrarySong(id: string, signal?: AbortSignal): Promise<Song | "missing" | "failed"> {
  try {
    const response = await fetch(`/api/songs/${encodeURIComponent(id)}`, { signal });
    if (response.ok) return (await response.json()) as Song;
    return response.status === 404 ? "missing" : "failed";
  } catch {
    return "failed";
  }
}

const post = (path: string, body: unknown, signal?: AbortSignal) =>
  fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal });

/** What a link's own site calls it. */
export async function lookUpTitle(link: string, signal?: AbortSignal): Promise<PageTitle | null> {
  try {
    const response = await post("/api/songs/title", { link }, signal);
    return response.ok ? ((await response.json()) as PageTitle) : null;
  } catch {
    return null;
  }
}

/** Null once the request is counted, otherwise what to tell the visitor. */
export async function sendRequest(title: string, artist: string): Promise<string | null> {
  try {
    const response = await post("/api/songs/requests", { title, artist });
    if (response.ok) return null;
    if (response.status === 429) return "That’s a lot of songs at once. Try again in a few minutes.";
  } catch {
    // Told below.
  }
  return "Your request could not be sent. Try again later, or add the song yourself.";
}
