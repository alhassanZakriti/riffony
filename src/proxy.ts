import { NextResponse, type NextRequest } from "next/server";
import { signedOutHref } from "@/lib/auth/callback";
import { auth } from "@/lib/auth/server";
import { isPrivatePage, isSkillPage, LEARN } from "@/lib/seo/pages";

const LOGIN = "/login";

/** Keeps the session fresh, finishes Google sign-ins, and turns signed-out requests away. */
const guard = auth.middleware({
  loginUrl: LOGIN,
  // Any other API needs an account.
  publicRoutes: ["/api/daily-puzzle", "/api/visits", "/api/funnel", "/api/songs", "/api/paddle"],
});

export default async function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;
  // These pages have one address each, the short one.
  if (pathname.startsWith(`${LEARN}/`) && isSkillPage(pathname.slice(LEARN.length)))
    return NextResponse.redirect(new URL(pathname.slice(LEARN.length) + search, request.url), 308);

  const response = await guard(request);
  const to = response.headers.get("location");
  const turnedAway = to && new URL(to, request.url).pathname === LOGIN;
  if (!turnedAway || pathname.startsWith("/api/")) return response;

  // A failed Google sign-in comes back with an error, which the sign-in page explains.
  const failedSignIn = searchParams.has("error");
  if (isSkillPage(pathname))
    return failedSignIn ? response : NextResponse.rewrite(new URL(LEARN + pathname + search, request.url));
  // Everything else is open, which lets an address that doesn't exist answer "not found".
  if (!isPrivatePage(pathname)) return NextResponse.next();
  if (failedSignIn) return response;
  // The guard decides who gets in; this only adds where they were going.
  response.headers.set("location", new URL(signedOutHref(pathname, search), request.url).toString());
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|robots.txt|sitemap.xml|manifest.webmanifest|brand/|share/|models/).*)",
  ],
};
