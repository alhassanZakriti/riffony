import { midiToFrequency } from "@/lib/music/notes";
import { getAudioContext, getMasterGain } from "./context";
import type { DrumVoice } from "./sounds";

/** A small band made at runtime, like the app's other sounds: no recordings are used. */

type Stoppable = { stop: (when?: number) => void };

interface Room {
  context: AudioContext;
  out: AudioNode;
  /** The guitar's wooden body: warmer below, softer on top. */
  body: AudioNode;
  noise: AudioBuffer;
  strings: Map<number, AudioBuffer>;
}
let room: Room | null = null;

/** Everything goes through one compressor, which holds the band together and keeps loud moments from crackling. */
function getRoom(): Room {
  const context = getAudioContext();
  if (room?.context === context) return room;
  const press = context.createDynamicsCompressor();
  press.threshold.value = -16;
  press.knee.value = 12;
  press.ratio.value = 4;
  press.attack.value = 0.004;
  press.release.value = 0.16;
  press.connect(getMasterGain());
  const noise = context.createBuffer(1, context.sampleRate * 1.5, context.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const body = context.createBiquadFilter();
  body.type = "peaking";
  body.frequency.value = 210;
  body.Q.value = 0.8;
  body.gain.value = 4;
  const top = context.createBiquadFilter();
  top.type = "highshelf";
  top.frequency.value = 2600;
  top.gain.value = -6;
  body.connect(top).connect(press);
  room = { context, out: press, body, noise, strings: new Map() };
  return room;
}

const STRING_SECONDS = 2.2;

/** A plucked string: a short burst of noise going round a loop as long as the note's wave, losing a little each time. */
export function pluck(midi: number, sampleRate: number, seconds = STRING_SECONDS): Float32Array<ArrayBuffer> {
  const frequency = midiToFrequency(midi);
  // Averaging two neighbours holds the wave up by half a sample.
  const period = sampleRate / frequency - 0.5;
  const whole = Math.floor(period);
  const part = period - whole;
  const line = new Float32Array(whole + 2);
  let seed = midi * 7919 + 1;
  let smooth = 0;
  for (let i = 0; i < line.length; i++) {
    seed = (seed * 16807) % 2147483647;
    smooth += 0.55 * ((seed / 2147483647) * 2 - 1 - smooth);
    line[i] = smooth;
  }
  // Plucked away from the middle, a string has its bite.
  const bite = Math.max(1, Math.round(whole * 0.18));
  const start = line.slice();
  for (let i = 0; i < line.length; i++) line[i] = start[i] - 0.7 * start[(i + bite) % line.length];
  const out = new Float32Array(Math.floor(seconds * sampleRate));
  const keep = 0.5 ** (1 / (frequency * (midi < 52 ? 0.75 : 0.5)));
  let peak = 0;
  for (let n = 0; n < out.length; n++) {
    const back = (k: number) => (n < k ? line[(line.length - k + n) % line.length] : out[n - k]);
    const a = back(whole) * (1 - part) + back(whole + 1) * part;
    const b = back(whole + 1) * (1 - part) + back(whole + 2) * part;
    out[n] = n < line.length - 2 ? line[n] : keep * 0.5 * (a + b);
    peak = Math.max(peak, Math.abs(out[n]));
  }
  const fade = Math.floor(sampleRate * 0.08);
  for (let n = 0; n < out.length; n++) out[n] *= Math.min(1, (out.length - n) / fade) / peak;
  return out;
}

function stringOf({ context, strings }: Room, midi: number): AudioBuffer {
  const kept = strings.get(midi);
  if (kept) return kept;
  const samples = pluck(midi, context.sampleRate);
  const buffer = context.createBuffer(1, samples.length, context.sampleRate);
  buffer.copyToChannel(samples, 0);
  strings.set(midi, buffer);
  return buffer;
}

/** Makes the strings a song needs ahead of time, so the first strum isn't late. */
export function tuneStrings(notes: Iterable<number>) {
  const here = getRoom();
  for (const midi of notes) stringOf(here, midi);
}

/** One stroke across the strings. `notes` go from the lowest string up. */
export function playStrum(mark: "D" | "U" | "X", notes: number[], time: number, seconds: number, volume: number): Stoppable {
  const here = getRoom();
  const { context, body } = here;
  const bus = context.createGain();
  bus.connect(body);
  const nodes: AudioScheduledSourceNode[] = [];

  if (mark === "X") {
    // The hand lands on the strings: a dull knock with the click of the pick.
    const slap = context.createBufferSource();
    slap.buffer = here.noise;
    const band = context.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1500;
    band.Q.value = 0.7;
    bus.gain.setValueAtTime(volume * 0.9, time);
    bus.gain.exponentialRampToValueAtTime(0.0001, time + 0.07);
    slap.connect(band).connect(bus);
    slap.start(time, 0.2);
    slap.stop(time + 0.09);
    const knock = context.createOscillator();
    knock.frequency.setValueAtTime(190, time);
    knock.frequency.exponentialRampToValueAtTime(110, time + 0.05);
    knock.connect(bus);
    knock.start(time);
    knock.stop(time + 0.09);
    nodes.push(slap, knock);
  } else {
    // Going up, the pick catches only the thinner strings.
    const struck = mark === "D" ? notes : notes.slice(-4).reverse();
    const level = (volume * (mark === "D" ? 1 : 0.72)) / Math.sqrt(struck.length);
    bus.gain.setValueAtTime(level, time);
    bus.gain.setValueAtTime(level, time + seconds);
    bus.gain.linearRampToValueAtTime(0.0001, time + seconds + 0.05);
    struck.forEach((midi, i) => {
      const source = context.createBufferSource();
      source.buffer = stringOf(here, midi);
      source.connect(bus);
      source.start(time + i * (mark === "D" ? 0.011 : 0.008));
      source.stop(time + seconds + 0.06);
      nodes.push(source);
    });
  }
  return { stop: (when) => nodes.forEach((n) => n.stop(when)) };
}

export function playBass(midi: number, time: number, seconds: number, volume: number): Stoppable {
  const { context, out } = getRoom();
  const low = context.createBiquadFilter();
  low.type = "lowpass";
  low.Q.value = 1;
  low.frequency.setValueAtTime(1400, time);
  low.frequency.exponentialRampToValueAtTime(420, time + 0.25);
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(volume, time + 0.006);
  gain.gain.exponentialRampToValueAtTime(volume * 0.45, time + Math.min(0.5, seconds));
  gain.gain.linearRampToValueAtTime(0.0001, time + seconds + 0.04);
  low.connect(gain).connect(out);
  // The octave above is what a phone's small speaker can still play.
  const oscillators = ([["sawtooth", 0, 0.5], ["triangle", 12, 0.4]] as const).map(([type, up, level]) => {
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.value = midiToFrequency(midi + up);
    const part = context.createGain();
    part.gain.value = level;
    osc.connect(part).connect(low);
    osc.start(time);
    osc.stop(time + seconds + 0.06);
    return osc;
  });
  return { stop: (when) => oscillators.forEach((o) => o.stop(when)) };
}

const HISS: Record<Exclude<DrumVoice, "kick" | "rim">, { type: BiquadFilterType; hz: number; seconds: number; level: number }> = {
  snare: { type: "highpass", hz: 1400, seconds: 0.17, level: 0.55 },
  hat: { type: "highpass", hz: 7500, seconds: 0.05, level: 0.26 },
  crash: { type: "highpass", hz: 4200, seconds: 1.3, level: 0.3 },
};

export function playKit(voice: DrumVoice, time: number, volume: number): Stoppable {
  const { context, out, noise } = getRoom();
  const nodes: AudioScheduledSourceNode[] = [];
  const thump = (from: number, to: number, seconds: number, level: number, type: OscillatorType = "sine") => {
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, time);
    osc.frequency.exponentialRampToValueAtTime(to, time + seconds * 0.4);
    const gain = context.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + seconds);
    osc.connect(gain).connect(out);
    osc.start(time);
    osc.stop(time + seconds + 0.02);
    nodes.push(osc);
  };
  const hiss = (type: BiquadFilterType, hz: number, seconds: number, level: number) => {
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    const gain = context.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + seconds);
    source.connect(filter).connect(gain).connect(out);
    // Never the same stretch of noise twice, so hats don't sound like a machine.
    source.start(time, Math.random() * 0.1);
    source.stop(time + seconds + 0.02);
    nodes.push(source);
  };
  if (voice === "kick") {
    thump(165, 48, 0.32, volume);
    hiss("bandpass", 3200, 0.012, volume * 0.5);
  } else if (voice === "rim") {
    thump(820, 780, 0.05, volume * 0.35, "triangle");
    hiss("bandpass", 2400, 0.03, volume * 0.4);
  } else {
    const { type, hz, seconds, level } = HISS[voice];
    hiss(type, hz, seconds, volume * level);
    if (voice === "snare") thump(240, 175, 0.12, volume * 0.5, "triangle");
  }
  return { stop: (when) => nodes.forEach((n) => n.stop(when)) };
}
