import { create } from "zustand";
import { toast } from "@/components/ui/toast";
import type { Song } from "@/lib/chords/types";
import { HIT_SONGS } from "./hits";
import { STARTER_SONGS } from "./starters";
import { dropSong, keepSong, loadSongs } from "./storage";

interface Library {
  songs: Song[];
  loaded: boolean;
  load: () => Promise<void>;
  /** Adds a song or replaces the one with its id. */
  save: (song: Song) => void;
  remove: (id: string) => void;
}

const newestFirst = (songs: Song[]) => songs.sort((a, b) => b.createdAt - a.createdAt);

export const useLibrary = create<Library>((set, get) => ({
  songs: [],
  loaded: false,
  load: async () => {
    if (get().loaded) return;
    const stored = await loadSongs();
    // Something may have been saved while the device was still reading.
    const added = get().songs;
    set({ loaded: true, songs: newestFirst([...added, ...stored.filter((s) => !added.some((a) => a.id === s.id))]) });
  },
  save: (song) => {
    set({ songs: newestFirst([song, ...get().songs.filter((s) => s.id !== song.id)]) });
    void keepSong(song).then((kept) => {
      if (!kept) toast("This device would not save the song. It stays here until you close the page.");
    });
  },
  remove: (id) => {
    set({ songs: get().songs.filter((s) => s.id !== id) });
    void dropSong(id).then((gone) => {
      if (!gone) toast("This device could not delete the song. It may come back next time.");
    });
  },
}));

/** A shared song someone has corrected is saved under the same id, and theirs wins. */
export const songById = (id: string, saved: Song[]) =>
  saved.find((s) => s.id === id) ?? HIT_SONGS.find((s) => s.id === id) ?? STARTER_SONGS.find((s) => s.id === id) ?? null;
