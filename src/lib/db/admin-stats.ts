import { sql } from "@/lib/db/client";
import { firstDay, type DayCount, type Range } from "@/features/admin/range";

export interface Totals {
  users: number;
  newUsers: number;
  previousNewUsers: number;
  visits: number;
  practised: number;
  sessions: number;
  practiceMs: number;
  everPractised: number;
  cameBack: number;
}
export interface Place {
  name: string | null;
  visits: number;
  signups: number;
}
/** One source on the way from a visit to an account. `total` marks the row that adds up all of them. */
export interface FunnelRow {
  source: string | null;
  total: boolean;
  visits: number;
  started: number;
  finished: number;
  viewed: number;
  accounts: number;
}
export interface Share {
  name: string;
  count: number;
}
export interface ExerciseUse {
  exercise: string;
  people: number;
  sessions: number;
}
export interface UserRow {
  id: string;
  name: string;
  email: string;
  joined: string;
  method: string | null;
  source: string | null;
  campaign: string | null;
  country: string | null;
  device: string | null;
  lastSeen: string | null;
  sessions: number;
}
export interface AdminStats {
  /** When this was read, and the first day it covers (null for all time). */
  now: number;
  from: string | null;
  totals: Totals;
  signupsByDay: DayCount[];
  visitsByDay: DayCount[];
  funnel: FunnelRow[];
  sources: Place[];
  countries: Place[];
  devices: Share[];
  methods: Share[];
  exercises: ExerciseUse[];
  users: UserRow[];
}

export const USER_LIMIT = 100;

/**
 * Everything the dashboard shows, read as one snapshot. Admins are left out, so your own visits to
 * the app don't count as a user.
 */
export async function loadAdminStats(range: Range): Promise<AdminStats> {
  const now = Date.now();
  const from = firstDay(range, now);
  const db = sql();
  const since = from ?? "1970-01-01";
  const people = db`
    people AS (
      SELECT u.id::text AS id, u.name, u.email, u."createdAt" AS joined
      FROM neon_auth."user" u
      WHERE NOT EXISTS (SELECT 1 FROM admins a WHERE a.user_id = u.id::text)
    )`;
  // Progress is written by the browser, so every value is checked before it is converted.
  const practice = db`
    practice AS (
      SELECT p.id AS user_id, s ->> 'exercise' AS exercise,
        (CASE WHEN pg_input_is_valid(s ->> 'startedAt', 'timestamptz') THEN (s ->> 'startedAt')::timestamptz END)
          AT TIME ZONE 'UTC' AS at,
        CASE WHEN jsonb_typeof(s -> 'durationMs') = 'number'
          THEN LEAST(GREATEST((s ->> 'durationMs')::numeric, 0), 7200000) ELSE 0 END AS ms
      FROM people p
      JOIN user_progress g ON g.user_id = p.id
      CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(g.payload -> 'sessions') = 'array' THEN g.payload -> 'sessions' ELSE '[]'::jsonb END
      ) s
    )`;

  const [totals, signupsByDay, visitsByDay, funnel, sources, countries, devices, methods, exercises, users] =
    await db.transaction(
      [
        db`WITH ${people}, ${practice}, habit AS (
            SELECT user_id, count(DISTINCT at::date) AS days FROM practice WHERE at IS NOT NULL GROUP BY user_id
          )
          SELECT
            (SELECT count(*) FROM people)::int AS "users",
            (SELECT count(*) FROM people WHERE joined AT TIME ZONE 'UTC' >= ${since}::date)::int AS "newUsers",
            (SELECT count(*) FROM people
              WHERE joined AT TIME ZONE 'UTC' < ${since}::date
                AND joined AT TIME ZONE 'UTC' >= ${since}::date - ${range.days ?? 0}::int)::int AS "previousNewUsers",
            (SELECT count(*) FROM visits WHERE visited_at AT TIME ZONE 'UTC' >= ${since}::date)::int AS "visits",
            (SELECT count(DISTINCT user_id) FROM practice WHERE at >= ${since}::date)::int AS "practised",
            (SELECT count(*) FROM practice WHERE at >= ${since}::date)::int AS "sessions",
            (SELECT COALESCE(sum(ms), 0) FROM practice WHERE at >= ${since}::date)::float8 AS "practiceMs",
            (SELECT count(*) FROM habit)::int AS "everPractised",
            (SELECT count(*) FROM habit WHERE days > 1)::int AS "cameBack"`,
        db`WITH ${people}
          SELECT to_char(joined AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day, count(*)::int AS count
          FROM people WHERE joined AT TIME ZONE 'UTC' >= ${since}::date GROUP BY 1`,
        db`SELECT to_char(visited_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day, count(*)::int AS count
          FROM visits WHERE visited_at AT TIME ZONE 'UTC' >= ${since}::date GROUP BY 1`,
        db`WITH ${people}, steps AS (
            SELECT source, 'visit' AS step FROM visits WHERE visited_at AT TIME ZONE 'UTC' >= ${since}::date
            UNION ALL
            SELECT source, step FROM funnel_events WHERE happened_at AT TIME ZONE 'UTC' >= ${since}::date
            UNION ALL
            SELECT o.source, 'account' FROM people p LEFT JOIN signup_sources o ON o.user_id = p.id
              WHERE p.joined AT TIME ZONE 'UTC' >= ${since}::date
          )
          SELECT source, GROUPING(source) = 1 AS total,
            count(*) FILTER (WHERE step = 'visit')::int AS visits,
            count(*) FILTER (WHERE step = 'try_started')::int AS started,
            count(*) FILTER (WHERE step = 'try_finished')::int AS finished,
            count(*) FILTER (WHERE step = 'signup_viewed')::int AS viewed,
            count(*) FILTER (WHERE step = 'account')::int AS accounts
          FROM steps GROUP BY GROUPING SETS ((source), ())
          ORDER BY total DESC, visits DESC, accounts DESC, source LIMIT 13`,
        db`WITH ${people}, seen AS (
            SELECT source AS name, 1 AS visit, 0 AS signup FROM visits
              WHERE visited_at AT TIME ZONE 'UTC' >= ${since}::date
            UNION ALL
            SELECT o.source, 0, 1 FROM people p LEFT JOIN signup_sources o ON o.user_id = p.id
              WHERE p.joined AT TIME ZONE 'UTC' >= ${since}::date
          )
          SELECT name, sum(visit)::int AS visits, sum(signup)::int AS signups
          FROM seen GROUP BY name ORDER BY signups DESC, visits DESC, name LIMIT 12`,
        db`WITH ${people}, seen AS (
            SELECT country AS name, 1 AS visit, 0 AS signup FROM visits
              WHERE visited_at AT TIME ZONE 'UTC' >= ${since}::date
            UNION ALL
            SELECT o.country, 0, 1 FROM people p LEFT JOIN signup_sources o ON o.user_id = p.id
              WHERE p.joined AT TIME ZONE 'UTC' >= ${since}::date
          )
          SELECT name, sum(visit)::int AS visits, sum(signup)::int AS signups
          FROM seen GROUP BY name ORDER BY signups DESC, visits DESC, name LIMIT 12`,
        db`SELECT device AS name, count(*)::int AS count FROM visits
          WHERE visited_at AT TIME ZONE 'UTC' >= ${since}::date GROUP BY 1 ORDER BY 2 DESC`,
        db`WITH ${people}
          SELECT a."providerId" AS name, count(DISTINCT p.id)::int AS count
          FROM people p JOIN neon_auth.account a ON a."userId"::text = p.id
          WHERE p.joined AT TIME ZONE 'UTC' >= ${since}::date GROUP BY 1 ORDER BY 2 DESC`,
        db`WITH ${people}, ${practice}
          SELECT exercise, count(DISTINCT user_id)::int AS people, count(*)::int AS sessions
          FROM practice WHERE at >= ${since}::date AND exercise IS NOT NULL
          GROUP BY 1 ORDER BY 3 DESC, 1 LIMIT 20`,
        db`WITH ${people}
          SELECT p.id, p.name, p.email, p.joined::text AS joined,
            (SELECT string_agg(DISTINCT a."providerId", ',') FROM neon_auth.account a WHERE a."userId"::text = p.id) AS method,
            o.source, o.campaign, o.country, o.device,
            GREATEST(g.updated_at,
              (SELECT max(s."updatedAt") FROM neon_auth.session s WHERE s."userId"::text = p.id))::text AS "lastSeen",
            CASE WHEN jsonb_typeof(g.payload -> 'sessions') = 'array'
              THEN jsonb_array_length(g.payload -> 'sessions') ELSE 0 END AS sessions
          FROM people p
          LEFT JOIN signup_sources o ON o.user_id = p.id
          LEFT JOIN user_progress g ON g.user_id = p.id
          WHERE p.joined AT TIME ZONE 'UTC' >= ${since}::date
          ORDER BY p.joined DESC LIMIT ${USER_LIMIT}`,
      ],
      { readOnly: true, isolationLevel: "RepeatableRead" },
    );

  return {
    now,
    from,
    totals: totals[0] as Totals,
    signupsByDay: signupsByDay as DayCount[],
    visitsByDay: visitsByDay as DayCount[],
    funnel: funnel as FunnelRow[],
    sources: sources as Place[],
    countries: countries as Place[],
    devices: devices as Share[],
    methods: methods as Share[],
    exercises: exercises as ExerciseUse[],
    users: users as UserRow[],
  };
}
