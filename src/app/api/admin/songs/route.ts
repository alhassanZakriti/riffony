import { auth } from "@/lib/auth/server";
import { addSong, listAll, listRequests } from "@/lib/db/library";
import { asAdmin, readBody, refuse } from "@/lib/songs/respond";
import { NewLibrarySong } from "@/lib/songs/schema";

const MAX_BYTES = 2_000_000;

export const GET = (request: Request) =>
  asAdmin(request, async () => {
    const [songs, requests] = await Promise.all([listAll(), listRequests()]);
    return Response.json({ songs, requests });
  });

/** Adds a song as a draft. */
export const POST = (request: Request) =>
  asAdmin(request, async () => {
    const song = await readBody(request, NewLibrarySong, MAX_BYTES);
    if (!song) return refuse(400, "The song is incomplete or too long");
    const { data } = await auth.getSession();
    return Response.json({ id: await addSong(song, data?.user?.id ?? "") }, { status: 201 });
  });
