const EVENTS = ["pointermove", "pointerdown", "touchstart", "wheel", "scroll", "keydown"] as const;

/** Runs `fn` once, the first time the visitor does anything on the page. Returns a cleanup function. */
export function onFirstInteraction(fn: () => void): () => void {
  const stop = () => EVENTS.forEach((e) => window.removeEventListener(e, run));
  const run = () => { stop(); fn(); };
  // Already scrolled, for example after the back button or a reload.
  if (window.scrollY > 0) { fn(); return () => {}; }
  EVENTS.forEach((e) => window.addEventListener(e, run, { passive: true }));
  return stop;
}
