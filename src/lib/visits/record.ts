import { z } from "zod";
import { sql } from "@/lib/db/client";

const OriginBody = z.object({
  source: z.string().trim().min(1).max(60),
  campaign: z.string().trim().min(1).max(60).nullable(),
  path: z.string().startsWith("/").max(120),
});
export type OriginRow = z.infer<typeof OriginBody> & { country: string | null; device: string };

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|monitor/i;

function deviceOf(agent: string) {
  if (/ipad|tablet/i.test(agent)) return "Tablet";
  return /mobi|android/i.test(agent) ? "Phone" : "Computer";
}

/** The origin sent by our own pages, with country and device added. Null for bots and anything malformed. */
export async function readOriginRequest(request: Request): Promise<OriginRow | null> {
  const agent = request.headers.get("user-agent") ?? "";
  if (!agent || BOT.test(agent)) return null;
  const from = request.headers.get("sec-fetch-site");
  if (from && from !== "same-origin") return null;

  const parsed = OriginBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return null;
  const country = request.headers.get("x-vercel-ip-country");
  return { ...parsed.data, country: country && /^[A-Z]{2}$/.test(country) ? country : null, device: deviceOf(agent) };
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
