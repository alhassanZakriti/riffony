import { z } from "zod";
import { sql } from "@/lib/db/client";
import { FUNNEL_STEPS, TRIES } from "@/lib/visits/funnel";

const OriginBody = z.object({
  source: z.string().trim().min(1).max(60),
  campaign: z.string().trim().min(1).max(60).nullable(),
  path: z.string().startsWith("/").max(120),
});
export type OriginRow = z.infer<typeof OriginBody> & { country: string | null; device: string };

const StepBody = z.object({
  step: z.enum(FUNNEL_STEPS),
  tried: z.enum(TRIES).nullable(),
  source: z.string().trim().min(1).max(60),
});
export type StepRow = z.infer<typeof StepBody> & { device: string };

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|monitor/i;

function deviceOf(agent: string) {
  if (/ipad|tablet/i.test(agent)) return "Tablet";
  return /mobi|android/i.test(agent) ? "Phone" : "Computer";
}

/** What our own pages sent, and from what device. Null for bots, other sites and anything malformed. */
async function readOwn<T>(request: Request, body: z.ZodType<T>): Promise<{ data: T; device: string } | null> {
  const agent = request.headers.get("user-agent") ?? "";
  if (!agent || BOT.test(agent)) return null;
  const from = request.headers.get("sec-fetch-site");
  if (from && from !== "same-origin") return null;

  const parsed = body.safeParse(await request.json().catch(() => null));
  return parsed.success ? { data: parsed.data, device: deviceOf(agent) } : null;
}

export async function readOriginRequest(request: Request): Promise<OriginRow | null> {
  const own = await readOwn(request, OriginBody);
  if (!own) return null;
  const country = request.headers.get("x-vercel-ip-country");
  return { ...own.data, country: country && /^[A-Z]{2}$/.test(country) ? country : null, device: own.device };
}

export async function readStepRequest(request: Request): Promise<StepRow | null> {
  const own = await readOwn(request, StepBody);
  return own && { ...own.data, device: own.device };
}

export async function saveStep(s: StepRow) {
  await sql()`
    INSERT INTO funnel_events (step, tried, source, device)
    VALUES (${s.step}, ${s.tried}, ${s.source}, ${s.device})
  `;
}

export async function saveVisit(o: OriginRow) {
  await sql()`
    INSERT INTO visits (source, campaign, landing_path, country, device)
    VALUES (${o.source}, ${o.campaign}, ${o.path}, ${o.country}, ${o.device})
  `;
}

/** The first answer wins, so a later sign-in can't rewrite it. */
export async function saveSignupSource(userId: string, o: OriginRow) {
  await sql()`
    INSERT INTO signup_sources (user_id, source, campaign, landing_path, country, device)
    VALUES (${userId}, ${o.source}, ${o.campaign}, ${o.path}, ${o.country}, ${o.device})
    ON CONFLICT (user_id) DO NOTHING
  `;
}
