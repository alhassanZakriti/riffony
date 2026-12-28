import { songSearchText } from "@/features/songs/library-text";
import { requestSong } from "@/lib/db/library";
import { createLimiter, visitorIp } from "@/lib/rate-limit";
import { fromLibrary, NO_LIBRARY, readBody, refuse } from "@/lib/songs/respond";
import { SongRequest } from "@/lib/songs/schema";

const allowed = createLimiter(10, 10 * 60_000);
/** Asking twice for one song is still one person asking. Only kept in memory, and only until this is full. */
const asked = new Set<string>();
const MOST_ASKED = 5000;

export async function POST(request: Request) {
  const visitor = visitorIp(request.headers);
  if (!allowed(visitor)) return refuse(429, "That’s a lot of songs at once. Try again in a few minutes.");
  const song = await readBody(request, SongRequest);
  if (!song) return refuse(400, "Invalid request");
  const key = `${visitor} ${songSearchText(song.title, song.artist)}`;
  if (!asked.has(key)) {
    if (!(await fromLibrary(() => requestSong(song)))) return refuse(503, NO_LIBRARY);
    if (asked.size >= MOST_ASKED) asked.clear();
    asked.add(key);
  }
  return new Response(null, { status: 204 });
}
