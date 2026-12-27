import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isPrivatePage, PRIVATE_PAGES, PUBLIC_PAGES, UNLISTED_PAGES } from "@/lib/seo/pages";

const routes = readdirSync("src/app", { recursive: true, encoding: "utf8" })
  .map((f) => `/${f.replaceAll("\\", "/")}`)
  .filter((f) => f.endsWith("/page.tsx"))
  .map((f) => f.replace(/\/page\.tsx$/, "").replace(/\/\([^)]+\)/g, "") || "/");

describe("which pages are open", () => {
  it("has every page down as public, unlisted or private, and never as two of them", () => {
    for (const route of new Set(routes)) {
      const kinds = [PUBLIC_PAGES.some((p) => p.path === route), UNLISTED_PAGES.includes(route), isPrivatePage(route)];
      expect(kinds.filter(Boolean), `${route} belongs in one list in lib/seo/pages.ts`).toHaveLength(1);
    }
  });

  it("lists no page that doesn't exist", () => {
    for (const path of [...PUBLIC_PAGES.map((p) => p.path), ...UNLISTED_PAGES, ...PRIVATE_PAGES])
      expect(routes).toContain(path);
  });

  it("protects what is below a private page, but not pages that only start the same", () => {
    expect(isPrivatePage("/admin/users")).toBe(true);
    expect(isPrivatePage("/apple")).toBe(false);
  });
});

describe("what search results show", () => {
  it("gives every public page its own title and description, short enough to show whole", () => {
    const of = (key: "title" | "description") => PUBLIC_PAGES.map((p) => p[key]);
    expect(new Set(of("title")).size).toBe(PUBLIC_PAGES.length);
    expect(new Set(of("description")).size).toBe(PUBLIC_PAGES.length);
    for (const title of of("title")) expect(title.length).toBeLessThanOrEqual(60);
    for (const description of of("description")) expect(description.length).toBeLessThanOrEqual(160);
  });

  it("dates pages with real days", () => {
    for (const p of PUBLIC_PAGES) expect(new Date(p.updated).getTime()).toBeLessThanOrEqual(Date.now() + 86_400_000);
  });
});
