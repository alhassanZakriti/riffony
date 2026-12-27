import { afterEach, describe, expect, it, vi } from "vitest";
import { allowed, deliver, readMessage } from "@/features/contact/deliver";
import { emailLinks } from "@/features/contact/links";

describe("contact email links", () => {
  it("addresses the email to the RIFFONY inbox", () => {
    const { mail, gmail } = emailLinks({ subject: "Question" }, "");
    expect(mail).toBe("mailto:riffonymusic@gmail.com?subject=RIFFONY%3A%20Question");
    expect(new URL(gmail).searchParams.get("to")).toBe("riffonymusic@gmail.com");
  });

  it("keeps symbols and line breaks in the message", () => {
    const { mail, gmail } = emailLinks({ subject: "Idea" }, " A & B?\n100% #1 ");
    expect(mail.endsWith("&body=A%20%26%20B%3F%0D%0A100%25%20%231")).toBe(true);
    expect(new URL(gmail).searchParams.get("body")).toBe("A & B?\r\n100% #1");
  });
});

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  Object.entries({ email: "sam@example.test", topic: "idea", message: "Hello", ...fields }).forEach(([k, v]) => data.set(k, v));
  return data;
};

describe("contact form", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("explains what to fix", () => {
    expect(readMessage(form({}))).toEqual({ message: { email: "sam@example.test", topic: "idea", message: "Hello" } });
    expect(readMessage(form({ email: "nope" }))).toMatchObject({ error: expect.stringContaining("email") });
    expect(readMessage(form({ email: "a@b.co\nBcc: x@y.co" }))).toHaveProperty("error");
    expect(readMessage(form({ message: "  " }))).toHaveProperty("error");
    expect(readMessage(form({ message: "a".repeat(1501) }))).toHaveProperty("error");
    expect(readMessage(form({ topic: "other" }))).toHaveProperty("error");
  });

  it("emails our inbox with replies going to the sender", async () => {
    const send = vi.fn<typeof fetch>(async () => new Response("{}"));
    vi.stubGlobal("fetch", send);
    const message = { email: "sam@example.test", topic: "idea" as const, message: "Hello" };
    await deliver(message, "key");
    await deliver(message, "key");
    const [first, second] = send.mock.calls.map(([, init]) => init!);
    expect(JSON.parse(String(first.body))).toMatchObject({
      to: ["riffonymusic@gmail.com"],
      reply_to: "sam@example.test",
      subject: "RIFFONY: Idea",
    });
    const key = (init: RequestInit) => new Headers(init.headers).get("Idempotency-Key");
    expect(key(first)).toBe(key(second));
  });

  it("reports a refused email", async () => {
    vi.stubGlobal("fetch", async () => new Response("no", { status: 403 }));
    await expect(deliver({ email: "a@b.co", topic: "idea", message: "x" }, "key")).rejects.toThrow("403");
  });

  it("limits each visitor to five messages in ten minutes", () => {
    const tries = Array.from({ length: 6 }, (_, i) => allowed("visitor", i));
    expect(tries).toEqual([true, true, true, true, true, false]);
    expect(allowed("someone else", 6)).toBe(true);
    expect(allowed("visitor", 11 * 60_000)).toBe(true);
  });
});
