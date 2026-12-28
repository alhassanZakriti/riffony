import { z } from "zod";

const TIMEOUT_MS = 4000;
const MAX_BYTES = 64 * 1024;

const Answer = z.object({ title: z.string().trim().min(1), author_name: z.string().nullish() });

export interface PageTitle {
  title: string;
  /** Who posted it, where the site says. */
  author: string;
}

async function readSmall(response: Response): Promise<string | null> {
  const reader = response.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    size += next.value.length;
    if (size > MAX_BYTES) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(next.value, { stream: true });
  }
  return text;
}

/** Asks an address from `oembedAddress` for its title. Null when the site doesn't know the page, won't say, or takes too long. */
export async function askTitle(address: string): Promise<PageTitle | null> {
  try {
    const response = await fetch(address, {
      cache: "no-store",
      // A redirect would lead somewhere that isn't on the list.
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { accept: "application/json" },
    });
    if (!response.ok) {
      await response.body?.cancel();
      return null;
    }
    const text = await readSmall(response);
    const answer = Answer.safeParse(text && JSON.parse(text));
    if (!answer.success) return null;
    return { title: answer.data.title.slice(0, 300), author: (answer.data.author_name ?? "").slice(0, 120) };
  } catch {
    return null;
  }
}
