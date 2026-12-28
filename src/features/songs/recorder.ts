import { INSTRUMENTS } from "@/lib/audio/instruments";
import { MicrophoneInput } from "@/lib/audio/microphone";
import { MAX_MINUTES } from "./audio-file";
import { joinChunks, packChunk, type Sound, TARGET_RATE } from "./samples";
import { openTab } from "./tab-audio";

const BLOCK = 2048;

/** Averages every `ratio` samples into one and hands them over in blocks. Kept as text so it loads without a file of its own. */
const WORKLET = `
registerProcessor("song-recorder", class extends AudioWorkletProcessor {
  constructor({ processorOptions }) {
    super();
    this.ratio = processorOptions.ratio;
    this.block = new Float32Array(${BLOCK});
    this.at = 0; this.sum = 0; this.count = 0;
  }
  process([input]) {
    const channel = input[0];
    if (channel) for (let i = 0; i < channel.length; i++) {
      this.sum += channel[i];
      if (++this.count < this.ratio) continue;
      this.block[this.at++] = this.sum / this.ratio;
      this.sum = 0; this.count = 0;
      if (this.at === this.block.length) { this.port.postMessage(this.block); this.at = 0; }
    }
    return true;
  }
});`;

const loaded = new WeakSet<AudioContext>();

async function loadWorklet(context: AudioContext) {
  if (loaded.has(context)) return;
  const url = URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" }));
  try {
    await context.audioWorklet.addModule(url);
    loaded.add(context);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Something that can be listened to: the microphone, or a tab the visitor shared. */
interface Source {
  stream: MediaStream;
  context: AudioContext;
  close(): void;
}

/**
 * Records from the microphone or a shared tab into memory: one channel, at a low rate, as 16-bit numbers. Ten minutes
 * take about 25 MB. Nothing is written to disk or sent.
 */
export class SongRecorder {
  private chunks: Int16Array[] = [];
  private length = 0;
  private nodes: AudioNode[] = [];
  private readonly ratio: number;
  /** Loudness of the latest block. */
  level = 0;
  peak = 0;

  private constructor(
    private readonly source: Source,
    /** Called when the sound ends by itself: unplugged, no longer shared, or as long as we can keep. */
    private readonly onEnd: () => void,
  ) {
    this.ratio = Math.ceil(source.context.sampleRate / TARGET_RATE);
  }

  static fromMicrophone = async (deviceId: string | undefined, onEnd: () => void) =>
    SongRecorder.start(await MicrophoneInput.open(INSTRUMENTS.piano, deviceId), onEnd);

  /** Must be called straight from a click. */
  static fromTab = async (onEnd: () => void) => SongRecorder.start(await openTab(), onEnd);

  private static async start(source: Source, onEnd: () => void): Promise<SongRecorder> {
    const recorder = new SongRecorder(source, onEnd);
    try {
      await recorder.connect();
      source.stream.getAudioTracks()[0]?.addEventListener("ended", onEnd);
      return recorder;
    } catch (error) {
      recorder.close();
      throw error;
    }
  }

  get sampleRate() {
    return this.source.context.sampleRate / this.ratio;
  }

  get seconds() {
    return this.length / this.sampleRate;
  }

  private async connect() {
    const { context, stream } = this.source;
    const source = context.createMediaStreamSource(stream);
    // Sound above half the new rate would fold back down as wrong notes.
    const filters = [0, 1].map(() => {
      const filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = this.sampleRate * 0.4;
      return filter;
    });
    const tap = await this.createTap(context);
    const silent = context.createGain();
    silent.gain.value = 0;
    // Some browsers only run a node that leads to the speakers, so it does, at no volume.
    source.connect(filters[0]).connect(filters[1]).connect(tap).connect(silent).connect(context.destination);
    this.nodes = [source, ...filters, tap, silent];
  }

  private async createTap(context: AudioContext): Promise<AudioNode> {
    if (context.audioWorklet) {
      try {
        await loadWorklet(context);
        const node = new AudioWorkletNode(context, "song-recorder", {
          channelCount: 1,
          channelCountMode: "explicit",
          outputChannelCount: [1],
          processorOptions: { ratio: this.ratio },
        });
        node.port.onmessage = (e: MessageEvent<Float32Array>) => this.add(e.data);
        return node;
      } catch {
        // Falls through to the older way.
      }
    }
    const node = context.createScriptProcessor(4096, 1, 1);
    let sum = 0;
    let count = 0;
    node.onaudioprocess = (e) => {
      const input = e.inputBuffer.getChannelData(0);
      const block = new Float32Array(Math.floor((count + input.length) / this.ratio));
      let at = 0;
      for (const value of input) {
        sum += value;
        if (++count < this.ratio) continue;
        block[at++] = sum / this.ratio;
        sum = 0;
        count = 0;
      }
      this.add(block);
    };
    return node;
  }

  private add(block: Float32Array) {
    let sum = 0;
    for (const v of block) sum += v * v;
    this.level = Math.sqrt(sum / Math.max(1, block.length));
    this.peak = Math.max(this.level, this.peak * 0.97);
    this.chunks.push(packChunk(block));
    this.length += block.length;
    // Counted here because timers slow down while another tab is in front.
    if (this.seconds >= MAX_MINUTES * 60) this.onEnd();
  }

  /** Forgets what was heard so far and carries on. */
  restart() {
    this.chunks = [];
    this.length = 0;
  }

  /** Stops listening and hands over what was heard. */
  finish(): Sound {
    const { sampleRate } = this;
    const chunks = this.chunks;
    this.close();
    return { samples: joinChunks(chunks), sampleRate };
  }

  /** Stops listening and forgets anything not handed over. Safe to call twice. */
  close() {
    for (const node of this.nodes) node.disconnect();
    this.nodes = [];
    this.chunks = [];
    this.source.close();
  }
}
