import type { Timeline } from "@/lib/chords/types";

export type ToWorker =
  | { type: "start"; length: number; rate: number; gain: number; modelUrl: string }
  | { type: "part"; samples: Float32Array<ArrayBuffer>; offset: number };

export type FromWorker =
  /** Asks for samples `from` to `to` of the song, counted at the model's rate. */
  | { type: "need"; from: number; to: number }
  | { type: "progress"; done: number }
  | { type: "done"; timeline: Timeline }
  | { type: "failed"; message: string };
