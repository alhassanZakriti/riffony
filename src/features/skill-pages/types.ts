import type { PublicPath } from "@/lib/seo/pages";

export interface GuideSection {
  heading: string;
  text?: string[];
  /** Done in order. */
  steps?: string[];
  points?: { title: string; text: string }[];
  table?: { caption: string; head: string[]; rows: string[][] };
}

/** What a visitor reads under the exercise. */
export interface SkillGuide {
  path: PublicPath;
  sections: GuideSection[];
  questions: { q: string; a: string }[];
  /** Two or three pages worth trying next. */
  related: PublicPath[];
  /** The last word before the sign-up button. */
  signUp: { heading: string; text: string };
}
