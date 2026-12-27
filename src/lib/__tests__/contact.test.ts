import { describe, expect, it } from "vitest";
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
