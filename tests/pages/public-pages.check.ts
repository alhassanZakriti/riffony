import { beforeAll, describe, expect, inject, it } from "vitest";
import { absoluteUrl, PUBLIC_PAGES, UNLISTED_PAGES } from "@/lib/seo/pages";

/*
 * What a signed-out visitor and a search engine get, read from the HTML the server sends.
 */

interface Page {
  status: number;
  html: string;
  titles: string[];
  descriptions: string[];
  canonicals: string[];
  h1s: string[];
  links: string[];
}

const site = inject("site");
const paths = PUBLIC_PAGES.map((p) => p.path);
const pages = new Map<string, Page>();

const get = (path: string) => fetch(site + path, { redirect: "manual" });

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#x27": "'", "#39": "'" };
const decode = (s: string) => s.replace(/&(#?\w+);/g, (all, name: string) => ENTITIES[name] ?? all);
const textOf = (html: string) => decode(html.replace(/<!--[^]*?-->|<[^>]+>/g, "")).trim();
const all = (html: string, pattern: RegExp) => [...html.matchAll(pattern)].map((m) => m[1]);
/** Attributes of every tag of one kind, whatever order they come in. */
const tags = (html: string, tag: string) =>
  all(html, new RegExp(`<${tag}\\s([^>]*)>`, "g")).map((attributes) =>
    Object.fromEntries([...attributes.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], decode(m[2])])),
  );

function read(status: number, source: string): Page {
  // Scripts repeat the page's text as data, which isn't markup.
  const html = source.replace(/<script\b[^]*?<\/script>/g, "");
  return {
    status,
    html: source,
    titles: all(html.replace(/<svg\b[^]*?<\/svg>/g, ""), /<title[^>]*>([^]*?)<\/title>/g).map(textOf),
    descriptions: tags(html, "meta").filter((t) => t.name === "description").map((t) => t.content ?? ""),
    canonicals: tags(html, "link").filter((t) => t.rel === "canonical").map((t) => t.href ?? ""),
    h1s: all(html, /<h1\b[^>]*>([^]*?)<\/h1>/g).map(textOf),
    links: tags(html, "a").map((t) => t.href ?? ""),
  };
}

beforeAll(async () => {
  await Promise.all(
    paths.map(async (path) => {
      const response = await get(path);
      pages.set(path, read(response.status, await response.text()));
    }),
  );
});

describe.each(paths)("%s", (path) => {
  const page = () => pages.get(path)!;

  it("opens without an account", () => expect(page().status).toBe(200));

  it("has one title of at most 60 characters", () => {
    expect(page().titles).toHaveLength(1);
    expect(page().titles[0]).not.toBe("");
    expect(page().titles[0].length, page().titles[0]).toBeLessThanOrEqual(60);
  });

  it("has one description of at most 155 characters", () => {
    expect(page().descriptions).toHaveLength(1);
    expect(page().descriptions[0]).not.toBe("");
    expect(page().descriptions[0].length, page().descriptions[0]).toBeLessThanOrEqual(155);
  });

  it("has one main heading", () => {
    expect(page().h1s).toHaveLength(1);
    expect(page().h1s[0]).not.toBe("");
  });

  it("names its own address as the canonical one", () => {
    expect(page().canonicals.map((u) => new URL(u).href)).toEqual([new URL(absoluteUrl(path)).href]);
  });

  it("has no open question left in the copy", () => expect(page().html).not.toContain("[CONFIRM"));
});

describe("across pages", () => {
  it.each(["titles", "descriptions", "h1s"] as const)("no two pages share %s", (key) => {
    const seen = paths.map((path) => pages.get(path)![key][0]?.toLowerCase());
    expect(seen.filter((value, i) => seen.indexOf(value) !== i)).toEqual([]);
  });

  it("no link leads to a missing page or to the sign-in page, except sign-in and sign-up links", async () => {
    const from = new Map<string, string>();
    for (const path of paths) {
      for (const href of pages.get(path)!.links) {
        const url = new URL(href, site + path);
        if (url.origin !== site || UNLISTED_PAGES.includes(url.pathname)) continue;
        from.set(url.pathname + url.search, path);
      }
    }
    expect(from.size).toBeGreaterThan(5);
    const broken = await Promise.all(
      [...from].map(async ([target, path]) => {
        const response = await get(target);
        const goesTo = response.headers.get("location") ?? "";
        const bad = response.status >= 400 || (goesTo && new URL(goesTo, site).pathname === "/login");
        return bad ? `${path} links to ${target}: ${response.status} ${goesTo}` : null;
      }),
    );
    expect(broken.filter(Boolean)).toEqual([]);
  });
});
