import type { Metadata } from "next";
import { BRAND } from "@/lib/product/brand";

interface PublicPage {
  path: string;
  title: string;
  description: string;
  /** The day the page's own content last changed. Search engines are told this, so only move it for real edits. */
  updated: string;
}

/** Every page a search engine may list. The sitemap, titles and canonical addresses all come from here. */
export const PUBLIC_PAGES = [
  {
    path: "/",
    title: BRAND.name,
    description: `${BRAND.description} Plus a free daily musical puzzle.`,
    updated: "2026-12-27",
  },
  {
    path: "/fretboard",
    title: "Guitar Fretboard Trainer",
    description: "Learn the notes on the guitar neck. Try five questions free, with no account.",
    updated: "2026-12-27",
  },
  {
    path: "/tuner",
    title: "Guitar tuner",
    description: "Tune your guitar with your microphone. Free, no account, seven tunings.",
    updated: "2026-12-27",
  },
  {
    path: "/daily-puzzle",
    title: "Daily Puzzle",
    description: "Play today’s shared RIFFONY challenge — one skill-focused puzzle every UTC day.",
    updated: "2026-12-27",
  },
  {
    path: "/pricing",
    title: "Pricing",
    description: "RIFFONY is free while in early access: all five skills, a new puzzle every day, and no card needed.",
    updated: "2026-12-27",
  },
  {
    path: "/contact",
    title: "Contact",
    description: `Questions, problems and ideas about ${BRAND.name}. Email ${BRAND.contactEmail}.`,
    updated: "2026-12-27",
  },
  {
    path: "/privacy",
    title: "Privacy Policy",
    description: "What RIFFONY saves when you practice, where it is kept, and why your microphone sound never leaves your device.",
    updated: "2026-12-27",
  },
  {
    path: "/terms",
    title: "Terms of Service",
    description: "The terms for using RIFFONY during early access, with or without an account.",
    updated: "2026-12-27",
  },
] as const satisfies readonly PublicPage[];

export type PublicPath = (typeof PUBLIC_PAGES)[number]["path"];

/** Open to everyone, but of no use in search results. */
export const UNLISTED_PAGES = ["/login", "/register", "/forgot-password"];

/** Need an account, together with everything below them. */
export const PRIVATE_PAGES = [
  "/app",
  "/progress",
  "/settings",
  "/admin",
  "/tempo",
  "/fingers",
  "/notes",
  "/voice",
  "/neck-run",
];

export const isPrivatePage = (pathname: string) =>
  PRIVATE_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

export const absoluteUrl = (path: string) => (path === "/" ? BRAND.url : BRAND.url + path);

/** Title, description, canonical address and sharing details for a public page. */
export function pageMetadata(path: PublicPath): Metadata {
  const { title, description } = PUBLIC_PAGES.find((p) => p.path === path)!;
  const url = absoluteUrl(path);
  return {
    title: path === "/" ? { absolute: title } : title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: BRAND.name, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}
