import type { Song } from "@/lib/chords/types";

/** Where songs are kept. Any of these may fail: private windows and full disks refuse to store things. */
export interface SongBackend {
  all(): Promise<unknown[]>;
  put(song: Song): Promise<void>;
  remove(id: string): Promise<void>;
}

const DB_NAME = "riffony-songs";
const STORE = "songs";

function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB_NAME, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE, { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      try {
        const tx = db.transaction(STORE, mode);
        const request = work(tx.objectStore(STORE));
        // A write only counts once its transaction has finished.
        tx.oncomplete = () => {
          db.close();
          resolve(request.result);
        };
        tx.onabort = () => {
          db.close();
          reject(tx.error);
        };
      } catch (error) {
        db.close();
        reject(error);
      }
    };
  });
}

export const deviceBackend: SongBackend = {
  all: () => run("readonly", (s) => s.getAll()),
  put: async (song) => void (await run("readwrite", (s) => s.put(song))),
  remove: async (id) => void (await run("readwrite", (s) => s.delete(id))),
};

/** Enough of a song to open safely. Anything else on the disk is ignored. */
function isSong(value: unknown): value is Song {
  const s = value as Song | null;
  return (
    typeof s?.id === "string" &&
    typeof s.title === "string" &&
    typeof s.artist === "string" &&
    s.timeline?.version === 1 &&
    Number.isFinite(s.timeline.durationMs) &&
    Array.isArray(s.timeline.beatsMs) &&
    Array.isArray(s.timeline.spans)
  );
}

/** The visitor's songs, newest first. A device that refuses to answer has none. */
export async function loadSongs(backend: SongBackend = deviceBackend): Promise<Song[]> {
  try {
    return (await backend.all()).filter(isSong).sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

/** True once the device has really kept it. Never throws. */
export async function keepSong(song: Song, backend: SongBackend = deviceBackend): Promise<boolean> {
  try {
    await backend.put(song);
    return true;
  } catch {
    return false;
  }
}

export async function dropSong(id: string, backend: SongBackend = deviceBackend): Promise<boolean> {
  try {
    await backend.remove(id);
    return true;
  } catch {
    return false;
  }
}
