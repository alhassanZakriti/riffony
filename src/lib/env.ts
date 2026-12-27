/**
 * Settings pasted or piped on Windows can carry a trailing line ending, either real or written out
 * as the characters \r\n. In a URL that silently points every request at the wrong address, and after
 * a quoted value it leaves the quotes in place as well.
 */
export function cleanEnv(value: string | undefined): string | undefined {
  const cleaned = value?.replace(/(?:\\r|\\n|\s)+$/, "").trim().replace(/^(["'])(.*)\1$/, "$2");
  return cleaned || undefined;
}

export function requireEnv(name: string, value: string | undefined): string {
  const cleaned = cleanEnv(value);
  if (!cleaned) throw new Error(`${name} is not configured`);
  return cleaned;
}

export const googleAuthEnabled = () => cleanEnv(process.env.ENABLE_GOOGLE_AUTH) === "true";
