import { type Sound, TARGET_RATE } from "./samples";

export const MAX_MINUTES = 10;
const MAX_BYTES = 120 * 1024 * 1024;

/** Something the visitor can act on. Its message is shown as it is. */
export class SongError extends Error {}

const UNREADABLE = "This file could not be opened. It may be copy-protected, damaged, or a type your browser can’t play. Try an MP3, M4A or WAV file.";
const TOO_LONG = `This file is too long. Choose one of up to ${MAX_MINUTES} minutes.`;

/** Asks the browser how long the file is, before unpacking all of it. Null where it won't say. */
function duration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    const done = (seconds: number | null) => {
      clearTimeout(timer);
      audio.removeAttribute("src");
      URL.revokeObjectURL(url);
      resolve(seconds);
    };
    const timer = setTimeout(() => done(null), 5000);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => done(Number.isFinite(audio.duration) ? audio.duration : null);
    audio.onerror = () => done(null);
    audio.src = url;
  });
}

/** Unpacks an audio file on this device into one channel at a low rate. */
export async function readAudioFile(file: File): Promise<Sound> {
  if (file.size > MAX_BYTES) throw new SongError("This file is too big. Choose one of up to 120 MB.");
  const seconds = await duration(file);
  if (seconds !== null && seconds > MAX_MINUTES * 60) throw new SongError(TOO_LONG);

  let audio: AudioBuffer;
  try {
    // Unpacking at the low rate straight away keeps long songs small.
    audio = await new OfflineAudioContext(1, 1, TARGET_RATE).decodeAudioData(await file.arrayBuffer());
  } catch {
    throw new SongError(UNREADABLE);
  }
  if (audio.duration > MAX_MINUTES * 60) throw new SongError(TOO_LONG);

  const samples = audio.getChannelData(0);
  for (let c = 1; c < audio.numberOfChannels; c++) {
    const other = audio.getChannelData(c);
    for (let i = 0; i < samples.length; i++) samples[i] += other[i];
  }
  if (audio.numberOfChannels > 1) for (let i = 0; i < samples.length; i++) samples[i] /= audio.numberOfChannels;
  return { samples, sampleRate: audio.sampleRate };
}

/** "02 - My_song.mp3" to "My song". */
export const titleFromFile = (name: string) =>
  name
    .replace(/\.[^.]+$/, "")
    .replace(/_/g, " ")
    .replace(/^\d{1,2}\s*[-.]\s*/, "")
    .trim();
