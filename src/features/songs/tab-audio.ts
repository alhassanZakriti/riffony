import { getAudioContext } from "@/lib/audio/context";
import { SongError } from "./audio-file";

/** Newer than the types that ship with TypeScript. */
interface TabOptions extends DisplayMediaStreamOptions {
  controller?: { setFocusBehavior?: (behavior: string) => void };
  selfBrowserSurface?: "include" | "exclude";
  surfaceSwitching?: "include" | "exclude";
  systemAudio?: "include" | "exclude";
  monitorTypeSurfaces?: "include" | "exclude";
}

/**
 * Only Chrome, Edge and Opera on a computer can hand over a tab's sound. Other browsers share the picture
 * alone, and this constraint exists only where the sound comes too.
 */
export function canHearTabs(nav: Navigator = navigator): boolean {
  if (!nav.mediaDevices?.getDisplayMedia) return false;
  if (/Android|iPhone|iPad|Mobile/i.test(nav.userAgent)) return false;
  return "suppressLocalAudioPlayback" in (nav.mediaDevices.getSupportedConstraints?.() ?? {});
}

/** What went wrong with what was shared, or null when it came with sound. */
export function tabProblem(stream: Pick<MediaStream, "getAudioTracks" | "getVideoTracks">): string | null {
  if (stream.getAudioTracks().some((t) => t.readyState === "live")) return null;
  const surface = (stream.getVideoTracks()[0]?.getSettings() as { displaySurface?: string } | undefined)?.displaySurface;
  if (surface === "window" || surface === "monitor")
    return "That was a window or a whole screen, which comes without the song’s sound. Try again and pick the browser tab the song is in.";
  return "The tab came without its sound. Try again and leave “Also share tab audio” switched on.";
}

export function describeTabError(error: unknown): string {
  if (error instanceof SongError) return error.message;
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") return "No tab was shared. Press the button again, pick the song’s tab, then press Share.";
  if (name === "NotReadableError") return "Your computer did not let the browser share that tab. Check its screen recording settings, then try again.";
  return "The tab could not be shared. Please try again.";
}

/** Asks the visitor to pick a tab and hands over its sound alone. Must be called straight from a click. */
export async function openTab(): Promise<{ stream: MediaStream; context: AudioContext; close: () => void }> {
  const Controller = (window as { CaptureController?: new () => NonNullable<TabOptions["controller"]> }).CaptureController;
  const controller = Controller && new Controller();
  const options: TabOptions = {
    // The browser won't share sound without a picture. This is as little picture as it will give.
    video: { displaySurface: "browser", width: { max: 320 }, frameRate: { max: 1 } } as MediaTrackConstraints,
    audio: {
      suppressLocalAudioPlayback: false,
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    } as MediaTrackConstraints,
    ...(controller && { controller }),
    selfBrowserSurface: "exclude",
    surfaceSwitching: "exclude",
    systemAudio: "exclude",
  };
  const stream = await navigator.mediaDevices.getDisplayMedia(options);
  const close = () => stream.getTracks().forEach((t) => t.stop());
  try {
    // Brings the song's tab to the front, where the visitor has to press play.
    controller?.setFocusBehavior?.("focus-captured-surface");
  } catch {
    // Too late to choose, or not a tab. The browser does what it likes.
  }
  const problem = tabProblem(stream);
  if (problem) {
    close();
    throw new SongError(problem);
  }
  // The sound carries on without the picture, so nothing on the screen is ever looked at.
  for (const track of stream.getVideoTracks()) {
    track.stop();
    stream.removeTrack(track);
  }
  try {
    const context = getAudioContext();
    if (context.state !== "running") await context.resume();
    return { stream, context, close };
  } catch (error) {
    close();
    throw error;
  }
}
