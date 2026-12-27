import { createHash } from "node:crypto";
import { z } from "zod";
import { BRAND } from "@/lib/product/brand";
import { MAX_MESSAGE, TOPICS } from "./links";

const Message = z.object({
  email: z.string().trim().max(254).pipe(z.email()),
  topic: z.enum(TOPICS.map((t) => t.value)),
  message: z.string().trim().min(1).max(MAX_MESSAGE),
});
export type ContactMessage = z.infer<typeof Message>;

/** The message, or what the person needs to fix. */
export function readMessage(form: FormData): { message: ContactMessage } | { error: string } {
  const parsed = Message.safeParse({
    email: form.get("email"),
    topic: form.get("topic"),
    // Browsers submit line breaks as CRLF, which would count twice towards the limit.
    message: String(form.get("message") ?? "").replace(/\r\n/g, "\n"),
  });
  if (parsed.success) return { message: parsed.data };
  const field = parsed.error.issues[0]?.path[0];
  if (field === "email") return { error: "Enter a valid email address, so we can reply." };
  if (field === "message") return { error: `Write a message of up to ${MAX_MESSAGE} characters.` };
  return { error: "Choose what your message is about." };
}

/**
 * Emails the message to our inbox through Resend. Replies go to the person who wrote it. Without a
 * domain of our own, Resend only delivers to the address its account was created with.
 */
export async function deliver(message: ContactMessage, apiKey: string) {
  const topic = TOPICS.find((t) => t.value === message.topic)!;
  const body = JSON.stringify({
    from: `${BRAND.name} contact <onboarding@resend.dev>`,
    to: [BRAND.contactEmail],
    reply_to: message.email,
    subject: `${BRAND.name}: ${topic.subject}`,
    text: `${message.message}\n\nFrom: ${message.email}\nReply to this email to answer them.`,
  });
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      // The same message sent again, after a lost reply for example, arrives once.
      "Idempotency-Key": createHash("sha256").update(body).digest("hex"),
    },
    body,
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Resend answered ${response.status}: ${(await response.text()).slice(0, 200)}`);
}

const WINDOW_MS = 10 * 60_000;
const LIMIT = 5;
const recent = new Map<string, number[]>();

/** A few messages per visitor every ten minutes. Kept in memory, so it is per server instance. */
export function allowed(visitor: string, now = Date.now()) {
  for (const [key, times] of recent) if (now - times[times.length - 1] > WINDOW_MS) recent.delete(key);
  const times = (recent.get(visitor) ?? []).filter((t) => now - t < WINDOW_MS);
  if (times.length >= LIMIT) return false;
  recent.set(visitor, [...times, now]);
  return true;
}
