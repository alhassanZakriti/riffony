import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { audioOnly } from "@/features/admin/songs/dropped";
import { nameOfFile, readFileName, readId3 } from "@/features/admin/songs/names";
import { guessShare } from "@/features/admin/songs/use-importer";
import { HITS_LISTED, joinLists, keepOnly, listed, type ListedSong, meterOfSong, popularSongs, VIDEO_SONGS_LISTED } from "@/features/songs/catalog";
import { songSearchText } from "@/features/songs/library-text";
import { matchSongs } from "@/features/songs/match";
import { oembedAddress } from "@/features/songs/oembed-address";
import { STARTER_SONGS } from "@/features/songs/starters";
import { artistFromChannel, readTitle } from "@/features/songs/titles";
import { rowId } from "@/lib/db/library";
import { askTitle } from "@/lib/songs/oembed";
import { LibrarySongChange, NewLibrarySong } from "@/lib/songs/schema";

const { isAdmin, query } = vi.hoisted(() => ({ isAdmin: vi.fn(), query: vi.fn() }));
vi.mock("@/lib/auth/admin", () => ({ isAdmin }));
vi.mock("@/lib/auth/server", () => ({ auth: { getSession: async () => ({ data: { user: { id: "owner" } } }) } }));
vi.mock("@/lib/db/client", () => ({ sql: () => query }));

beforeEach(() => {
  isAdmin.mockReset().mockResolvedValue(false);
  query.mockReset().mockResolvedValue([]);
});
afterEach(() => void vi.unstubAllGlobals());

const missingTable = Object.assign(new Error('relation "library_songs" does not exist'), { code: "42P01" });

describe("what a page's title says", () => {
  it.each([
    ["Chuck Berry - Johnny B. Goode (Official Video)", "", "Johnny B. Goode", "Chuck Berry"],
    ["Elvis Presley - Jailhouse Rock (Official Music Video) [4K]", "", "Jailhouse Rock", "Elvis Presley"],
    ["The Beatles - Let It Be (Remastered 2009)", "", "Let It Be", "The Beatles"],
    ["Stand By Me - Remastered 2011", "Ben E. King", "Stand By Me", "Ben E. King"],
    ["Creep | Official Video | HD", "Radiohead", "Creep", "Radiohead"],
    ["Little Richard - Tutti Frutti (1957) HQ", "", "Tutti Frutti", "Little Richard"],
    ["Somebody - Some Song ft. Someone Else", "", "Some Song", "Somebody"],
    ["Somebody – Some Song (feat. Someone) (Lyrics)", "", "Some Song", "Somebody"],
    ["Johnny B. Goode", "Chuck Berry - Topic", "Johnny B. Goode", "Chuck Berry"],
    ["Hound Dog by Elvis Presley", "", "Hound Dog", "Elvis Presley"],
    ["The Rolling Stones “Paint It, Black” (Official Lyric Video)", "", "Paint It, Black", "The Rolling Stones"],
    ["(I Can’t Get No) Satisfaction", "", "(I Can’t Get No) Satisfaction", ""],
    ["Learning La Bamba 🎸 #guitar #oldies @someone", "", "Learning La Bamba", ""],
    ["Video Killed the Radio Star", "The Buggles", "Video Killed the Radio Star", "The Buggles"],
  ])("%s", (raw, channel, title, artist) => {
    expect(readTitle(raw, channel)).toEqual({ title, artist });
  });

  it("never ends up with nothing", () => {
    expect(readTitle("Lyrics").title).toBe("Lyrics");
    expect(readTitle("#fyp #guitar").title).not.toBe("");
  });

  it("reads artists out of channel names", () => {
    expect(["ChuckBerryVEVO", "Queen Official", "ABBA", "Elvis Presley - Topic"].map(artistFromChannel)).toEqual([
      "Chuck Berry",
      "Queen",
      "ABBA",
      "Elvis Presley",
    ]);
  });
});

describe("finding the song a title means", () => {
  const song = (title: string, artist: string, source: ListedSong["source"] = "chart"): ListedSong => ({
    id: `${title}-${artist}`,
    title,
    artist,
    source,
    chords: [],
    key: null,
  });
  const goode = song("Johnny B. Goode", "Chuck Berry");
  const hurtA = song("Hurt", "Nine Inch Nails");
  const hurtB = song("Hurt", "Timi Yuro");
  const grace = song("Amazing Grace", "Words 1779, tune 1829", "starter");
  const rock = song("Rock Around the Clock", "Bill Haley & His Comets");
  const all = [goode, hurtA, hurtB, grace, rock];
  const sure = (raw: string, channel = "") => matchSongs(readTitle(raw, channel), all).sure;

  it("is sure when title and artist agree, in any order and spelling", () => {
    expect(sure("Chuck Berry - Johnny B Goode (Live 1958)")).toBe(goode);
    expect(sure("Johnny B. Goode - Chuck Berry")).toBe(goode);
    expect(sure("Johnny B. Goode", "ChuckBerryVEVO")).toBe(goode);
    expect(sure("Bill Haley - Rock Around The Clock (1955) HD")).toBe(rock);
  });

  it("is sure of a title alone only when one song has it", () => {
    expect(sure("Johnny B. Goode")).toBe(goode);
    expect(sure("Hurt")).toBeNull();
    expect(matchSongs({ title: "Hurt", artist: "" }, all).maybe).toEqual([hurtA, hurtB]);
    expect(sure("Timi Yuro - Hurt")).toBe(hurtB);
  });

  it("asks when another artist sings it, except for traditional songs", () => {
    const cover = matchSongs(readTitle("Some Band - Johnny B. Goode"), all);
    expect(cover.sure).toBeNull();
    expect(cover.maybe).toEqual([goode]);
    expect(sure("Some Choir - Amazing Grace")).toBe(grace);
  });

  it("suggests a song named inside a longer caption", () => {
    expect(matchSongs(readTitle("how to play johnny b goode the easy way"), all)).toEqual({ sure: null, maybe: [goode] });
    expect(matchSongs(readTitle("it hurt so much today"), all).maybe).toEqual([]);
  });

  it("finds nothing for a song we don't have", () => {
    expect(matchSongs(readTitle("Nobody - No Such Song"), all)).toEqual({ sure: null, maybe: [] });
    expect(matchSongs({ title: "?!", artist: "" }, all).maybe).toEqual([]);
  });
});

describe("which addresses are ever asked", () => {
  const asked = (link: string) => {
    const address = oembedAddress(link);
    return address && [new URL(address).origin + new URL(address).pathname, new URL(address).searchParams.get("url")];
  };

  it("asks four sites, about an address put together from the song's id", () => {
    expect(asked("https://youtu.be/dQw4w9WgXcQ?si=1&next=http://10.0.0.1")).toEqual([
      "https://www.youtube.com/oembed",
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    ]);
    expect(asked("https://www.tiktok.com/@a.b/video/7212345678901234567?x=1")).toEqual([
      "https://www.tiktok.com/oembed",
      "https://www.tiktok.com/@/video/7212345678901234567",
    ]);
    expect(asked("https://open.spotify.com/intl-de/track/4uLU6hMCjMI75M1A2tKUQC?si=1")).toEqual([
      "https://open.spotify.com/oembed",
      "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC",
    ]);
    expect(asked("https://m.soundcloud.com/some-one/a-song?in=x")).toEqual([
      "https://soundcloud.com/oembed",
      "https://soundcloud.com/some-one/a-song",
    ]);
  });

  it.each([
    "https://www.instagram.com/reel/Cabc123/",
    "https://vm.tiktok.com/ZMabc/",
    "https://songs.example/play",
    "http://169.254.169.254/latest/meta-data",
    "http://localhost:3000/",
    "https://youtube.com@evil.example/watch?v=dQw4w9WgXcQ",
    "https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ",
    "https://soundcloud.com.evil.example/a/b",
    "https://soundcloud.com/a/sets/b",
    "https://open.spotify.com/playlist/37i9dQ",
    "file:///etc/passwd",
    "nonsense",
  ])("never asks for %s", (link) => expect(oembedAddress(link)).toBeNull());

  it("takes only a small, well-formed answer, and refuses redirects", async () => {
    const answer = vi.fn(async () => Response.json({ title: " Song ", author_name: "Someone", html: "<iframe>" }));
    vi.stubGlobal("fetch", answer);
    expect(await askTitle("https://www.youtube.com/oembed")).toEqual({ title: "Song", author: "Someone" });
    expect(answer).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ redirect: "error", signal: expect.any(AbortSignal) }));

    for (const bad of [
      async () => new Response("{", { status: 200 }),
      async () => new Response("nope", { status: 404 }),
      async () => Response.json({ title: 4 }),
      async () => Response.json({ title: "x".repeat(70_000) }),
      () => Promise.reject(new DOMException("", "TimeoutError")),
    ]) {
      vi.stubGlobal("fetch", bad);
      expect(await askTitle("https://www.youtube.com/oembed")).toBeNull();
    }
  });
});

const request = (method: string, body?: unknown, headers: Record<string, string> = {}, path = "songs") =>
  new Request(`https://riffony.example/api/${path}`, { method, headers, ...(body !== undefined && { body: JSON.stringify(body) }) });
const context = { params: Promise.resolve({ id: "lib-0b0e3c4e-1111-4222-8333-444455556666" }) };
const song = { title: "A song", artist: "Someone", timeline: STARTER_SONGS[0].timeline };

describe("who may change the library", () => {
  const load = async () => {
    const all = await import("@/app/api/admin/songs/route");
    const one = await import("@/app/api/admin/songs/[id]/route");
    const requests = await import("@/app/api/admin/songs/requests/route");
    return [
      ["list", (h = {}) => all.GET(request("GET", undefined, h))],
      ["add", (h = {}) => all.POST(request("POST", song, h))],
      ["open", (h = {}) => one.GET(request("GET", undefined, h), context)],
      ["change", (h = {}) => one.PATCH(request("PATCH", { status: "published" }, h), context)],
      ["delete", (h = {}) => one.DELETE(request("DELETE", undefined, h), context)],
      ["drop a request", (h = {}) => requests.DELETE(request("DELETE", { key: "a" }, h))],
    ] as [string, (headers?: Record<string, string>) => Promise<Response>][];
  };

  it("nobody but admins, who are never told apart from a missing page", async () => {
    for (const [name, call] of await load()) expect((await call()).status, name).toBe(404);
    expect(query).not.toHaveBeenCalled();
  });

  it("not an admin's browser when another site sends the request", async () => {
    isAdmin.mockResolvedValue(true);
    for (const [name, call] of await load()) expect((await call({ "sec-fetch-site": "cross-site" })).status, name).toBe(404);
    expect(query).not.toHaveBeenCalled();
  });

  it("admins, who are told when the tables aren't there", async () => {
    isAdmin.mockResolvedValue(true);
    query.mockResolvedValue([{ id: "0b0e3c4e-1111-4222-8333-444455556666", title: "A", artist: "" }]);
    for (const [name, call] of await load()) expect((await call()).status, name).toBeLessThan(300);
    query.mockRejectedValue(missingTable);
    for (const [name, call] of await load()) expect((await call()).status, name).toBe(503);
  });
});

describe("when the library isn't there", () => {
  const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
  afterEach(() => void quiet.mockClear());

  it("lists no songs and stays calm about missing tables", async () => {
    const { GET } = await import("@/app/api/songs/route");
    query.mockRejectedValue(missingTable);
    const response = await GET(request("GET"));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ songs: [], more: false });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(quiet).not.toHaveBeenCalled();
  });

  it("does the same when the database is down, and says so in the log", async () => {
    const { GET } = await import("@/app/api/songs/route");
    query.mockRejectedValue(new Error("connection refused"));
    expect(await (await GET(request("GET"))).json()).toEqual({ songs: [], more: false });
    expect(quiet).toHaveBeenCalledOnce();
  });

  it("answers for one song and for a request with an error the page can show", async () => {
    const one = await import("@/app/api/songs/[id]/route");
    const { POST } = await import("@/app/api/songs/requests/route");
    query.mockRejectedValue(missingTable);
    expect((await one.GET(request("GET"), context)).status).toBe(503);
    const ask = () => POST(request("POST", { title: "Later", artist: "" }, { "x-real-ip": "9.9.9.9" }));
    expect((await ask()).status).toBe(503);
    // A request that failed may be sent again.
    query.mockResolvedValue([]);
    expect((await ask()).status).toBe(204);
    expect(query).toHaveBeenCalledTimes(3);
  });
});

describe("requests", () => {
  it("count once for each visitor and song, however it is written", async () => {
    const { POST } = await import("@/app/api/songs/requests/route");
    const ask = (title: string, ip: string) => POST(request("POST", { title }, { "x-real-ip": ip }));
    for (const title of ["Creep", "creep!", "CREEP"]) expect((await ask(title, "1.1.1.1")).status).toBe(204);
    expect(query).toHaveBeenCalledTimes(1);
    await ask("Creep", "2.2.2.2");
    expect(query).toHaveBeenCalledTimes(2);
    // Nothing about the visitor is handed to the database.
    expect(JSON.stringify(query.mock.calls)).not.toMatch(/1\.1\.1\.1|2\.2\.2\.2/);
  });

  it("are limited, and need a name", async () => {
    const { POST } = await import("@/app/api/songs/requests/route");
    const ask = (title: string) => POST(request("POST", { title }, { "x-real-ip": "3.3.3.3" }));
    expect((await ask("  ")).status).toBe(400);
    for (let i = 0; i < 9; i++) await ask(`Song ${i}`);
    expect((await ask("One more")).status).toBe(429);
  });
});

describe("what may be saved", () => {
  it("accepts every song that comes with the app", () => {
    for (const { title, artist, timeline } of STARTER_SONGS) expect(NewLibrarySong.safeParse({ title, artist, timeline }).success, title).toBe(true);
  });

  it("tidies links and refuses anything that isn't one", () => {
    expect(NewLibrarySong.parse({ ...song, links: ["https://youtu.be/dQw4w9WgXcQ?si=1"] }).links).toEqual([
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    ]);
    expect(NewLibrarySong.safeParse({ ...song, links: ["javascript:alert(1)"] }).success).toBe(false);
  });

  it("refuses broken timelines and empty changes", () => {
    const { timeline } = song;
    const [first, second] = timeline.spans;
    for (const spans of [[], [second, first], [{ ...first, endMs: first.startMs }], [{ ...first, chord: { root: 12, quality: "maj" } }]])
      expect(NewLibrarySong.safeParse({ ...song, timeline: { ...timeline, spans } }).success).toBe(false);
    expect(LibrarySongChange.safeParse({}).success).toBe(false);
    expect(LibrarySongChange.safeParse({ status: "live" }).success).toBe(false);
  });

  it("takes only its own ids to the database", () => {
    expect(rowId("lib-0b0e3c4e-1111-4222-8333-444455556666")).toBe("0b0e3c4e-1111-4222-8333-444455556666");
    for (const id of ["0b0e3c4e-1111-4222-8333-444455556666", "lib-1", "hit-creep", "lib-' OR 1=1"]) expect(rowId(id)).toBeNull();
  });
});

describe("lists", () => {
  const published = (hit: ListedSong): ListedSong => ({ ...hit, id: "lib-x", title: hit.title.toUpperCase(), source: "library", checked: true });
  const hit = HITS_LISTED[0];
  const copy = published(hit);

  it("show a published song in place of the chart it came from", () => {
    const songs = popularSongs([copy]);
    expect(songs).toHaveLength(HITS_LISTED.length);
    expect(songs[0]).toBe(copy);
    expect(joinLists([hit], [copy])).toEqual([hit]);
  });

  it("keep songs without barre chords, or rock and roll", () => {
    const easy = keepOnly("easy", STARTER_SONGS.map(listed)).map((s) => s.title);
    expect(easy).toContain("Amazing Grace");
    expect(easy).not.toContain("House of the Rising Sun");
    const goode = published(HITS_LISTED.find((s) => s.title === "Johnny B. Goode")!);
    expect(keepOnly("rock-and-roll", popularSongs([goode]))[0]).toBe(goode);
    expect(keepOnly("all", HITS_LISTED)).toHaveLength(HITS_LISTED.length);
  });

  it("look songs up without brackets, accents or The", () => {
    expect(songSearchText("The Song (Live)", "Beyoncé & Co")).toBe("song beyonce co");
  });

  it("count 6/8 in two", () => {
    expect(meterOfSong({ ...STARTER_SONGS[0], id: "lib-x", meter: "6/8" })).toEqual({ name: "6/8", beats: 2 });
    expect(meterOfSong({ ...STARTER_SONGS[0], id: "lib-x", meter: "3/4" })?.beats).toBe(3);
    expect(meterOfSong({ ...STARTER_SONGS[0], id: "lib-x" })).toBeNull();
  });
});

describe("what a song file is called", () => {
  const latin = (s: string) => [0, ...[...s].map((c) => c.charCodeAt(0))];
  const utf16 = (s: string) => [1, 0xff, 0xfe, ...[...s].flatMap((c) => [c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8]), 0, 0];
  const frame = (id: string, data: number[], version: number) => [
    ...[...id].map((c) => c.charCodeAt(0)),
    ...(version === 2 ? [0, 0, data.length] : [0, 0, data.length >> 7, data.length & 127, 0, 0]),
    ...data,
  ];
  const tag = (version: number, ...frames: number[][]) => {
    const body = frames.flat();
    return Uint8Array.from([0x49, 0x44, 0x33, version, 0, 0, 0, 0, body.length >> 7, body.length & 127, ...body]);
  };

  it("is read from its tag in every version", () => {
    const goode = { title: "Johnny B. Goode", artist: "Chuck Berry" };
    expect(readId3(tag(3, frame("TPE1", latin("Chuck Berry"), 3), frame("TIT2", utf16("Johnny B. Goode"), 3)))).toEqual(goode);
    expect(readId3(tag(4, frame("TIT2", [3, ...new TextEncoder().encode("Café")], 4))).title).toBe("Café");
    expect(readId3(tag(2, frame("TT2", latin("Johnny B. Goode"), 2), frame("TP1", latin("Chuck Berry"), 2)))).toEqual(goode);
  });

  it("is left empty by a tag that is missing, cut short or nonsense", () => {
    const none = { title: "", artist: "" };
    expect(readId3(new Uint8Array(0))).toEqual(none);
    expect(readId3(new TextEncoder().encode("RIFF....WAVEfmt "))).toEqual(none);
    expect(readId3(tag(3, frame("TIT2", latin("Cut short"), 3)).subarray(0, 24))).toEqual(none);
    expect(readId3(Uint8Array.from({ length: 200 }, (_, i) => (i < 3 ? [0x49, 0x44, 0x33][i] : i === 3 ? 3 : 0xff)))).toEqual(none);
  });

  it("falls back to the file's name", async () => {
    expect(readFileName("03 - Chuck Berry - Maybellene (Remastered).mp3")).toEqual({ title: "Maybellene", artist: "Chuck Berry" });
    expect(readFileName("La_Bamba.wav")).toEqual({ title: "La Bamba", artist: "" });
    expect(await nameOfFile(new File(["no tag"], "Ritchie Valens - Donna.mp3"))).toEqual({ title: "Donna", artist: "Ritchie Valens" });
  });

  it("only counts for audio, in the order of a folder", () => {
    const files = ["10 b.mp3", "2 a.MP3", "cover.jpg", ".hidden.mp3", "c.flac"].map((n) => new File([], n));
    expect(audioOnly(files).map((f) => f.name)).toEqual(["2 a.MP3", "10 b.mp3", "c.flac"]);
  });
});

describe("how sure the app was", () => {
  it("is the share of the music, gaps left out", () => {
    const span = (startMs: number, endMs: number, confidence: number, heard = true) => ({
      startMs,
      endMs,
      confidence,
      chord: heard ? ({ root: 0, quality: "maj" } as const) : null,
    });
    const timeline = { ...song.timeline, spans: [span(0, 3000, 0.9), span(3000, 4000, 0.2), span(4000, 9000, 0, false)] };
    expect(guessShare(timeline)).toBe(0.25);
    expect(guessShare({ ...timeline, spans: [] })).toBe(0);
  });
});

describe("songs from our videos", () => {
  it("lists every one, with chords, the newest first", () => {
    expect(VIDEO_SONGS_LISTED).toHaveLength(8);
    expect(VIDEO_SONGS_LISTED[0].title).toBe("Canon in D");
    for (const song of VIDEO_SONGS_LISTED) expect(song.chords.length).toBeGreaterThan(2);
  });
});
