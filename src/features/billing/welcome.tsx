"use client";

import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { HOME } from "@/lib/auth/callback";
import { justPaid } from "./payment-note";
import { loadPlan } from "./plan-store";

/** How long to wait for Paddle to tell us about a payment: tries, two seconds apart. */
const CONFIRM_TRIES = 15;

const MESSAGES = {
  checking: { title: "Checking your plan", text: "This takes a few seconds." },
  active: { title: "Welcome to Riffony", text: "Your plan is active. Practice as much as you like." },
  starting: {
    title: "Payment received",
    text: "Your plan can take a few minutes to start. You’ll see it in your settings. There’s no need to pay again.",
  },
  none: {
    title: "No paid plan yet",
    text: "We couldn’t find a paid plan on this account. If you’ve just paid, it can take a few minutes to show in your settings.",
  },
};

/** Where Paddle sends people after paying. Anyone can open the address, so it only says what the account shows. */
export function Welcome() {
  const [state, setState] = useState<keyof typeof MESSAGES>("checking");

  useEffect(() => {
    let left = false;
    const confirm = async () => {
      let paid = false;
      for (let i = 0; i < CONFIRM_TRIES && !left; i++) {
        const plan = await loadPlan();
        if (left) return;
        if (plan?.plan === "paid") return setState("active");
        paid ||= plan !== null && justPaid(plan.userId);
        if (paid) setState("starting");
        await new Promise((done) => setTimeout(done, 2000));
      }
      if (!left && !paid) setState("none");
    };
    void confirm();
    return () => {
      left = true;
    };
  }, []);

  const { title, text } = MESSAGES[state];
  return (
    <section className="mx-auto max-w-2xl px-4 py-14 sm:px-6 sm:py-20">
      <div role="status">
        <h1 className="heading-caps text-3xl sm:text-4xl">{title}</h1>
        <p className="mt-4 text-lg text-muted">{text}</p>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <ButtonLink href={HOME} variant="primary" size="lg" className="max-sm:w-full">
          Open app
        </ButtonLink>
        <ButtonLink href="/settings" size="lg" className="max-sm:w-full">
          See your plan
        </ButtonLink>
      </div>
    </section>
  );
}
