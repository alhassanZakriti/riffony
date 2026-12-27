import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    site: string;
  }
}

const PORT = 3107;

/** Starts the built site, or uses the one at PAGES_URL. */
export default async function setup(project: TestProject) {
  const deployed = process.env.PAGES_URL?.replace(/\/$/, "");
  if (deployed) {
    project.provide("site", deployed);
    return;
  }
  if (!existsSync(".next/BUILD_ID")) throw new Error("Run `npm run build` first.");

  const site = `http://localhost:${PORT}`;
  if (await answers(site)) throw new Error(`Port ${PORT} is already in use.`);
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
    stdio: ["ignore", "ignore", "inherit"],
    // These win over .env.local, so a test run can't reach a real database or sign-in service.
    env: {
      ...process.env,
      DATABASE_URL: "postgresql://test:test@localhost:1/test",
      DATABASE_URL_UNPOOLED: "postgresql://test:test@localhost:1/test",
      NEON_AUTH_BASE_URL: "http://localhost:1/auth",
      NEON_AUTH_JWKS_URL: "http://localhost:1/jwks",
      NEON_AUTH_COOKIE_SECRET: "only-for-tests-only-for-tests-only-for-tests",
      RESEND_API_KEY: "test",
    },
  });

  const stop = () => void server.kill();
  for (let i = 0; i < 80; i++) {
    if (server.exitCode != null) throw new Error("The site stopped while starting.");
    if (await answers(site)) {
      project.provide("site", site);
      return stop;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  stop();
  throw new Error("The site didn't start in time.");
}

const answers = (url: string) =>
  fetch(`${url}/robots.txt`).then(
    (r) => r.ok,
    () => false,
  );
