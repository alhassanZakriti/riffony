import { Environment, LogLevel, Paddle } from "@paddle/paddle-node-sdk";
import type { BillingConfig } from "./config";

/** Paddle's server SDK. It holds the secret API key, so it must never be imported by a client component. */
export const paddleServer = ({ apiKey, environment }: Pick<BillingConfig, "apiKey" | "environment">) =>
  new Paddle(apiKey, {
    environment: environment === "production" ? Environment.production : Environment.sandbox,
    logLevel: LogLevel.error,
  });
