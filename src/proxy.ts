import type { NextRequest } from "next/server";
import { signedOutHref } from "@/lib/auth/callback";
import { auth } from "@/lib/auth/server";

const LOGIN = "/login";

const guard = auth.middleware({
  loginUrl: LOGIN,
  publicRoutes: [
    "/",
    "/daily-puzzle",
    "/tuner",
    // Shows a five-question try to people who are signed out.
    "/fretboard",
    "/pricing",
    "/contact",
    "/privacy",
    "/terms",
    "/login",
    "/register",
    "/forgot-password",
    "/api/daily-puzzle",
    "/api/visits",
    "/api/funnel",
  ],
});

/** The guard decides who gets in; this only adds where they were going when it turns them away. */
export default async function proxy(request: NextRequest) {
  const response = await guard(request);
  const { pathname, search, searchParams } = request.nextUrl;
  const to = response.headers.get("location");
  if (!to || pathname.startsWith("/api/") || new URL(to, request.url).pathname !== LOGIN) return response;
  // A failed Google sign-in comes back with an error, which the sign-in page explains.
  if (searchParams.has("error")) return response;
  response.headers.set("location", new URL(signedOutHref(pathname, search), request.url).toString());
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|brand/|models/).*)"],
};
