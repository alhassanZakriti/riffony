"use client";

import { useSyncExternalStore } from "react";

const query = () => window.matchMedia("(pointer: coarse)");

function subscribe(onChange: () => void) {
  const mq = query();
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** True when the main way to point at the screen is a finger: phones and tablets. */
export function useTouchInput() {
  return useSyncExternalStore(
    subscribe,
    () => query().matches,
    () => false,
  );
}
