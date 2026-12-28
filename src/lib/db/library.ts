import { linkKeys, songSearchText } from "@/features/songs/library-text";
import { chordsUsed } from "@/features/songs/timeline";
import type { Song, Timeline } from "@/lib/chords/types";
import { sql } from "@/lib/db/client";
import type {
  AdminSongSummary,
  LibrarySongChange,
  NewLibrarySong,
  RequestRow,
  SongRequest,
  SongSummary,
} from "@/lib/songs/schema";

export const PAGE_SIZE = 60;
const ADMIN_LIMIT = 1000;

/** Song ids are sent to browsers with this in front, so they can't be mistaken for a song kept on the device. */
export const LIBRARY_PREFIX = "lib-";
const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;

/** The database's own id, or null for anything else. */
export function rowId(songId: string): string | null {
  const id = songId.startsWith(LIBRARY_PREFIX) ? songId.slice(LIBRARY_PREFIX.length) : "";
  return UUID.test(id) ? id : null;
}

/** True when the tables haven't been made yet, which is no reason to raise an alarm. */
export const isMissingTable = (error: unknown) => (error as { code?: unknown } | null)?.code === "42P01";

const summary = <T extends SongSummary>(row: Record<string, unknown>) => ({ ...row, id: LIBRARY_PREFIX + row.id }) as unknown as T;

export interface Search {
  /** Words that a title or artist starts with. */
  words: string[];
  /** A longer text that may have a song's title in it. */
  within: string | null;
  /** The key of a link. */
  link: string | null;
  page: number;
}

/** One page of published songs, and whether there are more. */
export async function listPublished({ words, within, link, page }: Search): Promise<{ songs: SongSummary[]; more: boolean }> {
  const starts = words.map((w) => `% ${w}%`);
  const rows = await sql()`
    SELECT id::text AS id, title, artist, chords, timeline -> 'key' AS key, checked_at IS NOT NULL AS checked
    FROM library_songs
    WHERE status = 'published'
      AND ' ' || search_text LIKE ALL (${starts}::text[])
      AND (${within}::text IS NULL OR ' ' || ${within}::text || ' ' LIKE '% ' || title_search || ' %')
      AND (${link}::text IS NULL OR link_keys @> ARRAY[${link}::text])
    ORDER BY title_search, id
    LIMIT ${PAGE_SIZE + 1} OFFSET ${page * PAGE_SIZE}
  `;
  return { songs: rows.slice(0, PAGE_SIZE).map((r) => summary<SongSummary>(r)), more: rows.length > PAGE_SIZE };
}

/** The song as the page opens it. Drafts only for admins. */
export async function getLibrarySong(songId: string, drafts = false): Promise<Song | null> {
  const id = rowId(songId);
  if (!id) return null;
  const [row] = await sql()`
    SELECT title, artist, timeline, meter, links[1] AS link, checked_at IS NOT NULL AS checked
    FROM library_songs
    WHERE id = ${id}::uuid AND (status = 'published' OR ${drafts}::boolean)
  `;
  if (!row) return null;
  return {
    id: songId,
    title: row.title,
    artist: row.artist,
    source: "library",
    timeline: row.timeline as Timeline,
    ...(row.link && { link: row.link }),
    ...(row.meter && { meter: row.meter }),
    checked: row.checked,
    createdAt: 0,
    updatedAt: 0,
  };
}

/** Counts a request, together with everyone else's for the same song. */
export async function requestSong({ title, artist }: SongRequest) {
  await sql()`
    INSERT INTO song_requests (search_key, title, artist)
    VALUES (${songSearchText(title, artist)}, ${title}, ${artist})
    ON CONFLICT (search_key) DO UPDATE SET times = song_requests.times + 1, last_asked = NOW()
  `;
}

/* For admins */

export async function listAll(): Promise<AdminSongSummary[]> {
  const rows = await sql()`
    SELECT id::text AS id, title, artist, chords, timeline -> 'key' AS key, meter, links, status, checked_at IS NOT NULL AS checked,
      updated_at::text AS "updatedAt",
      (
        SELECT COALESCE(
          sum(ms) FILTER (WHERE (s ->> 'confidence')::float8 < 0.5) / NULLIF(sum(ms), 0), 0
        )::float8
        FROM jsonb_array_elements(timeline -> 'spans') s
        CROSS JOIN LATERAL (SELECT (s ->> 'endMs')::float8 - (s ->> 'startMs')::float8 AS ms) length
        WHERE s -> 'chord' <> 'null'::jsonb
      ) AS guesses
    FROM library_songs
    ORDER BY updated_at DESC
    LIMIT ${ADMIN_LIMIT}
  `;
  return rows.map((r) => summary<AdminSongSummary>(r));
}

export async function addSong(song: NewLibrarySong, addedBy: string): Promise<string> {
  const [row] = await sql()`
    INSERT INTO library_songs (title, artist, title_search, search_text, timeline, chords, meter, links, link_keys, added_by)
    VALUES (
      ${song.title}, ${song.artist}, ${songSearchText(song.title, "")}, ${songSearchText(song.title, song.artist)},
      ${JSON.stringify(song.timeline)}::jsonb, ${JSON.stringify(chordsUsed(song.timeline))}::jsonb,
      ${song.meter}, ${song.links}::text[], ${linkKeys(song.links)}::text[], ${addedBy}
    )
    RETURNING id::text AS id
  `;
  return LIBRARY_PREFIX + row.id;
}

/** False when there is no such song. */
export async function changeSong(songId: string, change: LibrarySongChange): Promise<boolean> {
  const id = rowId(songId);
  if (!id) return false;
  const { title = null, artist = null, timeline, links = null, status = null, checked = null } = change;
  const [now] = await sql()`SELECT title, artist FROM library_songs WHERE id = ${id}::uuid`;
  if (!now) return false;
  const name = { title: title ?? now.title, artist: artist ?? now.artist };
  const rows = await sql()`
    UPDATE library_songs SET
      title = ${name.title},
      artist = ${name.artist},
      title_search = ${songSearchText(name.title, "")},
      search_text = ${songSearchText(name.title, name.artist)},
      timeline = COALESCE(${timeline ? JSON.stringify(timeline) : null}::jsonb, timeline),
      chords = COALESCE(${timeline ? JSON.stringify(chordsUsed(timeline)) : null}::jsonb, chords),
      links = COALESCE(${links}::text[], links),
      link_keys = COALESCE(${links && linkKeys(links)}::text[], link_keys),
      status = COALESCE(${status}::text, status),
      checked_at = CASE ${checked}::boolean WHEN TRUE THEN COALESCE(checked_at, NOW()) WHEN FALSE THEN NULL ELSE checked_at END,
      updated_at = NOW()
    WHERE id = ${id}::uuid
    RETURNING id
  `;
  return rows.length > 0;
}

export async function deleteSong(songId: string): Promise<boolean> {
  const id = rowId(songId);
  if (!id) return false;
  const rows = await sql()`DELETE FROM library_songs WHERE id = ${id}::uuid RETURNING id`;
  return rows.length > 0;
}

export async function listRequests(): Promise<RequestRow[]> {
  const rows = await sql()`
    SELECT search_key AS key, title, artist, times, last_asked::text AS "lastAsked"
    FROM song_requests
    ORDER BY times DESC, last_asked DESC
    LIMIT 200
  `;
  return rows as RequestRow[];
}

export async function dropRequest(key: string) {
  await sql()`DELETE FROM song_requests WHERE search_key = ${key}`;
}
