import { z } from "zod";
import { oembedAddress } from "@/features/songs/oembed-address";
import { createLimiter, visitorIp } from "@/lib/rate-limit";
import { askTitle } from "@/lib/songs/oembed";
import { readBody, refuse } from "@/lib/songs/respond";

const allowed = createLimiter(30, 10 * 60_000);
const Body = z.object({ link: z.string().max(2000) });

/** What a pasted link is called on its own site. Nothing about it is kept. */
export async function POST(request: Request) {
  if (!allowed(visitorIp(request.headers))) return refuse(429, "Too many links. Try again in a few minutes.");
  const body = await readBody(request, Body);
  const address = body && oembedAddress(body.link);
  if (!address) return refuse(400, "Not a link we can look up");
  const page = await askTitle(address);
  return page ? Response.json(page) : refuse(404, "No title found");
}
