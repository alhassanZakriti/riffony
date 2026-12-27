import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Checks the built site as a signed-out visitor. Run `npm run build` first, then `npm run test:pages`. */
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "node",
    include: ["tests/pages/**/*.check.ts"],
    globalSetup: "./tests/pages/server.ts",
    hookTimeout: 60_000,
  },
});
