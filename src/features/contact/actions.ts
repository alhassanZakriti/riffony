"use server";

import { headers } from "next/headers";
import { requireEnv } from "@/lib/env";
import { allowed, deliver, readMessage } from "./deliver";

/** `failed` means the message was fine but didn't go out, so another way to send it is offered. */
export type ContactState = { sent: true } | { error: string; failed?: boolean } | null;

export async function sendMessage(_prev: ContactState, form: FormData): Promise<ContactState> {
  // People never see this field. Bots fill it in, and are told it worked.
  if (form.get("website")) return { sent: true };

  const read = readMessage(form);
  if ("error" in read) return read;

  const from = await headers();
  const visitor = from.get("x-real-ip") ?? from.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!allowed(visitor)) return { error: "That’s a lot of messages at once. Try again in ten minutes." };

  try {
    await deliver(read.message, requireEnv("RESEND_API_KEY", process.env.RESEND_API_KEY));
    return { sent: true };
  } catch (error) {
    console.error("[contact] Could not send a message", error instanceof Error ? error.message : error);
    return { error: "Your message didn’t send. Try again, or send it from your own email:", failed: true };
  }
}
