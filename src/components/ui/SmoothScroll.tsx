"use client";

import { cancelFrame, frame } from "framer-motion";
import Lenis from "lenis";
import { useEffect } from "react";

import { setLenis, smoothScrollTo } from "../../lib/smooth-scroll";

/**
 * One Lenis instance for the whole page.
 * - Lenis is stepped from framer-motion's own frame loop (read/update phase),
 *   so each frame scrolls first and then framer applies scroll-linked styles:
 *   one loop, no second rAF, no layout being flushed twice per frame.
 * - Touch devices keep native scrolling (`syncTouch: false`), which is the
 *   cheapest and feels right on phones.
 * - Always on, like v1: many desktops report "reduced motion" just because
 *   OS animations are off, and the site should still glide. Decorative loops
 *   (aurora, marquee, shimmer) still stop for reduced motion via CSS.
 * Every in-page link (`href="#..."`) glides to its section instead of jumping.
 * Add `data-lenis-prevent` to any element that must scroll on its own.
 */
export default function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({
      autoRaf: false,
      lerp: 0.12, // a touch quicker to settle than 0.1, so stops feel firmer
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: 1,
      // Lenis >= 1.3.2x jumps instead of gliding under reduced motion; v1 glided.
      respectReducedMotion: false,
    });
    setLenis(lenis);
    const step = ({ timestamp }: { timestamp: number }) => lenis.raf(timestamp);
    frame.update(step, true);

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey) {
        return;
      }
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      const href = link?.getAttribute("href");
      if (!href || !href.startsWith("#")) {
        return;
      }
      event.preventDefault();
      smoothScrollTo(href);
    };

    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      cancelFrame(step);
      setLenis(null);
      lenis.destroy();
    };
  }, []);

  return null;
}
