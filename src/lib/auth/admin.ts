import { cache } from "react";
import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/lib/auth/server";
import { sql } from "@/lib/db/client";

/**
 * Asks the database every time, so removing someone takes effect at once. Goes by account id: an
 * email address could be claimed by whoever signs up with it first. Any failure means no.
 */
export const isAdmin = cache(async (): Promise<boolean> => {
  // Never answered ahead of time, while a page is only being prefetched.
  await connection();
  try {
    const { data } = await auth.getSession();
    if (!data?.user?.id) return false;
    const rows = await sql()`SELECT 1 FROM admins WHERE user_id = ${data.user.id}`;
    return rows.length > 0;
  } catch (error) {
    unstable_rethrow(error);
    console.error("[admin] Could not check access", error instanceof Error ? error.message : error);
    return false;
  }
});
