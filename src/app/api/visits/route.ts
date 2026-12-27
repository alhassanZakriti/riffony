import { createLimiter, visitorIp } from "@/lib/rate-limit";
import { readOriginRequest, saveVisit } from "@/lib/visits/record";

const allowed = createLimiter(20, 10 * 60_000);
const done = () => new Response(null, { status: 204 });

/** Counts a visit. Always answers the same way: counting must never get in a visitor's way. */
export async function POST(request: Request) {
  if (!allowed(visitorIp(request.headers))) return done();
  try {
    const origin = await readOriginRequest(request);
    if (origin) await saveVisit(origin);
  } catch (error) {
    console.error("[visits] Could not count a visit", error instanceof Error ? error.message : error);
  }
  return done();
}
