"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** Seconds to wait before the fade starts (for staggering neighbours). */
  delay?: number;
  /** Distance to slide up from, in px. */
  y?: number;
};

/**
 * One IntersectionObserver shared by every Reveal (cheaper than one each).
 * The trigger zone reaches 300px below the screen, so content is already fading
 * in, or finished, by the time it scrolls into view: nothing pops in while you
 * look at it, and the work is spread out instead of landing in one frame.
 */
let observer: IntersectionObserver | null = null;
const callbacks = new WeakMap<Element, () => void>();

function getObserver() {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          callbacks.get(entry.target)?.();
          observer?.unobserve(entry.target);
        }
      }
    },
    // The top margin is huge on purpose: whatever lies above the screen counts
    // as "reached", so a jump (menu link, reload mid-page) never leaves skipped
    // content hidden. Below the screen only the next 300px counts.
    { rootMargin: "20000px 0px 300px 0px" },
  );
  return observer;
}

/**
 * Fades and slides its content up the first time it nears the viewport. A plain
 * CSS transition (opacity and transform only, run by the browser, no per-frame
 * JavaScript), unlike the spring animation it replaces.
 */
export default function Reveal({ children, className, delay = 0, y = 20 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    callbacks.set(el, () => el.setAttribute("data-in", "true"));
    getObserver().observe(el);
    return () => {
      getObserver().unobserve(el);
      callbacks.delete(el);
    };
  }, []);

  return (
    <div
      ref={ref}
      className={`reveal${className ? ` ${className}` : ""}`}
      style={{ "--reveal-y": `${y}px`, "--reveal-delay": `${delay}s` } as CSSProperties}
    >
      {children}
    </div>
  );
}
