import type { Embed } from "./links";

/*
 * The official players of YouTube and TikTok, driven only through what each of them documents. The page
 * reads where the video is and never touches its sound or picture.
 */

export interface EmbedEvents {
  onReady(): void;
  onPlaying(playing: boolean): void;
  /** The video can't be played here. The message is shown as it is. */
  onProblem(message: string): void;
}

export interface EmbedPlayer {
  play(): void;
  pause(): void;
  seek(seconds: number): void;
  /** Missing where the player has no speeds. */
  setSpeed?(speed: number): void;
  /** Seconds into the video. */
  time(): number;
  destroy(): void;
}

const LOAD_MS = 15_000;
const NOT_LOADED = "The player did not load. Check your connection, or that nothing blocks it.";
const GONE = "This video is private or was removed.";

/** Players report their time a few times a second. This fills in between, without jumps. */
export class VideoClock {
  private base = 0;
  private at = 0;
  private reported = NaN;
  private playing = false;
  private speed = 1;
  /** After a jump, the player still reports the old place for a moment. */
  private deafUntil = 0;

  constructor(private readonly now: () => number = () => performance.now()) {}

  read(): number {
    if (!this.playing) return this.base;
    // A player that has gone quiet has stalled, so don't run on without it.
    return this.base + (Math.min(this.now() - this.at, 1500) / 1000) * this.speed;
  }

  report(seconds: number) {
    if (!Number.isFinite(seconds) || seconds === this.reported) return;
    const expected = this.read();
    if (this.now() < this.deafUntil && Math.abs(seconds - expected) > 1) return;
    this.reported = seconds;
    const off = seconds - expected;
    this.set(this.playing && Math.abs(off) < 0.15 ? expected + off * 0.2 : seconds);
  }

  jump(seconds: number) {
    this.deafUntil = this.now() + 1500;
    this.reported = NaN;
    this.set(seconds);
  }

  setPlaying(playing: boolean) {
    this.set(this.read());
    this.playing = playing;
  }

  setSpeed(speed: number) {
    this.set(this.read());
    this.speed = speed;
  }

  private set(seconds: number) {
    this.base = seconds;
    this.at = this.now();
  }
}

/* YouTube */

interface YouTubePlayer {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  setPlaybackRate(rate: number): void;
  getCurrentTime(): number;
  destroy(): void;
}

interface YouTubeApi {
  Player: new (element: HTMLElement, options: object) => YouTubePlayer;
}

const youtubeApi = () => (window as { YT?: Partial<YouTubeApi> }).YT;

let loading: Promise<YouTubeApi> | null = null;

function loadYouTube(): Promise<YouTubeApi> {
  const ready = youtubeApi();
  if (ready?.Player) return Promise.resolve(ready as YouTubeApi);
  loading ??= new Promise<YouTubeApi>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      loading = null;
      reject(new Error(NOT_LOADED));
    };
    const timer = setTimeout(fail, LOAD_MS);
    (window as { onYouTubeIframeAPIReady?: () => void }).onYouTubeIframeAPIReady = () => {
      clearTimeout(timer);
      resolve(youtubeApi() as YouTubeApi);
    };
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = fail;
    document.head.append(script);
  });
  return loading;
}

export function youtubeProblem(code: number): string {
  if (code === 101 || code === 150) return "The owner of this video doesn’t let it play on other sites.";
  if (code === 100 || code === 2) return GONE;
  return "YouTube could not play this video here.";
}

function openYouTube(box: HTMLElement, id: string, events: EmbedEvents): EmbedPlayer {
  const clock = new VideoClock();
  let player: YouTubePlayer | null = null;
  let over = false;
  let timer: ReturnType<typeof setTimeout>;
  const problem = (message: string) => {
    clearTimeout(timer);
    if (!over) events.onProblem(message);
  };

  loadYouTube().then(
    (YT) => {
      if (over) return;
      timer = setTimeout(() => problem(NOT_LOADED), LOAD_MS);
      // The player takes the place of the element it is given, so it gets one React knows nothing about.
      const place = document.createElement("div");
      box.append(place);
      const made = new YT.Player(place, {
        host: "https://www.youtube-nocookie.com",
        width: "100%",
        height: "100%",
        videoId: id,
        playerVars: { playsinline: 1, rel: 0, origin: location.origin },
        events: {
          onReady: () => {
            clearTimeout(timer);
            if (over) return;
            player = made;
            events.onReady();
          },
          onStateChange: ({ data }: { data: number }) => {
            if (over) return;
            clock.setPlaying(data === 1);
            // Waiting for more of the video is not a pause.
            if (data !== 3) events.onPlaying(data === 1);
          },
          onPlaybackRateChange: ({ data }: { data: number }) => clock.setSpeed(data),
          onError: ({ data }: { data: number }) => problem(youtubeProblem(data)),
        },
      });
    },
    (e: Error) => problem(e.message),
  );

  return {
    play: () => player?.playVideo(),
    pause: () => player?.pauseVideo(),
    seek: (seconds) => {
      if (!player) return;
      player.seekTo(seconds, true);
      clock.jump(seconds);
    },
    setSpeed: (speed) => player?.setPlaybackRate(speed),
    time: () => {
      if (player) clock.report(player.getCurrentTime());
      return clock.read();
    },
    destroy: () => {
      over = true;
      clearTimeout(timer);
      player?.destroy();
      box.replaceChildren();
    },
  };
}

/* TikTok */

const TIKTOK = "https://www.tiktok.com";

export type TikTokMessage =
  | { type: "ready" }
  | { type: "time"; seconds: number }
  | { type: "state"; state: number }
  | { type: "problem"; message: string };

/** Reads one message from TikTok's player. Null for anything else a page may be sent. */
export function readTikTok(data: unknown): TikTokMessage | null {
  const m = data as { "x-tiktok-player"?: boolean; type?: string; value?: unknown } | null;
  if (typeof m !== "object" || !m?.["x-tiktok-player"]) return null;
  if (m.type === "onPlayerReady") return { type: "ready" };
  if (m.type === "onStateChange") return { type: "state", state: Number(m.value) };
  if (m.type === "onCurrentTime") {
    const seconds = (m.value as { currentTime?: unknown } | null)?.currentTime;
    return typeof seconds === "number" ? { type: "time", seconds } : null;
  }
  if (m.type === "onPlayerError") {
    const code = (m.value as { errorCode?: unknown } | null)?.errorCode;
    // The browser wants a tap on the video itself first, which is no reason to give up.
    if (code === 3002) return null;
    return { type: "problem", message: code === 1001 ? GONE : "TikTok could not play this video here." };
  }
  return null;
}

function openTikTok(box: HTMLElement, id: string, events: EmbedEvents): EmbedPlayer {
  const clock = new VideoClock();
  const frame = document.createElement("iframe");
  const timer = setTimeout(() => events.onProblem(NOT_LOADED), LOAD_MS);
  const send = (type: string, value?: number) =>
    frame.contentWindow?.postMessage({ type, value, "x-tiktok-player": true }, TIKTOK);

  const onMessage = (e: MessageEvent) => {
    if (e.source !== frame.contentWindow || e.origin !== TIKTOK) return;
    const message = readTikTok(e.data);
    if (!message) return;
    if (message.type === "ready") {
      clearTimeout(timer);
      events.onReady();
    } else if (message.type === "time") {
      clock.report(message.seconds);
    } else if (message.type === "state") {
      clock.setPlaying(message.state === 1);
      if (message.state !== 3) events.onPlaying(message.state === 1);
    } else {
      clearTimeout(timer);
      events.onProblem(message.message);
    }
  };
  window.addEventListener("message", onMessage);

  frame.title = "TikTok video player";
  frame.allow = "autoplay; fullscreen";
  frame.style.cssText = "width:100%;height:100%;border:0";
  frame.src = `${TIKTOK}/player/v1/${id}?rel=0`;
  box.append(frame);

  return {
    play: () => send("play"),
    pause: () => send("pause"),
    seek: (seconds) => {
      send("seekTo", seconds);
      clock.jump(seconds);
    },
    time: () => clock.read(),
    destroy: () => {
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      box.replaceChildren();
    },
  };
}

/** Loads a site's own player into `box`. Nothing is asked of that site before this is called. */
export const openEmbed = (box: HTMLElement, { site, id }: Embed, events: EmbedEvents): EmbedPlayer =>
  site === "youtube" ? openYouTube(box, id, events) : openTikTok(box, id, events);
