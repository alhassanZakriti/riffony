/** Where people land after signing in when nothing asked for a page. */
export const HOME = "/app";

const AUTH_PAGES = ["/login", "/register", "/forgot-password"];
const BASE = "http://internal.invalid";

/**
 * The page to open after signing in. Only paths on this site get through: browsers read `/\host` and
 * `//host`, with or without tabs and line breaks inside, as another site.
 */
export function safeCallback(raw: unknown): string {
  if (typeof raw !== "string" || !raw.startsWith("/") || /[\\\u0000-\u001f\u007f]/.test(raw)) return HOME;
  let url: URL;
  try {
    url = new URL(raw, BASE);
  } catch {
    return HOME;
  }
  const path = url.pathname + url.search + url.hash;
  // Checked again once resolved: `/.//host` only turns into `//host` here.
  if (url.origin !== BASE || path.startsWith("//")) return HOME;
  if (AUTH_PAGES.includes(url.pathname) || url.pathname.startsWith("/api/")) return HOME;
  return path;
}

export const authHref = (page: "/login" | "/register", callbackUrl: string) =>
  `${page}?callbackUrl=${encodeURIComponent(callbackUrl)}`;

/** Pages a new visitor taps to try something, so they lead to sign-up rather than sign-in. */
const NEW_VISITOR_PAGES = ["/tempo", "/fingers", "/notes", "/voice", "/neck-run"];

/** Where a signed-out visitor to a protected page goes, keeping the page they wanted. */
export function signedOutHref(pathname: string, search = "") {
  const isNew = NEW_VISITOR_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  return authHref(isNew ? "/register" : "/login", safeCallback(pathname + search));
}
