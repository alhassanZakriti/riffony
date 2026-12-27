import type { ReactNode } from "react";
import type { PublicPath } from "@/lib/seo/pages";

export interface GuideSection {
  heading: string;
  text?: ReactNode[];
  /** Done in order. */
  steps?: string[];
  points?: { title: string; text: string }[];
  tables?: { caption: string; head: string[]; rows: string[][] }[];
  /** Rounds off the steps, points or tables above it. */
  after?: ReactNode[];
}

/** A page worth trying next, and what it offers from here. */
export interface RelatedPage {
  path: PublicPath;
  /** Only where the page's own name says too little. */
  name?: string;
  text: string;
}

/** The reading part of a page, under the exercise. */
export interface GuideContent {
  sections: GuideSection[];
  questions: { q: string; a: ReactNode }[];
  related: RelatedPage[];
}

export interface SkillGuide extends GuideContent {
  path: PublicPath;
  /** The last word before the sign-up button. */
  signUp: { heading: string; text: string };
}
