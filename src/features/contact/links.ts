import { BRAND } from "@/lib/product/brand";

export const TOPICS = [
  { value: "question", label: "Question", subject: "Question", hint: "What would you like to know?" },
  { value: "problem", label: "Problem", subject: "Problem", hint: "What happened, and on which phone or browser?" },
  { value: "idea", label: "Idea", subject: "Idea", hint: "What would make your practice better?" },
  { value: "account", label: "My account", subject: "Account", hint: "What do you need changed? Never include your password." },
] as const;

/** Short enough to fit in an email link too. */
export const MAX_MESSAGE = 1500;

export type Topic = (typeof TOPICS)[number];

/** Links that open an email to us with the subject and message already filled in. */
export function emailLinks(topic: Pick<Topic, "subject">, message: string) {
  const to = encodeURIComponent(BRAND.contactEmail).replace("%40", "@");
  const subject = encodeURIComponent(`${BRAND.name}: ${topic.subject}`);
  // Mail apps expect line breaks as CRLF.
  const text = encodeURIComponent(message.trim().replace(/\r?\n/g, "\r\n"));
  return {
    mail: `mailto:${to}?subject=${subject}${text && `&body=${text}`}`,
    gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${subject}${text && `&body=${text}`}`,
  };
}
