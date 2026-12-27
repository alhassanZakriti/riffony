import { inAppBrowser, UNNAMED_APP } from "@/lib/in-app-browser";

/** Where a visit started: the site or campaign link that led here, and the first page seen. */
export interface Origin {
  source: string;
  campaign: string | null;
  path: string;
}

const NAMES: [RegExp, string][] = [
  [/(^|\.)google(\.|$)/, "Google"],
  [/(^|\.)bing(\.|$)/, "Bing"],
  [/(^|\.)duckduckgo(\.|$)/, "DuckDuckGo"],
  [/(^|\.)instagram(\.|$)|^ig$/, "Instagram"],
  [/(^|\.)(facebook|messenger)(\.|$)|^fb(\.me)?$/, "Facebook"],
  [/(^|\.)tiktok(\.|$)/, "TikTok"],
  [/(^|\.)(youtube|youtu)(\.|$)/, "YouTube"],
  [/(^|\.)(twitter|x)(\.com)?$|^t\.co$/, "X"],
  [/(^|\.)reddit(\.|$)/, "Reddit"],
  [/(^|\.)linkedin(\.|$)|^lnkd\.in$/, "LinkedIn"],
  [/(^|\.)whatsapp(\.|$)|^wa\.me$/, "WhatsApp"],
  [/(^|\.)discord(app)?(\.|$)/, "Discord"],
  [/(^|\.)chatgpt(\.|$)|^chat\.openai\.com$/, "ChatGPT"],
];

/** Signing in with Google passes through these, which says nothing about how someone found us. */
const SIGN_IN_HOSTS = /^accounts\.google\.|(^|\.)neon\.(tech|build)$/;

const clean = (value: string | null) => value?.trim().slice(0, 60) || null;

function sourceName(raw: string) {
  const value = raw.toLowerCase().replace(/^www\./, "");
  return NAMES.find(([pattern]) => pattern.test(value))?.[1] ?? value;
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

/** `agent` helps because apps such as Instagram often open links without saying they did. */
export function readOrigin(href: string, referrer: string, agent = ""): Origin {
  const url = new URL(href);
  const tagged = clean(url.searchParams.get("utm_source")) ?? clean(url.searchParams.get("ref"));
  const host = hostOf(referrer);
  const linked = host && host !== url.hostname && !SIGN_IN_HOSTS.test(host) ? host.slice(0, 60) : null;
  const app = inAppBrowser(agent);
  const found = tagged ?? linked ?? (app === UNNAMED_APP ? null : app);
  return {
    source: found ? sourceName(found) : "Direct",
    campaign: clean(url.searchParams.get("utm_campaign")),
    path: url.pathname.slice(0, 120),
  };
}
