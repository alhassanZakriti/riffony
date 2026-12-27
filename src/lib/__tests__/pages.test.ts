import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isPrivatePage, LEARN, PRIVATE_PAGES, PUBLIC_PAGES, shareImage, SKILL_PAGES, TITLE_SUFFIX, UNLISTED_PAGES } from "@/lib/seo/pages";

const routes = readdirSync("src/app", { recursive: true, encoding: "utf8" })
  .map((f) => `/${f.replaceAll("\\", "/")}`)
  .filter((f) => f.endsWith("/page.tsx"))
  .map((f) => f.replace(/\/page\.tsx$/, "").replace(/\/\([^)]+\)/g, "") || "/");

describe("which pages are open", () => {
  it("has every page down as public, unlisted or private, and never as two of them", () => {
    for (const route of new Set(routes.filter((r) => !r.startsWith(LEARN)))) {
      const kinds = [PUBLIC_PAGES.some((p) => p.path === route), UNLISTED_PAGES.includes(route), isPrivatePage(route)];
      expect(kinds.filter(Boolean), `${route} belongs in one list in lib/seo/pages.ts`).toHaveLength(1);
    }
  });

  it("has a page to read and a page to train on for every skill", () => {
    const readable = routes.filter((r) => r.startsWith(LEARN)).map((r) => r.slice(LEARN.length));
    expect(readable.sort()).toEqual([...SKILL_PAGES].sort());
    for (const path of SKILL_PAGES) expect(PUBLIC_PAGES.map((p) => p.path)).toContain(path);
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
    for (const title of of("title")) expect((title + TITLE_SUFFIX).length).toBeLessThanOrEqual(60);
    for (const description of of("description")) expect(description.length).toBeLessThanOrEqual(155);
  });

  it("dates pages with real days", () => {
    for (const p of PUBLIC_PAGES) expect(new Date(p.updated).getTime()).toBeLessThanOrEqual(Date.now() + 86_400_000);
  });
});

describe("sharing pictures", () => {
  it("exist for every public page", () => {
    for (const { path } of PUBLIC_PAGES) expect(existsSync(join(process.cwd(), "public", shareImage(path))), path).toBe(true);
  });
});
