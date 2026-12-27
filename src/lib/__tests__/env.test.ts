import { describe, expect, it } from "vitest";
import { cleanEnv, requireEnv } from "@/lib/env";

describe("cleanEnv", () => {
  it("drops trailing line endings, real or written out", () => {
    expect(cleanEnv("https://auth.example/neondb/auth\\r\\n")).toBe("https://auth.example/neondb/auth");
    expect(cleanEnv("https://auth.example/neondb/auth\r\n")).toBe("https://auth.example/neondb/auth");
    expect(cleanEnv("true\\r")).toBe("true");
  });

  it("drops the quotes a trailing line ending leaves behind", () => {
    expect(cleanEnv('"postgresql://db.example/main?sslmode=require"\\r\\n')).toBe(
      "postgresql://db.example/main?sslmode=require",
    );
  });

  it("leaves clean values alone and treats blank ones as missing", () => {
    expect(cleanEnv("a+b/c==")).toBe("a+b/c==");
    expect(cleanEnv("\\r\\n")).toBeUndefined();
    expect(() => requireEnv("DATABASE_URL", "")).toThrow("DATABASE_URL is not configured");
  });
});
