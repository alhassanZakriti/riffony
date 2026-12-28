import type { z } from "zod";
import { isAdmin } from "@/lib/auth/admin";
import { isMissingTable } from "@/lib/db/library";

export const refuse = (status: number, error: string) => Response.json({ error }, { status });

const fromElsewhere = (request: Request) => {
  const from = request.headers.get("sec-fetch-site");
  return !!from && from !== "same-origin" && from !== "none";
};

/** A small JSON body in the right shape, or null. Other sites' pages are turned away. */
export async function readBody<T>(request: Request, body: z.ZodType<T>, maxBytes = 4000): Promise<T | null> {
  if (fromElsewhere(request) || Number(request.headers.get("content-length")) > maxBytes) return null;
  const text = await request.text();
  if (text.length > maxBytes) return null;
  try {
    const parsed = body.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Runs something that needs the library. Null when its tables don't exist yet or the database can't be reached. */
export async function fromLibrary<T>(work: () => Promise<T>): Promise<{ value: T } | null> {
  try {
    return { value: await work() };
  } catch (error) {
    if (!isMissingTable(error)) console.error("[songs] The library did not answer", error instanceof Error ? error.message : error);
    return null;
  }
}

export const NO_LIBRARY = "The song library can’t be reached. Its tables may not exist yet.";

/** Every admin route goes through here. To anyone else it looks like an address that doesn't exist. */
export async function asAdmin(request: Request, work: () => Promise<Response>): Promise<Response> {
  if (!(await isAdmin()) || fromElsewhere(request)) return refuse(404, "Not found");
  return (await fromLibrary(work))?.value ?? refuse(503, NO_LIBRARY);
}
