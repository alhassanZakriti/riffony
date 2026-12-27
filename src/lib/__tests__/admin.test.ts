import { describe, expect, it } from "vitest";
import { fillDays, firstDay, readRange } from "@/features/admin/range";
import { readOrigin } from "@/lib/visits/origin";
import { readOriginRequest, readStepRequest } from "@/lib/visits/record";

const at = "https://riffony.example/";

describe("where a visit came from", () => {
  it("names the site that linked here", () => {
    expect(readOrigin(at, "https://www.google.co.uk/")).toEqual({ source: "Google", campaign: null, path: "/" });
    expect(readOrigin(at, "https://l.instagram.com/?u=x").source).toBe("Instagram");
    expect(readOrigin(at, "https://t.co/abc").source).toBe("X");
    expect(readOrigin(at, "https://www.guitarforum.net/thread").source).toBe("guitarforum.net");
    expect(readOrigin(at, "https://netflix.com/").source).toBe("netflix.com");
  });

  it("prefers a campaign link over the referring site", () => {
    expect(readOrigin(`${at}pricing?utm_source=ig&utm_campaign=launch`, "https://t.co/a")).toEqual({
      source: "Instagram",
      campaign: "launch",
      path: "/pricing",
    });
  });

  it("treats our own pages, sign-in redirects and nothing at all as direct", () => {
    for (const from of ["", `${at}pricing`, "https://accounts.google.com/", "https://x.neonauth.eu.aws.neon.tech/", "junk"])
      expect(readOrigin(at, from).source).toBe("Direct");
  });
});

describe("visits from inside an app", () => {
  const instagram = "Mozilla/5.0 (iPhone) Mobile/15E148 Instagram 390.0";

  it("uses the app only when nothing else says where they came from", () => {
    expect(readOrigin(at, "", instagram).source).toBe("Instagram");
    expect(readOrigin(`${at}?utm_source=youtube`, "", instagram).source).toBe("YouTube");
    expect(readOrigin(at, "", "Mozilla/5.0 (Linux; Android 15; Pixel 9; wv) Mobile").source).toBe("Direct");
  });
});

describe("recording a step", () => {
  const request = (body: unknown, agent = "Mozilla/5.0 (iPhone) Mobile") =>
    new Request(`${at}api/funnel`, { method: "POST", headers: { "user-agent": agent }, body: JSON.stringify(body) });
  const step = { step: "try_started", tried: "fretboard", source: "YouTube" };

  it("keeps the step, the try, the source and the device", async () => {
    expect(await readStepRequest(request(step))).toEqual({ ...step, device: "Phone" });
  });

  it("ignores bots and steps we don't know", async () => {
    expect(await readStepRequest(request(step, "Googlebot/2.1"))).toBeNull();
    expect(await readStepRequest(request({ ...step, step: "account" }))).toBeNull();
    expect(await readStepRequest(request({ ...step, tried: "other" }))).toBeNull();
  });
});

describe("recording a visit", () => {
  const request = (headers: Record<string, string>, body: unknown = { source: "Google", campaign: null, path: "/" }) =>
    new Request(`${at}api/visits`, {
      method: "POST",
      headers: { "user-agent": "Mozilla/5.0 (iPhone) Mobile", ...headers },
      body: JSON.stringify(body),
    });

  it("adds country and device", async () => {
    expect(await readOriginRequest(request({ "x-vercel-ip-country": "MA" }))).toEqual({
      source: "Google", campaign: null, path: "/", country: "MA", device: "Phone",
    });
  });

  it("ignores bots, other sites and malformed bodies", async () => {
    expect(await readOriginRequest(request({ "user-agent": "Googlebot/2.1" }))).toBeNull();
    expect(await readOriginRequest(request({ "sec-fetch-site": "cross-site" }))).toBeNull();
    expect(await readOriginRequest(request({}, { source: "x".repeat(61), campaign: null, path: "/" }))).toBeNull();
    expect(await readOriginRequest(request({}, "nope"))).toBeNull();
  });
});

describe("periods", () => {
  const now = Date.parse("2026-12-27T15:00:00Z");

  it("falls back to 30 days", () => {
    expect(readRange("everything").value).toBe("30");
    expect(readRange(["7"]).value).toBe("30");
    expect(firstDay(readRange("7"), now)).toBe("2026-12-21");
    expect(firstDay(readRange("all"), now)).toBeNull();
  });

  it("shows quiet days as zero", () => {
    const days = fillDays([{ day: "2026-12-25", count: 2 }], "2026-12-24", now);
    expect(days.map((d) => d.count)).toEqual([0, 2, 0, 0]);
    expect(fillDays([{ day: "2026-12-26", count: 1 }], null, now)).toHaveLength(2);
    expect(fillDays([], null, now)).toEqual([{ day: "2026-12-27", count: 0 }]);
  });
});
