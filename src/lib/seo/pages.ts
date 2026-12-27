import type { Metadata } from "next";
import { BRAND } from "@/lib/product/brand";

interface PublicPage {
  path: string;
  /** What the page is called in links. */
  name: string;
  title: string;
  description: string;
  /** The day the page's own content last changed. Search engines are told this, so only move it for real edits. */
  updated: string;
}

/** Every page a search engine may list. The sitemap, titles and canonical addresses all come from here. */
export const PUBLIC_PAGES = [
  {
    path: "/",
    name: "Home",
    title: "Riffony: Free Guitar Fretboard & Rhythm Trainer",
    description:
      "Short exercises for guitar players: keep time without a click, learn the fretboard, free up your fingers and train your ear. Try one without an account.",
    updated: "2026-12-27",
  },
  {
    path: "/fretboard",
    name: "Fretboard",
    title: "Guitar Fretboard Trainer: Learn Every Note",
    description:
      "Learn the notes on the guitar neck by answering before you see them. Try five questions free, then follow a simple four-week plan.",
    updated: "2026-12-27",
  },
  {
    path: "/tempo",
    name: "Tempo",
    title: "Rhythm Test: Keep Time Without a Metronome",
    description:
      "Four clicks, then silence. Tap the next eight beats and see how many milliseconds you were off, and whether you rush or drag.",
    updated: "2026-12-27",
  },
  {
    path: "/notes",
    name: "Notes",
    title: "Note Recognition Trainer for Guitar and Piano",
    description:
      "See or hear a note, then play it on your own guitar or piano. Your microphone checks the pitch, and the sound stays on your device.",
    updated: "2026-12-27",
  },
  {
    path: "/fingers",
    name: "Fingers",
    title: "Finger Independence Exercises for Guitar",
    description:
      "Three exercises to play on the guitar, a five-minute routine, and a trainer that shows how quickly each finger answers.",
    updated: "2026-12-27",
  },
  {
    path: "/voice",
    name: "Voice",
    title: "Sing in Tune: Pitch Training Online",
    description:
      "Hear a note, sing it back and see whether you’re above or below it. Practical tips for singing in tune, and seven exercises to work through.",
    updated: "2026-12-27",
  },
  {
    path: "/neck-run",
    name: "Neck Run",
    title: "Neck Run: A Guitar Note Game in 3D",
    description:
      "Fly down a guitar neck and steer onto the string that has the called note. A 3D game for learning the fretboard, on your phone or computer.",
    updated: "2026-12-27",
  },
  {
    path: "/tuner",
    name: "Tuner",
    title: "Free Online Guitar Tuner With Microphone",
    description:
      "Tune your guitar in the browser with your microphone. Seven tunings, nothing to install, no account, and the sound stays on your device.",
    updated: "2026-12-27",
  },
  {
    path: "/daily-puzzle",
    name: "Daily puzzle",
    title: "Daily Music Puzzle: Ear, Rhythm and Neck",
    description:
      "One short music puzzle a day, the same for everyone. Name a note, catch a rhythm or guess a tempo. Free, with no account.",
    updated: "2026-12-27",
  },
  {
    path: "/pricing",
    name: "Pricing",
    title: "Pricing",
    description: "RIFFONY is free while in early access: all five skills, a new puzzle every day, and no card needed.",
    updated: "2026-12-27",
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
    updated: "2026-12-27",
  },
  {
    path: "/terms",
    name: "Terms",
    title: "Terms of Service",
    description: "The terms for using RIFFONY during early access, with or without an account.",
    updated: "2026-12-27",
  },
] as const satisfies readonly PublicPage[];

export type PublicPath = (typeof PUBLIC_PAGES)[number]["path"];

/** Open to everyone, but of no use in search results. */
export const UNLISTED_PAGES = ["/login", "/register", "/forgot-password"];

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
  SKILL_PAGES.some((p) => p === path) || path === "/tuner" || path === "/daily-puzzle"
    ? `/share${path}.png`
    : "/share/home.png";

/** Title, description, canonical address and sharing details for a public page. */
export function pageMetadata(path: PublicPath): Metadata {
  const { title, description } = publicPage(path);
  const url = absoluteUrl(path);
  const images = [{ url: shareImage(path), width: 1200, height: 630, alt: `${BRAND.name}: ${title}` }];
  return {
    title: path === "/" ? { absolute: title } : title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: BRAND.name, type: "website", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
