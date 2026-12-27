/** At most `limit` calls per visitor in each window. Kept in memory, so it is per server instance. */
export function createLimiter(limit: number, windowMs: number) {
  const recent = new Map<string, number[]>();
  return (visitor: string, now = Date.now()) => {
    for (const [key, times] of recent) if (now - times[times.length - 1] > windowMs) recent.delete(key);
    const times = (recent.get(visitor) ?? []).filter((t) => now - t < windowMs);
    if (times.length >= limit) return false;
    recent.set(visitor, [...times, now]);
    return true;
  };
}

export const visitorIp = (headers: Headers) =>
  headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
