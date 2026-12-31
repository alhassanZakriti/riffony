import { cleanEnv } from "@/lib/env";

/** What the browser needs to show prices and open Paddle's checkout. None of it is secret. */
export interface CheckoutConfig {
  environment: "sandbox" | "production";
  token: string;
  monthlyPriceId: string;
  yearlyPriceId: string;
  /** The day paid plans start. Until then everything stays free. */
  startsAt: string;
}

export interface BillingConfig extends CheckoutConfig {
  apiKey: string;
  webhookSecret: string;
}

/** Null until every setting is filled in, which keeps Riffony fully free. See docs/payments.md. */
export function billingConfig(): BillingConfig | null {
  const token = cleanEnv(process.env.PADDLE_CLIENT_TOKEN);
  const apiKey = cleanEnv(process.env.PADDLE_API_KEY);
  const webhookSecret = cleanEnv(process.env.PADDLE_WEBHOOK_SECRET);
  const monthlyPriceId = cleanEnv(process.env.PADDLE_PRICE_MONTHLY);
  const yearlyPriceId = cleanEnv(process.env.PADDLE_PRICE_YEARLY);
  const start = Date.parse(cleanEnv(process.env.PAID_PLANS_START) ?? "");
  if (!token || !apiKey || !webhookSecret || !monthlyPriceId || !yearlyPriceId || Number.isNaN(start)) return null;
  return {
    // Real money only when asked for by name.
    environment: cleanEnv(process.env.PADDLE_ENVIRONMENT) === "production" ? "production" : "sandbox",
    token,
    apiKey,
    webhookSecret,
    monthlyPriceId,
    yearlyPriceId,
    startsAt: new Date(start).toISOString(),
  };
}

export function checkoutConfig(): CheckoutConfig | null {
  const config = billingConfig();
  if (!config) return null;
  const { environment, token, monthlyPriceId, yearlyPriceId, startsAt } = config;
  return { environment, token, monthlyPriceId, yearlyPriceId, startsAt };
}
