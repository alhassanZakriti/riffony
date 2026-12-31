/** Vercel's codes for a place it can't name, and for Tor. Paddle knows neither. */
const NOT_A_COUNTRY = ["XX", "T1"];

/** The visitor's country as Vercel sees it. Null when unknown, and Paddle then goes by the visitor's address itself. */
export function visitorCountry(headers: Pick<Headers, "get">): string | null {
  const code = headers.get("x-vercel-ip-country")?.trim().toUpperCase() ?? "";
  return /^[A-Z]{2}$/.test(code) && !NOT_A_COUNTRY.includes(code) ? code : null;
}
