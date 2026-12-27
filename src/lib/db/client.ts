import { neon } from "@neondatabase/serverless";
import { requireEnv } from "@/lib/env";

export function sql() {
  return neon(requireEnv("DATABASE_URL", process.env.DATABASE_URL));
}
