import type { Song, Timeline } from "@/lib/chords/types";
import type { AdminSongSummary, LibrarySongChange, RequestRow } from "@/lib/songs/schema";

export interface Library {
  songs: AdminSongSummary[];
  requests: RequestRow[];
}

export interface NewSong {
  title: string;
  artist: string;
  links?: string[];
  meter?: string | null;
  timeline: Timeline;
}

async function call(path: string, method: string, body?: unknown): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`/api/admin/songs${path}`, {
      method,
      ...(body !== undefined && { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
    });
  } catch {
    throw new Error("The server can’t be reached. Check your connection.");
  }
  if (response.ok) return response;
  const { error } = (await response.json().catch(() => ({}))) as { error?: string };
  throw new Error(error ?? "Something went wrong. Please try again.");
}

const at = (id: string) => `/${encodeURIComponent(id)}`;

/** Every call throws an Error whose message can be shown as it is. */
export const libraryApi = {
  load: async () => (await call("", "GET")).json() as Promise<Library>,
  open: async (id: string) => (await call(at(id), "GET")).json() as Promise<Song>,
  add: async (song: NewSong) => ((await (await call("", "POST", song)).json()) as { id: string }).id,
  change: async (id: string, change: LibrarySongChange) => void (await call(at(id), "PATCH", change)),
  remove: async (id: string) => void (await call(at(id), "DELETE")),
  dropRequest: async (key: string) => void (await call("/requests", "DELETE", { key })),
};

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong. Please try again.");
