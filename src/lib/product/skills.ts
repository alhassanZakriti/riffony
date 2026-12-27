import { Guitar, Hand, Mic2, Music2, Timer, type LucideIcon } from "lucide-react";
import type { Category } from "@/types";

export interface Skill {
  id: Category;
  href: string;
  /** Short name for navigation and charts. */
  name: string;
  /** One line on what you do there. */
  blurb: string;
  icon: LucideIcon;
  /** Sets --skill, which bg-skill / text-skill read. */
  className: string;
}

/** The five things RIFFONY trains, in the order they appear everywhere. */
export const SKILLS_META: readonly Skill[] = [
  {
    id: "tempo",
    href: "/tempo",
    name: "Tempo",
    blurb: "Keep the beat after the click stops, and name a BPM by ear.",
    icon: Timer,
    className: "skill-tempo",
  },
  {
    id: "fingers",
    href: "/fingers",
    name: "Fingers",
    blurb: "React with the right finger, on either hand, without thinking.",
    icon: Hand,
    className: "skill-fingers",
  },
  {
    id: "notes",
    href: "/notes",
    name: "Notes",
    blurb: "See or hear a note, then play it on your own instrument.",
    icon: Music2,
    className: "skill-notes",
  },
  {
    id: "fretboard",
    href: "/fretboard",
    name: "Fretboard",
    blurb: "Learn where every note sits on the guitar neck.",
    icon: Guitar,
    className: "skill-fretboard",
  },
  {
    id: "voice",
    href: "/voice",
    name: "Voice",
    blurb: "Sing a pitch and watch how close you land.",
    icon: Mic2,
    className: "skill-voice",
  },
];

export const SKILL_BY_ID = Object.fromEntries(SKILLS_META.map((s) => [s.id, s])) as Record<Category, Skill>;
