import { afterEach, describe, expect, it, vi } from "vitest";

describe("resumeAudio", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    vi.resetModules();
  });

  it("waits for the clock even when a new context already says it is running", async () => {
    vi.useFakeTimers();
    const ctx = {
      state: "running",
      currentTime: 0,
      destination: {},
      resume: vi.fn(async () => {}),
      createGain: () => ({ gain: { value: 0 }, connect: () => {} }),
    };
    vi.stubGlobal("AudioContext", function () {
      return ctx;
    });
    const { resumeAudio } = await import("@/lib/audio/context");

    let ready = false;
    void resumeAudio().then(() => (ready = true));
    await vi.advanceTimersByTimeAsync(50);
    expect(ready).toBe(false);
    await vi.advanceTimersByTimeAsync(60);
    expect(ready).toBe(true);

    ctx.currentTime = 5;
    let again = false;
    void resumeAudio().then(() => (again = true));
    await vi.advanceTimersByTimeAsync(0);
    expect(again).toBe(true);
  });
});
