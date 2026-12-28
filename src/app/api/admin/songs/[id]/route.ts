import { changeSong, deleteSong, getLibrarySong } from "@/lib/db/library";
import { asAdmin, readBody, refuse } from "@/lib/songs/respond";
import { LibrarySongChange } from "@/lib/songs/schema";

type Context = { params: Promise<{ id: string }> };

const MAX_BYTES = 2_000_000;
const done = (found: boolean) => (found ? new Response(null, { status: 204 }) : refuse(404, "Not found"));

export const GET = (request: Request, { params }: Context) =>
  asAdmin(request, async () => {
    const song = await getLibrarySong((await params).id, true);
    return song ? Response.json(song) : refuse(404, "Not found");
  });

export const PATCH = (request: Request, { params }: Context) =>
  asAdmin(request, async () => {
    const change = await readBody(request, LibrarySongChange, MAX_BYTES);
    if (!change) return refuse(400, "The change is incomplete or not allowed");
    return done(await changeSong((await params).id, change));
  });

export const DELETE = (request: Request, { params }: Context) =>
  asAdmin(request, async () => done(await deleteSong((await params).id)));
