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
  // A failed load can be tried again.
  loading.catch(() => (loading = null));
  return loading;
}

/** Prices in the visitor's own currency, tax included. */
export async function loadPrices(config: CheckoutConfig): Promise<{ monthly: string; yearly: string }> {
  const { data } = await (await paddle(config)).PricePreview({
    items: [config.monthlyPriceId, config.yearlyPriceId].map((priceId) => ({ priceId, quantity: 1 })),
  });
  const priceOf = (id: string) => {
    const item = data.details.lineItems.find((line) => line.price.id === id);
    if (!item) throw new Error("A price is missing");
    return item.formattedTotals.total;
  };
  return { monthly: priceOf(config.monthlyPriceId), yearly: priceOf(config.yearlyPriceId) };
}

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
      theme: document.documentElement.dataset.theme === "light" ? "light" : "dark",
      allowLogout: false,
    },
  });
}
