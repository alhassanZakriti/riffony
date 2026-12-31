/** Remembers a payment Paddle hasn't confirmed yet, so nobody is offered to pay again meanwhile. */
const PAID_KEY = "riffony-paid";
const PAID_FOR_MS = 15 * 60_000;

export function notePayment(userId: string) {
  try {
    sessionStorage.setItem(PAID_KEY, JSON.stringify({ userId, at: Date.now() }));
  } catch {
    // Storage is blocked. The welcome page still waits for Paddle.
  }
}

export function justPaid(userId: string) {
  try {
    const note = JSON.parse(sessionStorage.getItem(PAID_KEY) ?? "null") as { userId: string; at: number } | null;
    return note?.userId === userId && Date.now() - note.at < PAID_FOR_MS;
  } catch {
    return false;
  }
}
