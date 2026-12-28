import type { ChordEngine } from "@/lib/chords/types";
import { gainFor, sourceRange } from "./chunks";
import type { FromWorker, ToWorker } from "./messages";

const MODEL_URL = "/models/chords/btc.onnx";

const aborted = () => new DOMException("The analysis was stopped.", "AbortError");

/** Each analysis has a worker of its own, which gives its memory back when it ends. */
export function createChordEngine(): ChordEngine {
  return {
    analyze: (samples, sampleRate, { onProgress, signal } = {}) =>
      new Promise((resolve, reject) => {
        if (signal?.aborted) return reject(aborted());
        const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
        const send = (message: ToWorker, transfer: Transferable[] = []) => worker.postMessage(message, transfer);
        const end = (settle: () => void) => {
          worker.terminate();
          signal?.removeEventListener("abort", stop);
          settle();
        };
        const stop = () => end(() => reject(aborted()));
        signal?.addEventListener("abort", stop);

        worker.onerror = (event) => end(() => reject(new Error(event.message || "The chord worker could not start.")));
        // A fallback starts over, and the page's progress should not.
        let shown = 0;
        worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
          if (data.type === "need") {
            const [from, to] = sourceRange(data.from, data.to, sampleRate, samples.length);
            const part = samples.slice(from, to);
            send({ type: "part", samples: part, offset: from }, [part.buffer]);
          } else if (data.type === "progress") {
            if (data.done > shown) onProgress?.((shown = data.done));
          } else if (data.type === "done") {
            onProgress?.(1);
            end(() => resolve(data.timeline));
          } else {
            end(() => reject(new Error(data.message)));
          }
        };
        send({
          type: "start",
          length: samples.length,
          rate: sampleRate,
          gain: gainFor(samples),
          modelUrl: new URL(MODEL_URL, location.origin).href,
        });
      }),
  };
}
