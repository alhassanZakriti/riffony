import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {}, removeItem: () => {} });
});
const db = vi.hoisted(() => ({
  saved: [] as [string, unknown][],
  fail: false,
  plan: null as { id: string; customerId: string } | null,
  lookedUp: [] as string[],
}));
vi.mock("@/lib/db/billing", () => {
  const save = (kind: string) => async (row: unknown) => {
    if (db.fail) throw new Error("down");
    db.saved.push([kind, row]);
  };
  return {
    saveSubscription: save("subscription"),
    saveCustomer: save("customer"),
    ensureCustomer: save("payer"),
    loadSubscription: async (userId: string) => {
      db.lookedUp.push(userId);
      return db.plan;
    },
  };
});
const auth = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock("@/lib/auth/server", () => ({
  auth: { getSession: async () => ({ data: auth.userId ? { user: { id: auth.userId } } : null }) },
}));
const sdk = vi.hoisted(() => ({ initialize: vi.fn() }));
vi.mock("@paddle/paddle-js", () => ({ initializePaddle: sdk.initialize }));

import { POST as openPortal } from "@/app/api/billing/portal/route";
import { POST } from "@/app/api/paddle/webhook/route";
import { loadPrices, openCheckout } from "@/features/billing/checkout";
import { loadPlan, mayPractice, usePlan } from "@/features/billing/plan-store";
import { accessFor, sessionsToday } from "@/lib/billing/access";
import { billingConfig, checkoutConfig } from "@/lib/billing/config";
import { visitorCountry } from "@/lib/billing/country";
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
    event_id: "evt_1",
    event_type: type,
    occurred_at: "2027-02-03T10:00:00.123456Z",
    data: {
      id: "sub_1",
      status: "active",
      customer_id: "ctm_1",
      custom_data: { userId: "user-1" },
      current_billing_period: { starts_at: "2027-02-03T10:00:00Z", ends_at: "2027-03-03T10:00:00Z" },
      scheduled_change: null,
      billing_cycle: { interval: "month", frequency: 1 },
      items: [
        {
          status: "active",
          quantity: 1,
          recurring: true,
          price: {
            id: "pri_month",
            product_id: "pro_1",
            unit_price: { amount: "499", currency_code: "USD" },
            unit_price_overrides: [],
            quantity: { minimum: 1, maximum: 1 },
          },
        },
      ],
      ...data,
    },
  });
const send = (body: string, signature: string | null = sign(body)) =>
  POST(new Request("http://localhost/api/paddle/webhook", { method: "POST", body, headers: signature ? { "Paddle-Signature": signature } : {} }));

beforeEach(() => {
  db.saved = [];
  db.fail = false;
  db.plan = null;
  db.lookedUp = [];
  auth.userId = null;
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
  it("must be signed, recent and unchanged", async () => {
    setUp();
    const body = message();
    const now = Date.now();
    const bad = [
      null, "", "ts=1", "h1=00", `ts=${Math.floor(now / 1000)};h1=zz`,
      sign(`${body} `, now), sign(body, now, "other"), sign(body, now, "key"), sign(body, now - 6 * 60_000),
    ];
    for (const signature of bad) expect((await send(body, signature)).status, String(signature)).toBe(401);
    expect(db.saved).toEqual([]);

    // While a secret is replaced, either signature will do, in either order.
    const [ts, h1] = sign(body).split(";");
    const other = `h1=${"0".repeat(64)}`;
    expect((await send(body, `${ts};${other};${h1}`)).status).toBe(200);
    expect((await send(body, `${ts};${h1};${other}`)).status).toBe(200);
  });

  it("save the plan of the account that paid, with what is due to change", async () => {
    setUp();
    for (const type of ["subscription.created", "subscription.updated", "subscription.canceled"]) {
      db.saved = [];
      const body = message({ scheduled_change: { action: "cancel", effective_at: "2027-03-03T10:00:00Z", resume_at: null } }, type);
      expect((await send(body)).status).toBe(200);
      expect(db.saved).toEqual([
        ["subscription", {
          subscriptionId: "sub_1", userId: "user-1", customerId: "ctm_1", priceId: "pri_month", productId: "pro_1", status: "active",
          periodEndsAt: "2027-03-03T10:00:00Z", scheduledChangeAction: "cancel", scheduledChangeAt: "2027-03-03T10:00:00Z",
          occurredAt: "2027-02-03T10:00:00.123456Z",
        }],
      ]);
    }
  });

  it("save who the customer is", async () => {
    setUp();
    for (const type of ["customer.created", "customer.updated"])
      expect((await send(message({ id: "ctm_1", email: "a@example.com" }, type))).status).toBe(200);
    expect(db.saved).toEqual(
      Array(2).fill(["customer", { customerId: "ctm_1", email: "a@example.com", occurredAt: "2027-02-03T10:00:00.123456Z" }]),
    );
  });

  it("note who paid, without giving access for the payment itself", async () => {
    setUp();
    expect((await send(message({ id: "txn_1", items: [], payments: [] }, "transaction.completed"))).status).toBe(200);
    expect(db.saved).toEqual([["payer", "ctm_1"]]);
  });

  it("change nothing when about something else, or before set-up", async () => {
    expect((await send(message())).status).toBe(503);
    setUp();
    expect((await send(message({}, "something.new"))).status).toBe(200);
    expect(db.saved).toEqual([]);
  });

  it("are asked for again when they can't be read or saved", async () => {
    setUp();
    expect((await send(message({ items: [] }))).status).toBe(500);
    db.fail = true;
    expect((await send(message())).status).toBe(500);
  });
});

describe("the page for managing a plan", () => {
  const paddleSays = (status: number, body: object) => {
    const request = vi.fn<(url: unknown, init?: RequestInit) => Promise<Response>>(async () => Response.json(body, { status }));
    vi.stubGlobal("fetch", request);
    return request;
  };

  it("needs an account, and asks nothing of anyone before that", async () => {
    setUp();
    const request = paddleSays(200, {});
    expect((await openPortal()).status).toBe(401);
    expect(db.lookedUp).toEqual([]);
    expect(request).not.toHaveBeenCalled();
  });

  it("needs a plan", async () => {
    setUp();
    auth.userId = "user-1";
    expect((await openPortal()).status).toBe(404);
  });

  it("opens for the signed-in account's own customer", async () => {
    setUp();
    auth.userId = "user-1";
    db.plan = { id: "sub_1", customerId: "ctm_1" };
    const request = paddleSays(201, {
      data: { id: "cpls_1", customer_id: "ctm_1", urls: { general: { overview: "https://portal.example/1" }, subscriptions: [] }, created_at: "2027-02-03T10:00:00Z" },
    });
    const response = await openPortal();
    expect(await response.json()).toEqual({ url: "https://portal.example/1" });
    expect(db.lookedUp).toEqual(["user-1"]);
    expect(String(request.mock.calls[0][0])).toBe("https://sandbox-api.paddle.com/customers/ctm_1/portal-sessions");
    expect(JSON.parse(String(request.mock.calls[0][1]?.body))).toEqual({ subscription_ids: ["sub_1"] });
  });

  it("says so when Paddle can't be reached", async () => {
    setUp();
    auth.userId = "user-1";
    db.plan = { id: "sub_1", customerId: "ctm_1" };
    paddleSays(403, { error: { type: "request_error", code: "forbidden", detail: "No", documentation_url: "" }, meta: { request_id: "1" } });
    expect((await openPortal()).status).toBe(502);
  });
});
