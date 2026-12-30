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

/** On an address, starts Google sign-in as soon as the page opens. */
export const GOOGLE_PARAM = "google";

/** This page's address for another browser: it goes on to Google, and still says where the visitor first came from. */
export function linkForBrowser(href: string, origin: { source: string; campaign: string | null } | null) {
  const url = new URL(href);
  url.searchParams.delete("error");
  url.searchParams.set(GOOGLE_PARAM, "1");
  if (origin && origin.source !== "Direct") {
    url.searchParams.set("utm_source", origin.source.toLowerCase());
    if (origin.campaign) url.searchParams.set("utm_campaign", origin.campaign);
  }
  return url.toString();
}

/**
 * An address that makes the phone open `link` in its real browser instead of the app's own, or null where
 * there is no way to ask. Apps may ignore it, and don't say so.
 */
export function browserHref(link: string, agent: string): string | null {
  const { protocol, host, pathname, search } = new URL(link);
  const scheme = protocol.slice(0, -1);
  if (/Android/i.test(agent))
    return `intent://${host}${pathname}${search}#Intent;scheme=${scheme};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
  if (/iPhone|iPad|iPod/i.test(agent)) return `x-safari-${link}`;
  return null;
}
