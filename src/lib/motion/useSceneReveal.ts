import { useEffect, type RefObject } from "react";
import { watchViewportReveal } from "./viewportRevealFallback";

/**
 * useSceneReveal — progressive-enhancement scroll reveal.
 *
 * Contract:
 *  • Content is ALWAYS visible by default. Hidden reveal styles only
 *    apply to elements marked with `[data-scene-ready="1"]`.
 *  • If the target element is already inside (or near) the viewport
 *    at mount, we NEVER hide it. `data-scene="in"` is set immediately
 *    so already-visible content does not flicker.
 *  • Otherwise we mark it `data-scene-ready="1"` (opts the CSS reveal
 *    in), then flip to `data-scene="in"` on first intersection.
 *  • The IntersectionObserver disconnects the moment it fires — one
 *    reveal per element per lifetime. StrictMode double-mount is a
 *    no-op because the second pass sees `data-scene="in"` already.
 *  • Under `prefers-reduced-motion: reduce`, we skip the reveal-ready
 *    hidden state entirely — final state is painted on mount and the
 *    reduced-motion CSS block guarantees no transform/opacity delay.
 *  • Runs on every pointer type. Coarse pointer does NOT disable it.
 *
 * Never call more than once per element.
 */
export interface UseSceneRevealOptions {
  /** IntersectionObserver rootMargin. Default nudges reveal slightly early. */
  rootMargin?: string;
  /** Intersection threshold. Default 0.12. */
  threshold?: number;
  /** Disable the reveal entirely (fully static). */
  disabled?: boolean;
}

export function activateSceneReveal(
  el: HTMLElement,
  options: UseSceneRevealOptions = {},
): () => void {
  const { rootMargin = "0px 0px -10% 0px", threshold = 0.12, disabled = false } = options;
  if (disabled || el.dataset.scene === "in") return () => undefined;

  const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced || typeof IntersectionObserver === "undefined") {
    el.dataset.scene = "in";
    return () => undefined;
  }

  const rect = el.getBoundingClientRect();
  const viewportH = window.innerHeight || document.documentElement.clientHeight;
  if (rect.top < viewportH * 0.92 && rect.bottom > 0) {
    el.dataset.scene = "in";
    return () => undefined;
  }

  el.dataset.sceneReady = "1";
  let stopFallback: () => void = () => undefined;
  const reveal = () => {
    el.dataset.scene = "in";
    io.disconnect();
    stopFallback();
  };
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) reveal();
    },
    { rootMargin, threshold },
  );
  stopFallback = watchViewportReveal(el, reveal);
  io.observe(el);
  return () => {
    io.disconnect();
    stopFallback();
  };
}

export function useSceneReveal<T extends HTMLElement>(
  ref: RefObject<T | null>,
  options: UseSceneRevealOptions = {},
): void {
  const { rootMargin = "0px 0px -10% 0px", threshold = 0.12, disabled = false } = options;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return activateSceneReveal(el, { rootMargin, threshold, disabled });
  }, [ref, rootMargin, threshold, disabled]);
}
