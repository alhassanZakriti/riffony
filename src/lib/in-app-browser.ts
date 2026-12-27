/** Stands in for the name of an app we don't recognise. */
export const UNNAMED_APP = "this app";

const APPS: [RegExp, string][] = [
  [/Instagram/i, "Instagram"],
  [/FBAN|FBAV|FB_IAB|Messenger/i, "Facebook"],
  [/musical_ly|BytedanceWebview|TikTok/i, "TikTok"],
  [/Snapchat/i, "Snapchat"],
  [/LinkedInApp/i, "LinkedIn"],
  [/Pinterest\//i, "Pinterest"],
  [/\bLine\//i, "LINE"],
];

/**
 * The app whose built-in browser this is, or null in a normal browser. Google refuses to sign people
 * in inside these ("disallowed_useragent"), and they say where a visitor came from.
 */
export function inAppBrowser(agent: string): string | null {
  const app = APPS.find(([pattern]) => pattern.test(agent))?.[1];
  // Android marks every other built-in browser with "wv".
  return app ?? (/Android.*; wv\)/.test(agent) ? UNNAMED_APP : null);
}

/** This page's address for another browser, still saying where the visitor first came from. */
export function linkForBrowser(href: string, origin: { source: string; campaign: string | null } | null) {
  const url = new URL(href);
  url.searchParams.delete("error");
  if (origin && origin.source !== "Direct") {
    url.searchParams.set("utm_source", origin.source.toLowerCase());
    if (origin.campaign) url.searchParams.set("utm_campaign", origin.campaign);
  }
  return url.toString();
}
