import { createLimiter, visitorIp } from "@/lib/rate-limit";
import { readStepRequest, saveStep } from "@/lib/visits/record";

const allowed = createLimiter(30, 10 * 60_000);
const done = () => new Response(null, { status: 204 });

/** Counts a step towards an account. Always answers the same way, like the visit count. */
export async function POST(request: Request) {
  if (!allowed(visitorIp(request.headers))) return done();
  try {
    const step = await readStepRequest(request);
    if (step) await saveStep(step);
  } catch (error) {
    console.error("[funnel] Could not count a step", error instanceof Error ? error.message : error);
  }
  return done();
}
