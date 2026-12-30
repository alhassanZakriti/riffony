import { describe, expect, it } from "vitest";
import { hrefWithStars, joinStars, nextSpeed, speedsIn, starsOf, unfinishedSong, withStar } from "@/features/songs/stars";
import { safeCallback } from "@/lib/auth/callback";
import { blankProgress } from "@/lib/store";
import { cloudSnapshot, reconcileProgress } from "@/lib/store/progress-sync";

const creep = { id: "hit-creep", title: "Creep" };
const zombie = { id: "hit-zombie", title: "Zombie" };

describe("song stars", () => {
  it("gives one star for each speed, once", () => {
    let s = withStar({}, creep, 1, "2026-12-30");
    expect(nextSpeed(s, creep.id)).toBe(0.5);
    expect(withStar(s, creep, 1, "2026-12-31")).toBe(s);
    s = withStar(withStar(s, creep, 0.5, "2026-12-31"), creep, 0.75, "2027-01-01");
    expect(starsOf(s, creep.id)).toBe(3);
    expect(nextSpeed(s, creep.id)).toBeNull();
    expect(withStar({}, creep, 0.6, "2026-12-30")).toEqual({});
  });

  it("points to the unfinished song played last", () => {
    const s = withStar(withStar({}, creep, 0.5, "2026-12-30"), zombie, 0.5, "2026-12-31");
    expect(unfinishedSong(s)).toMatchObject({ id: zombie.id, next: 0.75 });
    expect(unfinishedSong({})).toBeNull();
  });

  it("joins two copies without losing a star", () => {
    const joined = joinStars(withStar({}, creep, 0.5, "a"), withStar(withStar({}, creep, 1, "b"), zombie, 1, "b"));
    expect(joined[creep.id]).toEqual({ title: "Creep", done: [0.5, 1], at: "b" });
    expect(starsOf(joined, zombie.id)).toBe(1);
  });

  it("carries stars earned before signing up into the account, whichever copy has more history", () => {
    const local = { ...blankProgress(), songStars: withStar({}, creep, 0.5, "a") };
    const account = { userId: "u", name: "U", payload: null };
    expect(starsOf(reconcileProgress(local, account).songStars, creep.id)).toBe(1);
    const cloud = cloudSnapshot({ ...blankProgress(), songStars: withStar({}, zombie, 1, "b") });
    const both = reconcileProgress(local, { ...account, payload: cloud }).songStars;
    expect([starsOf(both, creep.id), starsOf(both, zombie.id)]).toEqual([1, 1]);
    const old: Partial<typeof cloud> = { ...cloud };
    delete old.songStars;
    expect(starsOf(reconcileProgress(local, { ...account, payload: old }).songStars, creep.id)).toBe(1);
  });

  it("carries a song's stars through the address, sign-up included", () => {
    const s = withStar(withStar({}, creep, 0.5, "a"), creep, 1, "b");
    expect(hrefWithStars(s, creep.id)).toBe("/songs?song=hit-creep&stars=50-100");
    expect(hrefWithStars({}, creep.id)).toBe("/songs?song=hit-creep");
    const back = new URL(safeCallback(hrefWithStars(s, creep.id)), "http://x");
    expect(speedsIn(back.searchParams.get("stars"))).toEqual([0.5, 1]);
    expect(speedsIn("60-abc-75")).toEqual([0.75]);
    expect(speedsIn(null)).toEqual([]);
  });

  it("never gives one account another's stars", () => {
    const local = { ...blankProgress(), progressOwnerId: "other", songStars: withStar({}, creep, 0.5, "a") };
    expect(reconcileProgress(local, { userId: "u", name: "U", payload: null }).songStars).toEqual({});
  });
});
