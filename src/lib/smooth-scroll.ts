"use client";

import type Lenis from "lenis";

let instance: Lenis | null = null;

export function setLenis(lenis: Lenis | null) {
  instance = lenis;
}

/**
 * Current scroll position without touching the DOM. Lenis already tracks it;
 * reading window.scrollY can force the browser to finish a pending layout.
 */
export function getScrollY(): number {
  return instance ? instance.animatedScroll : window.scrollY;
}

const easeOutQuart = (t: number) => 1 - (1 - t) ** 4;

/** Where a section's first content should stop: just under the Dynamic Island. */
function contentLine(): number {
  return window.innerWidth >= 768 ? 80 : 72;
}

/**
 * Glides to an in-page target ("#events", "#top", an element). Uses Lenis when
 * it is running, otherwise the browser's native smooth scrolling.
 *
 * Sections carry generous top padding, so aiming at a section's edge would
 * leave its heading hanging far below the island. The scroll target is the
 * section's content instead: its edge plus its top padding, minus the
 * content line under the island.
 */
export function smoothScrollTo(target: string | HTMLElement) {
  const element =
    typeof target === "string"
      ? target === "#top" || target === "#"
        ? document.body
        : document.querySelector<HTMLElement>(target)
      : target;
  if (!element) {
    return;
  }

  // data-scroll-flush: the section already starts its content at the line
  // (e.g. the pinned Work section, whose padding sits inside the pin).
  const flush = element === document.body || element.dataset.scrollFlush !== undefined;
  const paddingTop = Number.parseFloat(getComputedStyle(element).paddingTop) || 0;
  const offset = flush ? 0 : paddingTop - contentLine();

  if (instance) {
    instance.scrollTo(element === document.body ? 0 : element, {
      offset,
      duration: 1.3,
      easing: easeOutQuart,
    });
    return;
  }

  const top = element === document.body ? 0 : element.getBoundingClientRect().top + window.scrollY + offset;
  window.scrollTo({ top, behavior: "smooth" });
}

/** Glides to an absolute page offset (used by the Work carousel snapping). */
export function glideToY(y: number, duration = 0.6) {
  if (instance) {
    instance.scrollTo(y, { duration, easing: easeOutQuart });
    return;
  }
  window.scrollTo({ top: y, behavior: "smooth" });
}

/** Nudges the scroll target by a delta, keeping Lenis' smoothing (trackpad swipes). */
export function nudgeScroll(delta: number, min: number, max: number) {
  if (instance) {
    const target = Math.min(max, Math.max(min, instance.targetScroll + delta));
    instance.scrollTo(target);
    return;
  }
  window.scrollTo({ top: Math.min(max, Math.max(min, window.scrollY + delta)) });
}
