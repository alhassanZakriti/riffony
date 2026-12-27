import { NextResponse, type NextRequest } from "next/server";
import { signedOutHref } from "@/lib/auth/callback";
import { auth } from "@/lib/auth/server";
import { isPrivatePage } from "@/lib/seo/pages";

const LOGIN = "/login";

/** Keeps the session fresh, finishes Google sign-ins, and turns signed-out requests away. */
const guard = auth.middleware({
  loginUrl: LOGIN,
  // Any other API needs an account.
  publicRoutes: ["/api/daily-puzzle", "/api/visits", "/api/funnel"],
});

export default async function proxy(request: NextRequest) {
  const response = await guard(request);
  const { pathname, search, searchParams } = request.nextUrl;
  const to = response.headers.get("location");
  const turnedAway = to && new URL(to, request.url).pathname === LOGIN;
  if (!turnedAway || pathname.startsWith("/api/")) return response;

  // Everything else is open, which lets an address that doesn't exist answer "not found".
  if (!isPrivatePage(pathname)) return NextResponse.next();
  // A failed Google sign-in comes back with an error, which the sign-in page explains.
  if (searchParams.has("error")) return response;
  // The guard decides who gets in; this only adds where they were going.
  response.headers.set("location", new URL(signedOutHref(pathname, search), request.url).toString());
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|robots.txt|sitemap.xml|manifest.webmanifest|brand/|models/).*)",
  ],
};
