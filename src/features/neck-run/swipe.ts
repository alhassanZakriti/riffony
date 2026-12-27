/** Finger travel, in CSS pixels, that counts as a swipe. */
export const FIRST_STEP = 22;
/** Travel for every string after that, while the finger stays down. */
export const NEXT_STEP = 60;

/**
 * Turns one finger's sideways movement into string changes. A flick moves one string, a longer
 * slide keeps going, and turning back counts as a new swipe from the point where it turned.
 */
export class Swipe {
  private turn: number;
  private from: number;
  private direction = 0;

  constructor(x: number) {
    this.turn = x;
    this.from = x;
  }

  /** How many strings to move for the finger now being at `x`: negative is left. */
  move(x: number): number {
    let steps = 0;
    // Follow the furthest point reached, so a turn is measured from there.
    if (this.direction * (x - this.turn) > 0) this.turn = x;
    const back = x - this.turn;
    if ((this.direction === 0 || back * this.direction < 0) && Math.abs(back) >= FIRST_STEP) {
      this.direction = Math.sign(back);
      this.from = this.turn + this.direction * FIRST_STEP;
      this.turn = x;
      steps = this.direction;
    }
    while (this.direction !== 0 && (x - this.from) * this.direction >= NEXT_STEP) {
      this.from += this.direction * NEXT_STEP;
      steps += this.direction;
    }
    return steps;
  }
}
