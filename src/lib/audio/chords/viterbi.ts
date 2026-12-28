/**
 * The most likely state for each frame when every change of state costs `change`.
 * `scores` holds `states` values for each frame.
 */
export function smoothPath(scores: Float32Array, states: number, change: number): Uint8Array {
  const frames = scores.length / states;
  const path = new Uint8Array(frames);
  if (!frames) return path;
  const total = Float64Array.from(scores.subarray(0, states));
  const from = new Uint8Array(frames * states);
  const best = () => {
    let top = 0;
    for (let s = 1; s < states; s++) if (total[s] > total[top]) top = s;
    return top;
  };
  for (let t = 1; t < frames; t++) {
    const leader = best();
    const entry = total[leader] - change;
    for (let s = 0; s < states; s++) {
      const stays = total[s] >= entry;
      from[t * states + s] = stays ? s : leader;
      total[s] = (stays ? total[s] : entry) + scores[t * states + s];
    }
  }
  let state = best();
  for (let t = frames - 1; t >= 0; t--) {
    path[t] = state;
    state = from[t * states + state];
  }
  return path;
}
