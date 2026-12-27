import { auth } from "@/lib/auth/server";
import { ensureUserProfile } from "@/lib/db/user-data";
import { readOriginRequest, saveSignupSource } from "@/lib/visits/record";

/** Older accounts signed up before this visit, so the visit says nothing about where they came from. */
const NEW_FOR_MS = 24 * 60 * 60_000;

export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  const user = session?.user;
  if (!user?.id) return new Response(null, { status: 401 });

  try {
    const isNew = Date.now() - new Date(user.createdAt).getTime() < NEW_FOR_MS;
    const origin = isNew ? await readOriginRequest(request) : null;
    if (origin) {
      await ensureUserProfile({ userId: user.id, email: user.email, displayName: user.name || "" });
      await saveSignupSource(user.id, origin);
    }
  } catch (error) {
    console.error("[visits] Could not save a sign-up source", error instanceof Error ? error.message : error);
    return new Response(null, { status: 500 });
  }
  return new Response(null, { status: 204 });
}
