import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchAudioFile, SongError, titleFromFile } from "@/features/songs/audio-file";
import { strums } from "@/features/songs/player";
import { practiceFor, rememberPractice } from "@/features/songs/preferences";
import { joinChunks, packChunk, soundStart } from "@/features/songs/samples";
import { VideoClock, readTikTok, youtubeProblem } from "@/features/songs/embed";
import { findLink, linkOf, songForLink } from "@/features/songs/links";
import { findSongs, songsterrSearch } from "@/features/songs/search";
import { meterOf, STARTER_SONGS } from "@/features/songs/starters";
import { dropSong, keepSong, loadSongs, type SongBackend } from "@/features/songs/storage";
import { canHearTabs, describeTabError, tabProblem } from "@/features/songs/tab-audio";
import {
  beatAt,
  beatGrid,
  chordsUsed,
  correctChord,
  foldLoop,
  loopBetween,
  nextChange,
  readBars,
  spanAt,
  timelineFromBars,
} from "@/features/songs/timeline";
import { chordName } from "@/lib/chords/theory";
import type { Song, Timeline } from "@/lib/chords/types";

const names = (t: Timeline) => t.spans.map((s) => (s.chord ? chordName(s.chord) : "-"));
const titles = (query: string) => findSongs(query, STARTER_SONGS).map((s) => s.title);

function write(text: string, bpm = 60, beatsPerBar = 4): Timeline {
  const read = readBars(text);
  if ("unknown" in read) throw new Error(read.unknown);
  return timelineFromBars(read.bars, { bpm, beatsPerBar });
}

describe("finding a song", () => {
  it("ignores case, accents and punctuation", () => {
    expect(titles("oh susanna")).toEqual(["Oh! Susanna"]);
    expect(titles("SHE'LL BE")).toEqual(["She’ll Be Coming ’Round the Mountain"]);
    expect(findSongs("beyonce", [{ title: "Halo", artist: "Beyoncé" }])).toHaveLength(1);
  });

  it("matches the start of each word, in any order, and puts the closest title first", () => {
    expect(titles("grace amaz")).toEqual(["Amazing Grace"]);
    expect(titles("mazing")).toEqual([]);
    const songs = ["Let It Home", "Home on the Range", "Home"].map((title) => ({ title, artist: "" }));
    expect(findSongs("home", songs).map((s) => s.title)).toEqual(["Home", "Home on the Range", "Let It Home"]);
  });

  it("finds nothing for an empty search or only punctuation", () => {
    expect(titles("  ")).toEqual([]);
    expect(titles("!?")).toEqual([]);
  });
});

describe("links", () => {
  it("accepts web links, on their own or in shared text", () => {
    expect(findLink("https://www.youtube.com/watch?v=abc")).toMatchObject({
      href: "https://www.youtube.com/watch?v=abc",
      site: "YouTube",
    });
    expect(findLink("Listen to this! https://vm.tiktok.com/xyz/")?.site).toBe("TikTok");
    expect(findLink("youtu.be/abc")?.href).toBe("https://youtu.be/abc");
  });

  it("names the site a link really leads to", () => {
    expect(findLink("https://youtube.com@evil.example/x")?.site).toBe("evil.example");
  });

  it("never makes a link of anything else", () => {
    for (const text of ["javascript:alert(1)", "data:text/html,hi", "file:///etc/passwd", "Re: Stacks", "Mr. Brightside", "AC/DC", "https://"])
      expect(findLink(text), text).toBeNull();
  });

  it("keeps a title in one piece in the Songsterr address", () => {
    expect(new URL(songsterrSearch(" Rock & Roll #1? ")).searchParams.get("pattern")).toBe("Rock & Roll #1?");
  });
});

describe("typed chords", () => {
  it("gives each chord a bar, or shares a bar between lines", () => {
    const plain = write("G D, Em\nC");
    expect(names(plain)).toEqual(["G", "D", "Em", "C"]);
    expect(plain.spans.map((s) => s.startMs)).toEqual([0, 4000, 8000, 12000]);
    const lined = write("G | C D | G . . D7");
    expect(names(lined)).toEqual(["G", "C", "D", "G", "D7"]);
    expect(lined.spans.map((s) => s.startMs)).toEqual([0, 4000, 6000, 8000, 11000]);
    expect(lined.durationMs).toBe(12000);
  });

  it("joins a chord held over several bars and keeps gaps", () => {
    expect(names(write("G G N.C. G"))).toEqual(["G", "-", "G"]);
  });

  it("says which word is not a chord", () => {
    expect(readBars("G Hello C")).toEqual({ unknown: "Hello" });
  });
});

describe("starter songs", () => {
  it("has about twenty, each with its own id", () => {
    expect(STARTER_SONGS).toHaveLength(21);
    expect(new Set(STARTER_SONGS.map((s) => s.id)).size).toBe(21);
  });

  it.each(STARTER_SONGS.map((s) => [s.title, s] as const))("%s is a whole, unbroken timeline", (_, { id, timeline }) => {
    const { spans, beatsMs, durationMs } = timeline;
    expect(spans[0].startMs).toBe(0);
    expect(spans.at(-1)!.endMs).toBeCloseTo(durationMs);
    spans.forEach((s, i) => {
      expect(s.chord).not.toBeNull();
      expect(s.confidence).toBe(1);
      expect(s.endMs).toBeGreaterThan(s.startMs);
      if (i) expect(s.startMs).toBe(spans[i - 1].endMs);
      // Every change falls on a beat.
      expect(beatsMs.some((b) => Math.abs(b - s.startMs) < 0.01)).toBe(true);
    });
    expect(beatsMs.length % meterOf(id)!.beats).toBe(0);
    expect(durationMs).toBeGreaterThan(20_000);
    // Each one starts or ends at home.
    expect([spans[0].chord!.root, spans.at(-1)!.chord!.root]).toContain(timeline.key!.root);
  });
});

describe("fixing a chord", () => {
  const heard: Timeline = { ...write("G D G C"), spans: write("G D G C").spans.map((s) => ({ ...s, confidence: 0.3 })) };
  const em = { root: 4, quality: "min" } as const;

  it("changes one, and stops calling it a guess", () => {
    const fixed = correctChord(heard, 0, em, false);
    expect(names(fixed)).toEqual(["Em", "D", "G", "C"]);
    expect(fixed.spans.map((s) => s.confidence)).toEqual([1, 0.3, 0.3, 0.3]);
    expect(names(heard)).toEqual(["G", "D", "G", "C"]);
  });

  it("changes every one that sounded the same", () => {
    expect(names(correctChord(heard, 2, em, true))).toEqual(["Em", "D", "Em", "C"]);
    expect(names(correctChord(heard, 2, null, true))).toEqual(["-", "D", "-", "C"]);
  });

  it("leaves the song alone when there is no such chord", () => {
    expect(correctChord(heard, 9, em, true)).toBe(heard);
  });

  it("lists the chords by how long they last", () => {
    expect(chordsUsed(heard).map((c) => chordName(c))).toEqual(["G", "D", "C"]);
  });
});

describe("following a song", () => {
  const song = write("G D D N.C. D C");

  it("finds the chord at any time", () => {
    expect([-1, 0, 3999, 4000, 99_999].map((ms) => spanAt(song.spans, ms))).toEqual([-1, 0, 0, 1, 4]);
  });

  it("looks past gaps and repeats for the next change", () => {
    expect(nextChange(song.spans, 0)).toBe(1);
    expect(nextChange(song.spans, 1)).toBe(4);
    expect(nextChange(song.spans, 4)).toBe(-1);
    expect(nextChange(song.spans, -1)).toBe(0);
  });

  it("counts beats evenly, past both ends, with or without beats of its own", () => {
    expect(beatAt([500, 1000, 2000], 1500)).toBe(1.5);
    expect(beatAt([500, 1000, 2000], 0)).toBe(-1);
    expect(beatAt([500, 1000, 2000], 3000)).toBe(3);
    const without = beatGrid({ ...song, beatsMs: [], bpm: null });
    expect(beatAt(without, 1200)).toBe(2);
  });
});

describe("loops", () => {
  const song = write("G D Em C");

  it("run from the first chord to the end of the last, in either order", () => {
    const loop = { startMs: 4000, endMs: 12000 };
    expect(loopBetween(song.spans, 1, 2)).toEqual(loop);
    expect(loopBetween(song.spans, 2, 1)).toEqual(loop);
    expect(loopBetween(song.spans, 3, 3)).toEqual({ startMs: 12000, endMs: 16000 });
  });

  it("come round again and again", () => {
    const loop = { startMs: 4000, endMs: 12000 };
    expect([1000, 11_999, 12_000, 13_000, 21_000].map((ms) => foldLoop(ms, loop))).toEqual([1000, 11_999, 4000, 5000, 5000]);
    expect(foldLoop(99_999, null)).toBe(99_999);
  });

  it("sound a chord on each change and each beat, inside the loop only", () => {
    const hits = strums(song, 4000, 12000);
    expect(hits.map((h) => h.ms)).toEqual([4000, 5000, 6000, 7000, 8000, 9000, 10_000, 11_000]);
    expect(hits.filter((h) => h.change).map((h) => chordName(h.chord))).toEqual(["D", "Em"]);
  });

  it("sound the chord straight away when started halfway through it, and stay silent in gaps", () => {
    expect(strums(song, 4500, 6000).map((h) => h.ms)).toEqual([4500, 5000]);
    expect(strums(write("N.C. G"), 0, 4000)).toEqual([]);
  });
});

describe("keeping songs on the device", () => {
  const song = STARTER_SONGS[0];
  const refuse = () => Promise.reject(new DOMException("No room", "QuotaExceededError"));
  const broken: SongBackend = { all: refuse, put: refuse, remove: refuse };

  it("carries on when the device refuses", async () => {
    expect(await loadSongs(broken)).toEqual([]);
    expect(await keepSong(song, broken)).toBe(false);
    expect(await dropSong(song.id, broken)).toBe(false);
  });

  it("carries on where there is no storage at all, as in this test", async () => {
    expect(await loadSongs()).toEqual([]);
    expect(await keepSong(song)).toBe(false);
  });

  it("gives back what was kept, newest first, and skips anything broken", async () => {
    const disk = new Map<string, unknown>([["bad", { id: "bad" }], ["worse", null]]);
    const backend: SongBackend = {
      all: async () => [...disk.values()],
      put: async (s) => void disk.set(s.id, s),
      remove: async (id) => void disk.delete(id),
    };
    const older: Song = { ...song, id: "older", createdAt: 1 };
    const newer: Song = { ...song, id: "newer", createdAt: 2 };
    expect(await keepSong(older, backend)).toBe(true);
    await keepSong(newer, backend);
    expect((await loadSongs(backend)).map((s) => s.id)).toEqual(["newer", "older"]);
    await dropSong("newer", backend);
    expect((await loadSongs(backend)).map((s) => s.id)).toEqual(["older"]);
  });
});

describe("sound", () => {
  const rate = 1000;
  const make = (quietSeconds: number, loudSeconds: number) =>
    Float32Array.from({ length: (quietSeconds + loudSeconds) * rate }, (_, i) => (i < quietSeconds * rate ? 0.0005 : 0.2) * Math.sin(i));

  it("starts where the music does", () => {
    expect(soundStart({ samples: make(2, 5), sampleRate: rate })).toBe(2000);
    expect(soundStart({ samples: make(0, 5), sampleRate: rate })).toBe(0);
  });

  it("isn't fooled by a knock before the song", () => {
    const samples = make(2, 5);
    samples.fill(0.9, 500, 540);
    expect(soundStart({ samples, sampleRate: rate })).toBe(2000);
  });

  it("knows a silent recording", () => {
    expect(soundStart({ samples: make(5, 0), sampleRate: rate })).toBe(-1);
    expect(soundStart({ samples: new Float32Array(0), sampleRate: rate })).toBe(-1);
  });

  it("survives being packed and put back together", () => {
    const joined = joinChunks([packChunk(Float32Array.of(0, 0.5)), packChunk(Float32Array.of(-1, 2))]);
    expect([...joined].map((v) => Math.round(v * 100) / 100)).toEqual([0, 0.5, -1, 1]);
  });

  it("makes a title out of a file name", () => {
    expect(titleFromFile("02 - My_song.mp3")).toBe("My song");
    expect(titleFromFile("99 Red Balloons.m4a")).toBe("99 Red Balloons");
  });
});

describe("the same song, however its link is written", () => {
  const key = (text: string) => findLink(text)?.key;

  it.each([
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s&si=abc",
    "https://youtu.be/dQw4w9WgXcQ?si=xyz",
    "https://m.youtube.com/shorts/dQw4w9WgXcQ?feature=share",
    "https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=RD",
    "youtube.com/embed/dQw4w9WgXcQ",
  ])("YouTube: %s", (text) => {
    expect(findLink(text)).toMatchObject({
      href: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      site: "YouTube",
      embed: { site: "youtube", id: "dQw4w9WgXcQ" },
    });
  });

  it("TikTok, Instagram and Spotify", () => {
    expect(findLink("https://www.tiktok.com/@some.one/video/7212345678901234567?is_from_webapp=1&_r=1")).toMatchObject({
      href: "https://www.tiktok.com/@some.one/video/7212345678901234567",
      embed: { site: "tiktok", id: "7212345678901234567" },
    });
    expect(key("https://m.tiktok.com/v/7212345678901234567.html")).toBe("tiktok:7212345678901234567");
    // A short link doesn't say which video it is.
    expect(findLink("https://vm.tiktok.com/ZMabc/?k=1")).toMatchObject({ href: "https://vm.tiktok.com/ZMabc/", embed: null });
    expect(key("https://www.instagram.com/reel/Cabc_1-2/?igsh=xx")).toBe(key("https://instagram.com/p/Cabc_1-2"));
    expect(key("https://open.spotify.com/intl-de/track/4uLU6?si=1")).toBe(key("https://open.spotify.com/track/4uLU6"));
  });

  it("other sites lose what only tracks people and keep the rest", () => {
    expect(findLink("https://songs.example/play?utm_source=x&b=2&a=1&fbclid=9")?.href).toBe("https://songs.example/play?b=2&a=1");
    expect(key("http://www.songs.example/play/?b=2&a=1")).toBe(key("https://songs.example/play?a=1&b=2"));
    expect(key("https://songs.example/play?id=1")).not.toBe(key("https://songs.example/play?id=2"));
  });

  it("isn't fooled by a name that only looks like a known site", () => {
    expect(findLink("https://notyoutube.com/watch?v=dQw4w9WgXcQ")).toMatchObject({ site: "notyoutube.com", embed: null });
    expect(findLink("https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ")?.embed).toBeNull();
    expect(findLink("https://www.youtube.com/watch?v=short")?.embed).toBeNull();
  });

  it("knows a link to an audio file", () => {
    expect(findLink("https://files.example/a/song.MP3?x=1")?.isAudio).toBe(true);
    expect(findLink("https://files.example/song.mp3/page")?.isAudio).toBe(false);
  });

  it("finds the song saved for a link, past older songs without one", () => {
    const old = STARTER_SONGS[0];
    const linked: Song = { ...old, id: "linked", link: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" };
    const bad = { ...old, id: "bad", link: "javascript:alert(1)" };
    expect(songForLink(findLink("https://youtu.be/dQw4w9WgXcQ")!, [old, bad, linked])).toBe(linked);
    expect(songForLink(findLink("https://youtu.be/aaaaaaaaaaa")!, [old, bad, linked])).toBeNull();
    expect(linkOf(bad)).toBeNull();
  });

  it("still loads songs saved before links were kept", async () => {
    const old = { ...STARTER_SONGS[0], id: "old" };
    const backend: SongBackend = { all: async () => [old], put: async () => {}, remove: async () => {} };
    const [loaded] = await loadSongs(backend);
    expect(loaded).toEqual(old);
    expect(linkOf(loaded)).toBeNull();
  });
});

describe("sharing a tab", () => {
  const stream = (audio: string | null, surface = "browser") =>
    ({
      getAudioTracks: () => (audio ? [{ readyState: audio }] : []),
      getVideoTracks: () => [{ getSettings: () => ({ displaySurface: surface }) }],
    }) as unknown as MediaStream;

  it("says what to do when there is no sound", () => {
    expect(tabProblem(stream("live"))).toBeNull();
    expect(tabProblem(stream(null))).toContain("Also share tab audio");
    expect(tabProblem(stream("ended"))).toContain("Also share tab audio");
    expect(tabProblem(stream(null, "window"))).toContain("pick the browser tab");
    expect(tabProblem(stream(null, "monitor"))).toContain("pick the browser tab");
  });

  it("explains a cancelled or refused request", () => {
    expect(describeTabError(new DOMException("", "NotAllowedError"))).toContain("No tab was shared");
    expect(describeTabError(new DOMException("", "NotReadableError"))).toContain("screen recording");
    expect(describeTabError(new SongError("As it is."))).toBe("As it is.");
    expect(describeTabError(new Error("?"))).toContain("try again");
  });

  it("is only offered where a tab's sound can be heard", () => {
    const nav = (userAgent: string, constraints: object, getDisplayMedia: unknown = () => {}) =>
      ({ userAgent, mediaDevices: { getDisplayMedia, getSupportedConstraints: () => constraints } }) as unknown as Navigator;
    const chrome = { suppressLocalAudioPlayback: true };
    expect(canHearTabs(nav("Chrome", chrome))).toBe(true);
    expect(canHearTabs(nav("Firefox", {}))).toBe(false);
    expect(canHearTabs(nav("Android Mobile Chrome", chrome))).toBe(false);
    expect(canHearTabs({ userAgent: "Old" } as Navigator)).toBe(false);
  });
});

describe("following a video", () => {
  it("runs smoothly between reports and stops with the video", () => {
    let now = 0;
    const clock = new VideoClock(() => now);
    clock.report(10);
    expect(clock.read()).toBe(10);
    clock.setPlaying(true);
    now = 200;
    expect(clock.read()).toBeCloseTo(10.2);
    // A slightly late report bends the clock and doesn't jerk it back.
    clock.report(10.1);
    expect(clock.read()).toBeCloseTo(10.18);
    clock.setPlaying(false);
    now = 5000;
    expect(clock.read()).toBeCloseTo(10.18);
  });

  it("keeps to the speed, takes real jumps, and waits for a stalled player", () => {
    let now = 0;
    const clock = new VideoClock(() => now);
    clock.setPlaying(true);
    clock.setSpeed(0.5);
    now = 1000;
    expect(clock.read()).toBeCloseTo(0.5);
    clock.report(60);
    expect(clock.read()).toBe(60);
    now = 60_000;
    expect(clock.read()).toBeCloseTo(60.75);
  });

  it("ignores the old place just after a jump", () => {
    let now = 0;
    const clock = new VideoClock(() => now);
    clock.report(50);
    clock.jump(5);
    now = 100;
    clock.report(50.1);
    expect(clock.read()).toBe(5);
    now = 3000;
    clock.report(50.2);
    expect(clock.read()).toBe(50.2);
  });

  it("reads TikTok's messages and nothing else", () => {
    const from = (type: string, value?: unknown) => readTikTok({ "x-tiktok-player": true, type, value });
    expect(from("onPlayerReady")).toEqual({ type: "ready" });
    expect(from("onCurrentTime", { currentTime: 1.5, duration: 9 })).toEqual({ type: "time", seconds: 1.5 });
    expect(from("onStateChange", 1)).toEqual({ type: "state", state: 1 });
    expect(from("onPlayerError", { errorCode: 1001 })).toMatchObject({ type: "problem" });
    expect(from("onPlayerError", { errorCode: 3002 })).toBeNull();
    expect(from("onCurrentTime", null)).toBeNull();
    for (const other of [null, "text", 4, {}, { type: "onPlayerReady" }]) expect(readTikTok(other)).toBeNull();
  });

  it("says why a YouTube video can't be played", () => {
    expect(youtubeProblem(150)).toContain("owner");
    expect(youtubeProblem(100)).toContain("removed");
    expect(youtubeProblem(153)).toContain("could not play");
  });
});

describe("how a song is practised", () => {
  const usual = { capo: 0, steps: 0, speed: 1, videoStartMs: 0 };

  it("is remembered for each song, and survives storage that refuses or holds nonsense", () => {
    expect(practiceFor("a")).toEqual(usual);
    rememberPractice("a", { ...usual, capo: 3 });
    const disk = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => disk.get(k) ?? null, setItem: (k: string, v: string) => disk.set(k, v) });
    const mine = { capo: 2, steps: -3, speed: 0.75, videoStartMs: -400 };
    rememberPractice("a", mine);
    rememberPractice("b", { ...usual, capo: 1 });
    expect(practiceFor("a")).toEqual(mine);
    expect(practiceFor("c")).toEqual(usual);
    rememberPractice("a", usual);
    expect(JSON.parse([...disk.values()][0])).toHaveLength(1);
    disk.set("riffony-songs-practice", '[["a",{"capo":99,"speed":"fast","steps":null}],7]');
    expect(practiceFor("a")).toEqual(usual);
    disk.set("riffony-songs-practice", "{oops");
    expect(practiceFor("a")).toEqual(usual);
    vi.unstubAllGlobals();
  });
});

describe("a link to an audio file", () => {
  const signal = new AbortController().signal;
  const answer = (make: () => Promise<Response>) => vi.stubGlobal("fetch", make);
  afterEach(() => void vi.unstubAllGlobals());

  it("becomes a file where the site allows it", async () => {
    answer(async () => new Response("abc", { headers: { "content-type": "audio/mpeg" } }));
    const file = await fetchAudioFile("https://files.example/My%20song.mp3", signal);
    expect([file.name, file.size, file.type]).toEqual(["My song.mp3", 3, "audio/mpeg"]);
  });

  it("is given up where the site refuses, or answers with a page", async () => {
    answer(() => Promise.reject(new TypeError("Failed to fetch")));
    await expect(fetchAudioFile("https://files.example/a.mp3", signal)).rejects.toBeInstanceOf(SongError);
    answer(async () => new Response("<html>", { headers: { "content-type": "text/html" } }));
    await expect(fetchAudioFile("https://files.example/a.mp3", signal)).rejects.toThrow("other ways");
    answer(async () => new Response("", { status: 404 }));
    await expect(fetchAudioFile("https://files.example/a.mp3", signal)).rejects.toThrow("other ways");
  });
});
