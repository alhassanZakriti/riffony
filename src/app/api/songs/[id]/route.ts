import { getLibrarySong } from "@/lib/db/library";
import { fromLibrary, NO_LIBRARY, refuse } from "@/lib/songs/respond";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const found = await fromLibrary(() => getLibrarySong(id));
  if (!found) return refuse(503, NO_LIBRARY);
  if (!found.value) return refuse(404, "Not found");
  return Response.json(found.value, { headers: { "cache-control": "public, s-maxage=60, stale-while-revalidate=600" } });
}
