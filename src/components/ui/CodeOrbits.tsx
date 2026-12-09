"use client";

import { useEffect, useRef, type CSSProperties } from "react";

/**
 * Code tokens for the hero orbits, at most 3 characters each so they stay
 * readable at a glance: binary, operators and expressions, regex pieces (the
 * kind used to validate a password) and lambdas.
 */
const TOKENS = [
  // binary
  "01", "10", "101", "110", "011", "0", "1",
  // operators and expressions
  "=>", "&&", "||", "!=", "==", "<=", ">=", "++", "+=", "::", "?:", "...", "%", "fx",
  // regex (password validation and friends)
  "\\d", "\\w", "\\s", "\\S", ".*", "^", "$", "(?=", "{8}", "[^]", "a-z", "A-Z", "0-9", "+?", "\\b",
  // lambda and maths
  "λ", "λx", "fn", "Σ", "∀", "∃", "≠", "→",
  // code
  "</>", "{}", "[]", "()", "#", "//", "/*", "@", "&",
];

const SIZES = [11, 13, 15, 18, 22];
const TONES = ["gold", "blue", "ink", "blue", "ink"] as const;

/** Rings, outer to inner: Tailwind classes, speed, direction and how many token slots ride on it. */
const RINGS = [
  { ring: "top-[14%] w-[92%] border-glow/[0.12]", duration: "40s", direction: "normal", slots: 5 },
  { ring: "top-[20%] w-[78%] border-glow/[0.08]", duration: "30s", direction: "reverse", slots: 4 },
  { ring: "top-[26%] w-[64%] border-amber/20", duration: "22s", direction: "normal", slots: 3 },
] as const;

const SWAP_MS = 700;

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

/** Gives a slot a fresh random token, size and tone, and shows it. */
function fill(el: HTMLElement) {
  el.textContent = pick(TOKENS);
  el.style.fontSize = `${pick(SIZES)}px`;
  el.dataset.tone = pick(TONES);
  el.dataset.on = "true";
}

/**
 * Orbit rings with code tokens (wide screens only). Every slot rides its own
 * rotating layer (transform only, on the GPU) and counter-rotates to stay
 * upright. A light timer swaps one slot at a time: it fades out, then later
 * fades back in as a new random token, so several tokens are always visible
 * and the set keeps changing. Tokens are written straight into the DOM, so the
 * swaps never re-render React. The timer idles when the hero is off screen,
 * the tab is hidden, the screen is narrow or the visitor prefers less motion.
 */
export default function CodeOrbits() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) {
      return;
    }
    const slots = [...root.querySelectorAll<HTMLElement>("[data-slot]")];
    // Start with most slots showing, at random.
    slots.forEach((slot) => {
      fill(slot);
      if (Math.random() < 0.3) {
        slot.dataset.on = "false";
      }
    });

    const wide = window.matchMedia("(min-width: 1280px)");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = true;
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
    });
    observer.observe(root);

    const timer = window.setInterval(() => {
      if (!inView || document.hidden || !wide.matches || still.matches) {
        return;
      }
      const slot = pick(slots);
      if (slot.dataset.on === "true") {
        slot.dataset.on = "false";
      } else {
        fill(slot);
      }
    }, SWAP_MS);

    return () => {
      window.clearInterval(timer);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="absolute inset-0 hidden [mask-image:linear-gradient(to_bottom,black_55%,transparent_72%)] xl:block"
    >
      {RINGS.map((ring, ringIndex) => (
        <div
          key={ring.ring}
          className={`absolute left-1/2 aspect-square -translate-x-1/2 rounded-full border ${ring.ring}`}
        >
          {Array.from({ length: ring.slots }, (_, slot) => (
            <div
              key={slot}
              className="orbit-sat"
              style={
                {
                  // Evenly spread, each ring offset so tokens do not line up.
                  "--start": `${(360 / ring.slots) * slot + ringIndex * 37}deg`,
                  "--dur": ring.duration,
                  "--dir": ring.direction,
                } as CSSProperties
              }
            >
              <span data-slot className="orbit-glyph" data-on="false" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
