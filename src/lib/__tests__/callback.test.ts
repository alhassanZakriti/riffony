import { describe, expect, it } from "vitest";
import { authHref, safeCallback, signedOutHref } from "@/lib/auth/callback";

describe("where people land after signing in", () => {
  it("keeps pages on this site", () => {
    for (const path of ["/fretboard", "/tempo?exercise=guess", "/app#top"]) expect(safeCallback(path)).toBe(path);
  });

  it("refuses anything a browser could read as another site", () => {
    for (const bad of [
      "https://evil.test", "//evil.test", "/\\evil.test", "/\t/evil.test", "/\n/evil.test", "\\/evil.test",
      "/.//evil.test", "/a/..//evil.test", "javascript:alert(1)", "evil.test", "", null, undefined, ["/tempo"],
    ])
      expect(safeCallback(bad)).toBe("/app");
  });

  it("never loops back to a sign-in page or an API", () => {
    for (const bad of ["/login", "/register?callbackUrl=/login", "/x/../login", "/api/auth/sign-out"])
      expect(safeCallback(bad)).toBe("/app");
  });
});

describe("where signed-out visitors go", () => {
  it("offers sign-in, and keeps the page they wanted", () => {
    for (const p of ["/app", "/settings", "/progress", "/admin"]) expect(signedOutHref(p)).toBe(authHref("/login", p));
    expect(signedOutHref("/admin", "?period=7d")).toBe("/login?callbackUrl=%2Fadmin%3Fperiod%3D7d");
  });
});
