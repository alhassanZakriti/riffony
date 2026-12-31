import { cleanEnv } from "@/lib/env";

export type PaddleEnvironment = "sandbox" | "production";

/** What the browser needs to show prices and open Paddle's checkout. None of it is secret. */
export interface CheckoutConfig {
  environment: PaddleEnvironment;
  token: string;
  /** The day paid plans start. Until then everything stays free. */
  startsAt: string;
}

export interface BillingConfig extends CheckoutConfig {
  apiKey: string;
  webhookSecret: string;
}

const TOKEN_PREFIX: Record<PaddleEnvironment, string> = { sandbox: "test_", production: "live_" };

/** Never guessed: the wrong one would take real money in a test, or give plans away for test cards. */
function paddleEnvironment(): PaddleEnvironment {
  const value = cleanEnv(process.env.PADDLE_ENVIRONMENT);
  if (value === "sandbox" || value === "production") return value;
  throw new Error(`PADDLE_ENVIRONMENT must be "sandbox" or "production", but it is ${value ? `"${value}"` : "not set"}`);
}

/**
 * Null until every setting is filled in, which keeps Riffony fully free. See docs/payments.md.
 * Throws once any Paddle key is there without a valid environment to go with it.
 */
export function billingConfig(): BillingConfig | null {
  const token = cleanEnv(process.env.PADDLE_CLIENT_TOKEN);
  const apiKey = cleanEnv(process.env.PADDLE_API_KEY);
  const webhookSecret = cleanEnv(process.env.PADDLE_WEBHOOK_SECRET);
  if (!token && !apiKey && !webhookSecret) return null;

  const environment = paddleEnvironment();
  if (token && !token.startsWith(TOKEN_PREFIX[environment]))
    throw new Error(`PADDLE_CLIENT_TOKEN must start with "${TOKEN_PREFIX[environment]}" when PADDLE_ENVIRONMENT is "${environment}"`);

  const start = Date.parse(cleanEnv(process.env.PAID_PLANS_START) ?? "");
  if (!token || !apiKey || !webhookSecret || Number.isNaN(start)) return null;
  return { environment, token, apiKey, webhookSecret, startsAt: new Date(start).toISOString() };
}

export function checkoutConfig(): CheckoutConfig | null {
  const config = billingConfig();
  if (!config) return null;
  const { environment, token, startsAt } = config;
  return { environment, token, startsAt };
}
