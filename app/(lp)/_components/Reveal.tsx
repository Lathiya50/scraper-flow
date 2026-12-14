"use client";
// Reveal on scroll for the landing page. Content renders visible (also without
// JavaScript); on mount, if motion is allowed, the element is "armed" (hidden)
// and shown when it scrolls into view. Children can key off [data-rv="in"] for
// staggered step and bar animations (app/(lp)/landing.css).
import { createElement, useEffect, useRef, type CSSProperties, type ReactNode } from "react";

export function Reveal({
  as = "div",
  className,
  style,
  still,
  children,
  ...rest
}: {
  as?: "div" | "ol" | "ul" | "li";
  className?: string;
  style?: CSSProperties;
  /** Don't fade the wrapper itself; only children react to data-rv. */
  still?: boolean;
  children?: ReactNode;
  [key: `aria-${string}`]: string | undefined;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof IntersectionObserver === "undefined") return;
    const r = el.getBoundingClientRect();
    el.dataset.rv = "armed";
    if (r.height > 0 && r.top < window.innerHeight && r.bottom > 0) {
      // Already on screen: play the entrance once on the next frame
      requestAnimationFrame(() => requestAnimationFrame(() => (el.dataset.rv = "in")));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.dataset.rv = "in";
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return createElement(as, { ref, className, style, "data-rv-still": still ? "" : undefined, ...rest }, children);
}
