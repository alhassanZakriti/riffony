import { z } from "zod";
import { readLink } from "@/features/songs/links";
import { QUALITIES, type Chord, type Timeline } from "@/lib/chords/types";

const PitchClass = z.int().min(0).max(11);
const Ms = z.number().min(0).max(30 * 60_000);

const ChordShape = z.object({ root: PitchClass, quality: z.enum(QUALITIES), bass: PitchClass.optional() });

export const TimelineBody = z.object({
  version: z.literal(1),
  durationMs: Ms.positive(),
  bpm: z.number().min(20).max(400).nullable(),
  beatsMs: z.array(z.number().min(-10_000).max(30 * 60_000)).max(10_000),
  key: z.object({ root: PitchClass, mode: z.enum(["major", "minor"]) }).nullable(),
  spans: z
    .array(z.object({ startMs: Ms, endMs: Ms, chord: ChordShape.nullable(), confidence: z.number().min(0).max(1) }))
    .min(1)
    .max(5000)
    .refine((spans) => spans.every((s, i) => s.endMs > s.startMs && (!i || s.startMs >= spans[i - 1].startMs)), "Chords out of order"),
});

const Title = z.string().trim().min(1).max(160);
const Artist = z.string().trim().max(160);

/** Any wording of a link is kept as its tidy form. */
const Link = z.string().max(2000).transform((text, context) => {
  const link = readLink(text.trim());
  if (link) return link.href;
  context.addIssue({ code: "custom", message: "Not a web link" });
  return z.NEVER;
});

export const NewLibrarySong = z.object({
  title: Title,
  artist: Artist,
  links: z.array(Link).max(10).default([]),
  meter: z.string().regex(/^\d{1,2}\/\d{1,2}$/).nullable().default(null),
  timeline: TimelineBody,
});
export type NewLibrarySong = z.infer<typeof NewLibrarySong>;

/** Only what is given changes. */
export const LibrarySongChange = NewLibrarySong.pick({ title: true, artist: true, timeline: true })
  .extend({
    links: z.array(Link).max(10),
    status: z.enum(["draft", "published"]),
    /** Whether a person has checked the chords. */
    checked: z.boolean(),
  })
  .partial()
  .refine((change) => Object.keys(change).length > 0, "Nothing to change");
export type LibrarySongChange = z.infer<typeof LibrarySongChange>;

export const SongRequest = z.object({ title: Title, artist: Artist.default("") });
export type SongRequest = z.infer<typeof SongRequest>;

export type Status = "draft" | "published";

/** What a list shows about a shared song. */
export interface SongSummary {
  id: string;
  title: string;
  artist: string;
  chords: Chord[];
  key: Timeline["key"];
  checked: boolean;
}

export interface AdminSongSummary extends SongSummary {
  status: Status;
  links: string[];
  meter: string | null;
  /** Share of the song spent on chords the app was unsure of, 0 to 1. */
  guesses: number;
  updatedAt: string;
}

export interface RequestRow {
  key: string;
  title: string;
  artist: string;
  times: number;
  lastAsked: string;
}
