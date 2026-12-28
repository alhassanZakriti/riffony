import { FRAMES, ModelReader, type RunModel } from "./model-reader";
import { BINS } from "./cqt";
import type { FromWorker, ToWorker } from "./messages";
import { TemplateReader } from "./template-reader";
import { readTimeline, type Recording } from "./timeline";

/** Share of the progress that goes to loading the model. */
const LOADING = 0.2;

const scope = self as unknown as {
  postMessage(message: FromWorker): void;
  onmessage: ((event: MessageEvent<ToWorker>) => void) | null;
};
const progress = (done: number) => scope.postMessage({ type: "progress", done });

let onPart: (part: { samples: Float32Array; offset: number }) => void = () => {};

scope.onmessage = ({ data }) => {
  if (data.type === "part") return onPart(data);
  analyze(data).then(
    (timeline) => scope.postMessage({ type: "done", timeline }),
    (error) => scope.postMessage({ type: "failed", message: String(error) }),
  );
};

async function analyze({ length, rate, gain, modelUrl }: Extract<ToWorker, { type: "start" }>) {
  const recording: Recording = {
    length,
    rate,
    gain,
    part: (from, to) =>
      new Promise((resolve) => {
        onPart = resolve;
        scope.postMessage({ type: "need", from, to });
      }),
  };
  const read = (done: number) => progress(LOADING + (1 - LOADING) * done);
  if (gain) {
    try {
      return await readTimeline(recording, new ModelReader(await loadModel(modelUrl)), read);
    } catch (error) {
      console.warn("The chord model could not run, so a simpler method is used.", error);
    }
  }
  return readTimeline(recording, new TemplateReader(), read);
}

async function loadModel(url: string): Promise<RunModel> {
  const [ort, model] = await Promise.all([import("onnxruntime-web/wasm"), download(url)]);
  ort.env.wasm.numThreads = 1;
  const session = await ort.InferenceSession.create(model, { executionProviders: ["wasm"] });
  return async (frames) => {
    const { logits } = await session.run({ cqt: new ort.Tensor("float32", frames, [1, FRAMES, BINS]) });
    return logits.data as Float32Array;
  };
}

async function download(url: string) {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`The model answered ${response.status}`);
  const size = Number(response.headers.get("content-length"));
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let received = 0;
  for (const reader = response.body.getReader(); ; ) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    received += value.length;
    if (size) progress(LOADING * Math.min(1, received / size));
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}
