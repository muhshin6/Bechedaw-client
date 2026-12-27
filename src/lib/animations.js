"use client";

import { useScroll, useTransform } from "motion/react";

/**
 * Shared Motion (motion/react) building blocks for Bechedaw's homepage motion.
 *
 * Plain variant objects plus one small hook, so sections can compose premium
 * scroll animations without re-defining timing in every component. JavaScript
 * only, no new dependencies, per AGENTS.md.
 *
 * Typical usage (client components only):
 *   const ref = useRef(null);
 *   <motion.section ref={ref} variants={staggerContainer} initial="hidden" whileInView="visible">
 *     <motion.div variants={staggerItem}>…</motion.div>
 *   </motion.section>
 */

/** Premium easing (cubic-bezier 0.16, 1, 0.3, 1): quick out, gentle settle. */
export const EASE_PREMIUM = [0.16, 1, 0.3, 1];

/** Single-element fade + rise entrance — headings, copy, CTAs, badges. */
export const fadeRise = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: EASE_PREMIUM },
  },
};

/** Parent wrapper: plays variant children in sequence when it enters view. */
export const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

/** Child of staggerContainer for grid items (cards, steps, category chips). */
export const staggerItem = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: EASE_PREMIUM },
  },
};

/**
 * Image reveal: top-to-bottom clip wipe plus fade.
 * Apply to a wrapper element (keep overflow-hidden + rounding on the wrapper)
 * so the <img> itself — including its onError fallback — stays untouched.
 */
export const imageReveal = {
  hidden: { opacity: 0, clipPath: "inset(0% 0% 100% 0%)" },
  visible: {
    opacity: 1,
    clipPath: "inset(0% 0% 0% 0%)",
    transition: { duration: 0.8, ease: EASE_PREMIUM },
  },
};

/**
 * Scroll-linked parallax value for a single element.
 *
 * The hook must be called in the component that renders the target element:
 * Motion waits for the ref to hydrate and throws a dev invariant if the
 * target never renders, so don't pass a ref to a conditionally absent node.
 *
 * @param {{ current: HTMLElement | null }} targetRef - element being parallaxed.
 * @param {object} [options]
 * @param {number[]} [options.range] - output stops across the scroll (two or
 *   more; default [-48, 48]).
 * @param {string[]} [options.offset] - useScroll offset pairs; default
 *   ["start end", "end start"] covers the element's full viewport transit.
 * @returns {import("motion/react").MotionValue<number>} wire up as
 *   style={{ y: value }} (or x / rotate on the same element).
 */
export function useParallax(targetRef, options = {}) {
  const { range = [-48, 48], offset = ["start end", "end start"] } = options;
  const first = range[0] ?? 0;
  const stops = range.length > 1 ? range : [first, first];
  const inputs = stops.map((_, index) => index / (stops.length - 1));
  const { scrollYProgress } = useScroll({ target: targetRef, offset });
  return useTransform(scrollYProgress, inputs, stops);
}
