import { initializePaddle, type Paddle } from "@paddle/paddle-js";
import type { CheckoutConfig } from "@/lib/billing/config";

let loading: Promise<Paddle> | null = null;
let onPaid: (() => void) | null = null;

/** Loads Paddle's script the first time prices or a checkout are needed. */
function paddle({ environment, token }: CheckoutConfig): Promise<Paddle> {
  loading ??= initializePaddle({
    environment,
    token,
    eventCallback: (event) => {
      if (event.name === "checkout.completed") onPaid?.();
    },
  }).then((instance) => {
    if (!instance) throw new Error("Paddle didn’t load");
    return instance;
  });
  // Starting Paddle can be tried again, though a script that didn't load needs a fresh page.
  loading.catch(() => (loading = null));
  return loading;
}

/** Each price ID's total as Paddle writes it, in the visitor's own currency. Without a country, Paddle finds it itself. */
export async function loadPrices(
  config: CheckoutConfig,
  priceIds: string[],
  country: string | null,
): Promise<Record<string, string>> {
  const { data } = await (await paddle(config)).PricePreview({
    items: priceIds.map((priceId) => ({ priceId, quantity: 1 })),
    ...(country && { address: { countryCode: country } }),
  });
  const totals = Object.fromEntries(data.details.lineItems.map((line) => [line.price.id, line.formattedTotals.total]));
  if (priceIds.some((id) => !totals[id])) throw new Error("A price is missing");
  return totals;
}

/** Paddle sends the buyer to /welcome once paid. `paid` runs just before that. */
export async function openCheckout(
  config: CheckoutConfig,
  priceId: string,
  account: { userId: string; email: string },
  paid: () => void,
) {
  const instance = await paddle(config);
  onPaid = paid;
  instance.Checkout.open({
    items: [{ priceId, quantity: 1 }],
    customer: { email: account.email },
    // Comes back in Paddle's messages, and says whose plan it is.
    customData: { userId: account.userId },
    settings: {
      displayMode: "overlay",
      variant: "one-page",
      theme: document.documentElement.dataset.theme === "light" ? "light" : "dark",
      allowLogout: false,
      successUrl: new URL("/welcome", location.origin).toString(),
    },
  });
}
