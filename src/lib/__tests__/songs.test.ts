import { describe, expect, it } from "vitest";
import { titleFromFile } from "@/features/songs/audio-file";
import { strums } from "@/features/songs/player";
import { joinChunks, packChunk, soundStart } from "@/features/songs/samples";
import { findLink, findSongs, songsterrSearch } from "@/features/songs/search";
import { meterOf, STARTER_SONGS } from "@/features/songs/starters";
import { dropSong, keepSong, loadSongs, type SongBackend } from "@/features/songs/storage";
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
    expect(findLink("https://www.youtube.com/watch?v=abc")).toEqual({ href: "https://www.youtube.com/watch?v=abc", site: "youtube.com" });
    expect(findLink("Listen to this! https://vm.tiktok.com/xyz/")?.site).toBe("vm.tiktok.com");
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
    expect(STARTER_SONGS).toHaveLength(20);
    expect(new Set(STARTER_SONGS.map((s) => s.id)).size).toBe(20);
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
