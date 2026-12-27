import { describe, expect, it } from "vitest";
import { FIRST_STEP, NEXT_STEP, Swipe } from "@/features/neck-run/swipe";
import { ALL_FINGERS, poolForOneHand } from "@/features/finger-training/fingers";

const slide = (from: number, ...to: number[]) => {
  const swipe = new Swipe(from);
  return to.map((x) => swipe.move(x));
};

describe("swipe steering", () => {
  it("moves one string per flick, in the direction of the finger", () => {
    expect(slide(200, 210, 200 + FIRST_STEP, 270)).toEqual([0, 1, 0]);
    expect(slide(200, 190, 200 - FIRST_STEP, 130)).toEqual([0, -1, 0]);
  });

  it("ignores a tap that wobbles", () => {
    expect(slide(200, 208, 195, 203)).toEqual([0, 0, 0]);
  });

  it("keeps going on a longer slide, even when it arrives in one jump", () => {
    expect(slide(50, 50 + FIRST_STEP + 2 * NEXT_STEP)).toEqual([3]);
  });

  it("turns back from the furthest point reached", () => {
    expect(slide(100, 150, 160, 160 - FIRST_STEP + 1, 160 - FIRST_STEP)).toEqual([1, 0, 0, -1]);
  });

  it("crosses the whole neck within a phone's width", () => {
    expect(slide(20, 340)[0]).toBeGreaterThanOrEqual(5);
  });
});

describe("one hand at a time", () => {
  it("plays the left half, then the right", () => {
    for (let i = 0; i < 25; i++) {
      const pool = poolForOneHand("random", "right-index", i, 25);
      expect(pool).toEqual(ALL_FINGERS.filter((f) => f.startsWith(i < 13 ? "left" : "right")));
    }
  });

  it("leaves single-hand and single-finger runs alone", () => {
    expect(poolForOneHand("right", "left-ring", 0, 20)).toHaveLength(5);
    expect(poolForOneHand("individual", "left-ring", 19, 20)).toEqual(["left-ring"]);
  });
});
