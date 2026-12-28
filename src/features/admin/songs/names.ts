import { titleFromFile } from "@/features/songs/audio-file";
import { type Guess, readTitle } from "@/features/songs/titles";

/* Finding out what a song file is called: from the tag at its start, or else from its name. */

const TITLE = ["TIT2", "TT2"];
const ARTIST = ["TPE1", "TP1"];
/** Covers sit after the names, and the names are near the front. */
const READ_BYTES = 256 * 1024;

function decode(bytes: Uint8Array): string {
  const encodings = ["windows-1252", "utf-16", "utf-16be", "utf-8"];
  const encoding = encodings[bytes[0]];
  if (!encoding) return "";
  const bigEndian = encoding === "utf-16" && bytes[1] === 0xfe && bytes[2] === 0xff;
  const text = new TextDecoder(bigEndian ? "utf-16be" : encoding).decode(bytes.subarray(1));
  // Several artists are kept apart by an empty character.
  return text.replace(/^\ufeff/, "").replace(/\0+$/, "").split("\0").join(", ").trim();
}

/** Title and artist from an ID3v2 tag. Empty where there is none, or it is written in a way we don't read. */
export function readId3(bytes: Uint8Array): Guess {
  const names: Guess = { title: "", artist: "" };
  const text = (at: number, length: number) => String.fromCharCode(...bytes.subarray(at, at + length));
  if (bytes.length < 10 || text(0, 3) !== "ID3") return names;
  const version = bytes[3];
  const flags = bytes[5];
  if (version < 2 || version > 4 || flags & 0x80) return names;

  const plain = (at: number, length: number) => bytes.subarray(at, at + length).reduce((n, b) => n * 256 + b, 0);
  const synchsafe = (at: number) => bytes.subarray(at, at + 4).reduce((n, b) => n * 128 + (b & 0x7f), 0);
  const end = Math.min(bytes.length, 10 + synchsafe(6));
  const [idLength, headLength] = version === 2 ? [3, 6] : [4, 10];
  let at = 10;
  // An extended header may come first. Its size counts itself in one version and not in the other.
  if (version > 2 && flags & 0x40) at += version === 4 ? synchsafe(10) : 4 + plain(10, 4);

  while (at + headLength <= end) {
    const id = text(at, idLength);
    if (!/^[A-Z0-9]+$/.test(id)) break;
    const size = version === 2 ? plain(at + 3, 3) : version === 4 ? synchsafe(at + 4) : plain(at + 4, 4);
    const from = at + headLength;
    if (size <= 0 || from + size > end) break;
    if (TITLE.includes(id)) names.title ||= decode(bytes.subarray(from, from + size));
    if (ARTIST.includes(id)) names.artist ||= decode(bytes.subarray(from, from + size));
    at = from + size;
  }
  return names;
}

/** "03 - Chuck Berry - Maybellene (Remastered).mp3" to its song and artist. */
export const readFileName = (name: string): Guess => readTitle(titleFromFile(name));

export async function nameOfFile(file: File): Promise<Guess> {
  const named = readFileName(file.name);
  try {
    const tag = readId3(new Uint8Array(await file.slice(0, READ_BYTES).arrayBuffer()));
    const title = tag.title && readTitle(tag.title).title;
    return { title: (title || named.title).slice(0, 160), artist: (tag.artist || named.artist).slice(0, 160) };
  } catch {
    return named;
  }
}
