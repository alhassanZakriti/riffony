import { z } from "zod";
import { normalize } from "@/features/songs/search";
import { listPublished } from "@/lib/db/library";
import { fromLibrary, refuse } from "@/lib/songs/respond";

const Query = z.object({
  q: z.string().max(200).default(""),
  within: z.string().max(500).optional(),
  link: z.string().max(300).optional(),
  page: z.coerce.number().int().min(0).max(500).default(0),
});

/** Published songs, a page at a time. Without a library there are none, and the page still has its own songs. */
export async function GET(request: Request) {
  const query = Query.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!query.success) return refuse(400, "Invalid search");
  const { q, within, link, page } = query.data;
  const words = normalize(q).split(" ").filter(Boolean).slice(0, 12);
  const found = await fromLibrary(() =>
    listPublished({ words, within: within === undefined ? null : normalize(within), link: link ?? null, page }),
  );
  return Response.json(found?.value ?? { songs: [], more: false }, {
    headers: { "cache-control": found ? "public, s-maxage=60, stale-while-revalidate=600" : "no-store" },
  });
}
