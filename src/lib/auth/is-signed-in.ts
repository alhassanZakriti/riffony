import { unstable_rethrow } from "next/navigation";
import { auth } from "@/lib/auth/server";

/**
 * For the sign-in and sign-up pages, which must still show their form when the session can't be read:
 * the auth service may be down, and in development Next.js throws from cookies() when it redraws a
 * page after a form was submitted before its JavaScript loaded.
 */
export async function isSignedIn(): Promise<boolean> {
  try {
    const { data } = await auth.getSession();
    return Boolean(data?.user);
  } catch (error) {
    unstable_rethrow(error);
    return false;
  }
}
