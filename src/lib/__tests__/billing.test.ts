import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {}, removeItem: () => {} });
});
const db = vi.hoisted(() => ({ saved: [] as unknown[], fail: false }));
vi.mock("@/lib/db/billing", () => ({
  saveSubscription: async (event: unknown) => {
    if (db.fail) throw new Error("down");
    db.saved.push(event);
  },
}));

const sdk = vi.hoisted(() => ({ initialize: vi.fn() }));
vi.mock("@paddle/paddle-js", () => ({ initializePaddle: sdk.initialize }));

import { POST } from "@/app/api/paddle/webhook/route";
import { loadPrices, openCheckout } from "@/features/billing/checkout";
import { loadPlan, mayPractice, usePlan } from "@/features/billing/plan-store";
import { accessFor, sessionsToday } from "@/lib/billing/access";
import { billingConfig, checkoutConfig } from "@/lib/billing/config";
import { visitorCountry } from "@/lib/billing/country";
import { isFromPaddle } from "@/lib/billing/webhook";
import { tiersFor } from "@/lib/product/tiers";
import { useAppStore } from "@/lib/store";
import type { SessionRecord } from "@/types";

const SECRET = "pdl_ntfset_test";
const START = "2027-02-01T00:00:00.000Z";
const DAY = 24 * 60 * 60_000;

const setUp = () => {
  vi.stubEnv("PADDLE_ENVIRONMENT", "sandbox");
  vi.stubEnv("PADDLE_CLIENT_TOKEN", "test_token");
  vi.stubEnv("PADDLE_API_KEY", "key");
  vi.stubEnv("PADDLE_WEBHOOK_SECRET", SECRET);
  vi.stubEnv("PAID_PLANS_START", "2027-02-01");
};

const sign = (body: string, at = Date.now(), secret = SECRET) => {
  const ts = Math.floor(at / 1000);
  return `ts=${ts};h1=${createHmac("sha256", secret).update(`${ts}:${body}`).digest("hex")}`;
};
const message = (data: object = {}, type = "subscription.updated") =>
  JSON.stringify({
    event_type: type,
    occurred_at: "2027-02-03T10:00:00.123456Z",
    data: {
      id: "sub_1",
      status: "active",
      customer_id: "ctm_1",
      custom_data: { userId: "user-1" },
      current_billing_period: { starts_at: "2027-02-03T10:00:00Z", ends_at: "2027-03-03T10:00:00Z" },
      scheduled_change: null,
      items: [{ price: { id: "pri_month" }, quantity: 1 }],
      ...data,
    },
  });
const send = (body: string, signature: string | null = sign(body)) =>
  POST(new Request("http://localhost/api/paddle/webhook", { method: "POST", body, headers: signature ? { "Paddle-Signature": signature } : {} }));

beforeEach(() => {
  db.saved = [];
  db.fail = false;
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("settings", () => {
  it("leave paid plans off until every one is there", () => {
    expect(billingConfig()).toBeNull();
    setUp();
    expect(billingConfig()?.environment).toBe("sandbox");
    vi.stubEnv("PAID_PLANS_START", "soon");
    expect(billingConfig()).toBeNull();
  });

  it("keep the secrets away from the browser", () => {
    setUp();
    expect(Object.keys(checkoutConfig()!).sort()).toEqual(["environment", "startsAt", "token"]);
  });

  it("never guess which Paddle account to use", () => {
    setUp();
    for (const value of ["", "live", "Production"]) {
      vi.stubEnv("PADDLE_ENVIRONMENT", value);
      expect(() => billingConfig()).toThrow("PADDLE_ENVIRONMENT");
    }
    // A sandbox token on the live site, and the other way round.
    vi.stubEnv("PADDLE_ENVIRONMENT", "production");
    expect(() => billingConfig()).toThrow("live_");
    vi.stubEnv("PADDLE_CLIENT_TOKEN", "live_token");
    expect(billingConfig()?.environment).toBe("production");
  });
});

describe("the visitor's country", () => {
  const from = (code?: string) => visitorCountry(new Headers(code === undefined ? {} : { "x-vercel-ip-country": code }));
  it("is only ever a real country code", () => {
    expect(from("MA")).toBe("MA");
    expect(from("de")).toBe("DE");
    for (const code of [undefined, "", "XX", "T1", "OTHERS"]) expect(from(code)).toBeNull();
  });
});

describe("prices and checkout", () => {
  const paddle = {
    PricePreview: vi.fn(async ({ items }: { items: { priceId: string }[] }) => ({
      data: { details: { lineItems: items.map(({ priceId }) => ({ price: { id: priceId }, formattedTotals: { total: `€5,99 ${priceId}` } })) } },
    })),
    Checkout: { open: vi.fn() },
  };
  const config = { environment: "production" as const, token: "live_token", startsAt: START };
  beforeEach(() => {
    vi.stubGlobal("location", { origin: "https://riffony.pro" });
    vi.stubGlobal("document", { documentElement: { dataset: {} } });
    sdk.initialize.mockResolvedValue(paddle);
  });

  it("shows Paddle's own text, for the country when it is known", async () => {
    expect(await loadPrices(config, ["pri_a"], "DE")).toEqual({ pri_a: "€5,99 pri_a" });
    expect(paddle.PricePreview).toHaveBeenLastCalledWith({ items: [{ priceId: "pri_a", quantity: 1 }], address: { countryCode: "DE" } });
    await loadPrices(config, ["pri_a"], null);
    expect(paddle.PricePreview).toHaveBeenLastCalledWith({ items: [{ priceId: "pri_a", quantity: 1 }] });
  });

  it("opens a one-page overlay for the price, the account and /welcome", async () => {
    await openCheckout(config, "pri_a", { userId: "u", email: "a@example.com" }, () => {});
    expect(paddle.Checkout.open).toHaveBeenCalledWith(
      expect.objectContaining({
        items: [{ priceId: "pri_a", quantity: 1 }],
        customer: { email: "a@example.com" },
        customData: { userId: "u" },
        settings: expect.objectContaining({ displayMode: "overlay", variant: "one-page", successUrl: "https://riffony.pro/welcome" }),
      }),
    );
  });

  it("never mixes live and sandbox price IDs", () => {
    const ids = (environment: "production" | "sandbox") =>
      tiersFor(environment).flatMap((tier) => Object.values(tier.priceId)).filter(Boolean);
    expect(tiersFor("production").map((tier) => tier.name)).toEqual(["Starter", "Pro", "Advanced"]);
    expect(new Set(ids("production")).size).toBe(ids("production").length);
    for (const id of ids("sandbox")) expect(ids("production")).not.toContain(id);
  });
});

describe("access", () => {
  const start = Date.parse(START);
  const at = (createdAt: number, now: number, status?: string) =>
    accessFor({ createdAt: new Date(createdAt), subscription: status ? { status, periodEndsAt: null, endsAt: null } : null }, START, now);

  it("is open to everyone before paid plans start", () => {
    expect(at(start - DAY, start - 1).unlimited).toBe(true);
  });
  it("stays open for early accounts for 90 days", () => {
    expect(at(start - DAY, start + 89 * DAY)).toMatchObject({ unlimited: true, plan: "early", until: "2027-05-02T00:00:00.000Z" });
    expect(at(start - DAY, start + 90 * DAY)).toMatchObject({ unlimited: false, plan: "free" });
  });
  it("is limited for new accounts, unless they pay", () => {
    expect(at(start + DAY, start + 2 * DAY).unlimited).toBe(false);
    for (const status of ["active", "trialing", "past_due"]) expect(at(start + DAY, start + 2 * DAY, status).plan).toBe("paid");
    for (const status of ["canceled", "paused"]) expect(at(start + DAY, start + 2 * DAY, status).plan).toBe("free");
  });
});

describe("the daily limit", () => {
  const session = (startedAt: Date) => ({ startedAt: startedAt.toISOString() }) as SessionRecord;
  const plan = { unlimited: false, plan: "free" as const, until: null, userId: "u", email: "", freeSessions: 2, managed: false, paymentFailed: false, renewsAt: null, endsAt: null };
  const yesterday = new Date(Date.now() - DAY);
  beforeEach(() => vi.stubGlobal("fetch", vi.fn(async () => Response.json({ plan }))));

  it("counts today only", () => {
    expect(sessionsToday([session(yesterday), session(new Date())])).toBe(1);
  });
  it("leaves out the timing test anyone can take", () => {
    expect(sessionsToday([{ ...session(new Date()), exercise: "tempo-test" }])).toBe(0);
  });
  it("tells a signed-out visitor from a failed request", async () => {
    const answer = async (response: Response) => {
      vi.stubGlobal("fetch", async () => response);
      await loadPlan();
      return usePlan.getState().account;
    };
    expect(await answer(new Response(null, { status: 500 }))).toBe("unknown");
    expect(await answer(new Response(null, { status: 401 }))).toBe("signed-out");
    expect(await answer(Response.json({ plan }))).toBe("signed-in");
  });
  it("stops practice once used up, and says so", () => {
    useAppStore.setState({ sessions: [session(yesterday), session(new Date())] });
    usePlan.setState({ plan, limitShown: false });
    expect(mayPractice()).toBe(true);
    useAppStore.setState({ sessions: [session(new Date()), session(new Date())] });
    expect(mayPractice()).toBe(false);
    expect(usePlan.getState().limitShown).toBe(true);
  });
  it("never stops a paid plan, or anyone whose plan isn't known", () => {
    useAppStore.setState({ sessions: Array.from({ length: 9 }, () => session(new Date())) });
    usePlan.setState({ plan: { ...plan, unlimited: true } });
    expect(mayPractice()).toBe(true);
    usePlan.setState({ plan: null });
    expect(mayPractice()).toBe(true);
  });
});

describe("messages from Paddle", () => {
  it("must be signed, recent and unchanged", () => {
    const now = Date.now();
    expect(isFromPaddle("{}", sign("{}", now), SECRET, now)).toBe(true);
    expect(isFromPaddle("{} ", sign("{}", now), SECRET, now)).toBe(false);
    expect(isFromPaddle("{}", sign("{}", now, "other"), SECRET, now)).toBe(false);
    expect(isFromPaddle("{}", sign("{}", now - 6 * 60_000), SECRET, now)).toBe(false);
    for (const header of [null, "", "ts=1", "h1=00", `ts=${Math.floor(now / 1000)};h1=zz`]) expect(isFromPaddle("{}", header, SECRET, now)).toBe(false);
    // While a secret is replaced, either signature will do.
    const [ts, h1] = sign("{}", now).split(";");
    expect(isFromPaddle("{}", `${ts};h1=${"0".repeat(64)};${h1}`, SECRET, now)).toBe(true);
  });

  it("save the plan of the account that paid", async () => {
    setUp();
    expect((await send(message({ scheduled_change: { action: "cancel", effective_at: "2027-03-03T10:00:00Z" } }))).status).toBe(200);
    expect(db.saved).toEqual([
      {
        subscriptionId: "sub_1", userId: "user-1", customerId: "ctm_1", priceId: "pri_month", status: "active",
        periodEndsAt: "2027-03-03T10:00:00Z", endsAt: "2027-03-03T10:00:00Z", occurredAt: "2027-02-03T10:00:00.123456Z",
      },
    ]);
  });

  it("change nothing when unsigned, about something else, or before set-up", async () => {
    expect((await send(message())).status).toBe(503);
    setUp();
    expect((await send(message(), null)).status).toBe(401);
    expect((await send(message({}, "transaction.completed"))).status).toBe(200);
    expect(db.saved).toEqual([]);
  });

  it("are asked for again when saving fails", async () => {
    setUp();
    db.fail = true;
    expect((await send(message())).status).toBe(500);
  });
});
