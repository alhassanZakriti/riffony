import type { Metadata } from "next";
import { BRAND } from "@/lib/product/brand";

interface PublicPage {
  path: string;
  /** What the page is called in links. */
  name: string;
  /** Without the brand, which every title ends with. */
  title: string;
  description: string;
  /** What a shared link says, where that should differ from search results. */
  social?: { title: string; description: string };
  /** The day the page's own content last changed. Search engines are told this, so only move it for real edits. */
  updated: string;
}

/** How the brand is written in search results and browser tabs. */
export const TITLE_SUFFIX = " | Riffony";

/** Every page a search engine may list. The sitemap, titles and canonical addresses all come from here. */
export const PUBLIC_PAGES = [
  {
    path: "/",
    name: "Home",
    title: "Rhythm Timing Test for Guitar Players",
    description:
      "Take a quick rhythm timing test in your browser. Hear four clicks, tap the next eight beats in silence, and see your result in milliseconds. No account.",
    social: {
      title: "Can you keep time when the click stops?",
      description: "Four clicks, then silence. Tap the next eight beats and see how close you stayed, in milliseconds. No account needed.",
    },
    updated: "2026-12-27",
  },
  {
    path: "/fretboard",
    name: "Fretboard",
    title: "Guitar Fretboard Note Quiz: Name the Note",
    description:
      "Name the note at any string and fret in this guitar fretboard note quiz. Try 5 questions with no account. The notes you miss come back for more practice.",
    social: {
      title: "What note is on Low E, fret 8?",
      description: "Think you know the neck? Try 5 fretboard questions in your browser, no account needed. You answer first, then see the note.",
    },
    updated: "2026-12-27",
  },
  {
    path: "/tempo",
    name: "Tempo",
    title: "Guess the BPM Game for Guitar Players",
    description:
      "Hear a beat and name its BPM, then keep the pulse going after the click stops. Short tempo training for guitar players, free to start.",
    social: {
      title: "How fast is this beat? Guess the BPM",
      description: "Hear a beat, name the BPM, then see the answer. After that, try holding the tempo when the click goes quiet.",
    },
    updated: "2026-12-27",
  },
  {
    path: "/notes",
    name: "Notes",
    title: "Play the Note You See on Guitar",
    description:
      "See or hear a note, then play it on your own guitar. Answer first, then check yourself. Runs in your browser with a free account.",
    social: {
      title: "See it. Hear it. Play it on your guitar.",
      description: "Riffony gives you a note. You find it on your own instrument, then see if you got it. Free to start.",
    },
    updated: "2026-12-27",
  },
  {
    path: "/fingers",
    name: "Fingers",
    title: "Guitar Finger Independence Game",
    description:
      "A cue calls for one finger and you react with the right one, on either hand. A quick finger game for guitar players, in your browser.",
    social: {
      title: "Right finger, right now. Can you do it?",
      description: "Riffony calls a finger. You react with the right one, on either hand. Free to start.",
    },
    updated: "2026-12-27",
  },
  {
    path: "/voice",
    name: "Voice",
    title: "Singing Pitch Accuracy Test for Guitarists",
    description:
      "Sing a pitch and see how close you land, measured in cents. A singing pitch accuracy test for guitar players, right in your browser.",
    social: {
      title: "Sing the note. See how close you land.",
      description: "You get a pitch. You sing it. Riffony shows how close you were, in cents. Free to start.",
    },
    updated: "2026-12-27",
  },
  {
    path: "/neck-run",
    name: "Neck Run",
    title: "Neck Run: 3D Guitar Note Game in Browser",
    description:
      "Race down a 3D guitar neck. A note is called, and you steer onto the string that has it before the gate arrives. Plays in your browser.",
    social: {
      title: "Neck Run: find the string before the gate",
      description: "A 3D guitar neck, a note, and a gate coming at you. Steer onto the right string in time. Free to start.",
    },
    updated: "2026-12-27",
  },
  {
    path: "/tuner",
    name: "Tuner",
    title: "Free Online Guitar Tuner, 7 Tunings",
    description:
      "Tune up in your browser with a free online guitar tuner that listens through your microphone. Choose from seven tunings and start playing. No account.",
    social: {
      title: "Tune your guitar in your browser",
      description: "Allow your microphone, pick one of seven tunings, and play a string. No account needed.",
    },
    updated: "2026-12-27",
  },
  {
    path: "/songs",
    name: "Songs",
    title: "Song Chord Finder: Paste a Link, Get Chords",
    description:
      "Paste a song’s link or type its name and play along with its chords on guitar, piano, ukulele and more. Request songs we don’t have. No account.",
    social: {
      title: "Paste a song, see its chords",
      description: "Popular songs open at once, with chords for guitar, piano, ukulele and more. No account needed.",
    },
    updated: "2026-12-28",
  },
  {
    path: "/daily-puzzle",
    name: "Daily puzzle",
    title: "Daily Music Puzzle for Guitar Players",
    description:
      "One short music puzzle a day, the same for everyone. It takes about a minute and needs no account. Play today’s puzzle in your browser.",
    social: {
      title: "Today’s music puzzle is ready",
      description: "One puzzle a day. Same one for everyone. About a minute, no account needed.",
    },
    updated: "2026-12-27",
  },
  {
    path: "/guides",
    name: "Guides",
    title: "Guitar Practice Guides",
    description: "Short guides to timing and practice for guitar players, in plain words, with the studies behind them linked on the page.",
    updated: "2026-12-27",
  },
  {
    path: "/guides/milliseconds-off-the-beat",
    name: "Milliseconds off the beat",
    title: "How Many Milliseconds Off the Beat Is Noticeable?",
    description:
      "How far off the beat can people hear? See what timing studies found, what 10 to 100 ms means at three tempos, and how to test yourself.",
    updated: "2026-12-27",
  },
  {
    path: "/pricing",
    name: "Pricing",
    title: "Pricing",
    description: "What you get for free on RIFFONY: all five skills, a new puzzle every day, and no card needed.",
    updated: "2026-12-31",
  },
  {
    path: "/contact",
    name: "Contact",
    title: "Contact",
    description: `Questions, problems and ideas about ${BRAND.name}. Email ${BRAND.contactEmail}.`,
    updated: "2026-12-27",
  },
  {
    path: "/privacy",
    name: "Privacy",
    title: "Privacy Policy",
    description: "What RIFFONY saves when you practice, where it is kept, and why your microphone sound never leaves your device.",
    updated: "2026-12-31",
  },
  {
    path: "/terms",
    name: "Terms",
    title: "Terms of Service",
    description: "The terms for using RIFFONY, with or without an account, and what applies if you buy a paid plan.",
    updated: "2026-12-31",
  },
  {
    path: "/refund",
    name: "Refunds",
    title: "Refund Policy",
    description: "How to ask for a refund on a paid RIFFONY plan, how long you have, how you are paid back, and how to cancel.",
    updated: "2026-12-31",
  },
] as const satisfies readonly PublicPage[];

export type PublicPath = (typeof PUBLIC_PAGES)[number]["path"];

/** Open to everyone, but of no use in search results. */
export const UNLISTED_PAGES = ["/login", "/register", "/forgot-password", "/welcome"];

/** Need an account, together with everything below them. */
export const PRIVATE_PAGES = ["/app", "/progress", "/settings", "/admin"];

/**
 * One address, two pages. Signed-in people train at `/tempo`; everyone else, search engines included,
 * gets the page about it, which lives at `/learn/tempo` and is only ever shown at `/tempo`.
 */
export const SKILL_PAGES = ["/fretboard", "/tempo", "/notes", "/fingers", "/voice", "/neck-run"] as const;
export const LEARN = "/learn";

export const isSkillPage = (pathname: string) => SKILL_PAGES.some((p) => p === pathname);

export const isPrivatePage = (pathname: string) =>
  PRIVATE_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

export const absoluteUrl = (path: string) => (path === "/" ? BRAND.url : BRAND.url + path);

export const publicPage = (path: PublicPath): PublicPage => PUBLIC_PAGES.find((p) => p.path === path)!;

/** The picture shown when a page is shared. Pages without their own use the homepage's. */
export const shareImage = (path: PublicPath) =>
  path === "/guides/milliseconds-off-the-beat" ||
  SKILL_PAGES.some((p) => p === path) || path === "/tuner" || path === "/daily-puzzle"
    ? `/share${path}.png`
    : "/share/home.png";

/** Title, description, canonical address and sharing details for a public page. */
export function pageMetadata(path: PublicPath): Metadata {
  const { title, description, social = { title, description } } = publicPage(path);
  const url = absoluteUrl(path);
  const images = [{ url: shareImage(path), width: 1200, height: 630, alt: `${BRAND.name}: ${social.title}` }];
  return {
    title: { absolute: title + TITLE_SUFFIX },
    description,
    alternates: { canonical: url },
    openGraph: { ...social, url, siteName: BRAND.name, type: "website", images },
    twitter: { card: "summary_large_image", ...social, images },
  };
}
