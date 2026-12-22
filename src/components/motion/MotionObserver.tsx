"use client";
import { useEffect } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·#";
const SELECTOR = ".fx:not(.in), [data-scramble]:not(.in), [data-count]:not(.in)";

/** Small mono labels: random glyphs settle into the real text. */
function scramble(el: Element) {
  const node = el.firstChild;
  if (!node) return;
  const text = node.nodeValue ?? "";
  const start = performance.now();
  const tick = (now: number) => {
    const p = Math.min(1, (now - start) / 900);
    const settled = Math.floor(p * text.length);
    node.nodeValue = p === 1 ? text : Array.from(text, (ch, i) =>
      i < settled || ch === " " ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]).join("");
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function countUp(el: Element) {
  const node = el.firstChild;
  if (!node) return;
  const to = Number(node.nodeValue);
  const start = performance.now();
  const tick = (now: number) => {
    const p = Math.min(1, (now - start) / 1600);
    node.nodeValue = String(p === 1 ? to : Math.round(to * (1 - 2 ** (-10 * p))));
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/**
 * Plays every scroll-in effect on the public site. The effects are plain CSS
 * (globals.css, "Scroll effects"); this one observer only adds the `in` class
 * the first time an element is seen, so pages carry no animation library.
 */
export function MotionObserver() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        e.target.classList.add("in");
        if (e.target.hasAttribute("data-scramble")) scramble(e.target);
        if (e.target.hasAttribute("data-count")) countUp(e.target);
      }
    }, { rootMargin: "-60px 0px" });
    const scan = () => document.querySelectorAll(SELECTOR).forEach((el) => io.observe(el));
    scan();
    // Pages opened through in-site links are added to the document later.
    let queued = 0;
    const mo = new MutationObserver((changes) => {
      if (queued || !changes.some((c) => c.addedNodes.length)) return;
      queued = requestAnimationFrame(() => { queued = 0; scan(); });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); cancelAnimationFrame(queued); };
  }, []);
  return null;
}
