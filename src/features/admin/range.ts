export const RANGES = [
  { value: "7", label: "7 days", days: 7 },
  { value: "30", label: "30 days", days: 30 },
  { value: "90", label: "90 days", days: 90 },
  { value: "all", label: "All time", days: null },
] as const;
export type Range = (typeof RANGES)[number];

export const readRange = (value: unknown): Range => RANGES.find((r) => r.value === value) ?? RANGES[1];

const DAY_MS = 86_400_000;
const key = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** The first day shown, in UTC like every date here. Null for all time. */
export const firstDay = (range: Range, now: number) => (range.days ? key(now - (range.days - 1) * DAY_MS) : null);

export interface DayCount {
  day: string;
  count: number;
}

/** One entry per day up to today, so quiet days show as gaps rather than disappearing. */
export function fillDays(rows: DayCount[], from: string | null, now: number): DayCount[] {
  const counts = new Map(rows.map((r) => [r.day, r.count]));
  const start = from ?? rows.map((r) => r.day).sort()[0] ?? key(now);
  const days: DayCount[] = [];
  for (let t = Date.parse(start); t <= now; t += DAY_MS) days.push({ day: key(t), count: counts.get(key(t)) ?? 0 });
  return days;
}
