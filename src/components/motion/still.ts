/** True when the person asked for less motion, in the app or in their system. Browser only. */
export const prefersStill = () =>
  document.documentElement.dataset.reducedMotion === "true" ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
