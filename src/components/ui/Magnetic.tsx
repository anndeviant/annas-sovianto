"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";

import { useRichPointer } from "../../lib/use-media-query";

type MagneticProps = {
  children: ReactNode;
  className?: string;
  /** How far past the element's edge the pull starts, in px. */
  radius?: number;
  /** Fraction of the cursor offset the element follows. */
  strength?: number;
};

/** Pulls its child toward the cursor when the cursor comes within range. */
export default function Magnetic({
  children,
  className = "",
  radius = 80,
  strength = 0.3,
}: MagneticProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const enabled = useRichPointer();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 220, damping: 18, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 220, damping: 18, mass: 0.4 });

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const onMove = (event: PointerEvent) => {
      const element = ref.current;
      if (!element) {
        return;
      }

      const rect = element.getBoundingClientRect();
      // Measure from the resting position, not the displaced one.
      const centerX = rect.left + rect.width / 2 - x.get();
      const centerY = rect.top + rect.height / 2 - y.get();
      const dx = event.clientX - centerX;
      const dy = event.clientY - centerY;
      const reach = Math.max(rect.width, rect.height) / 2 + radius;

      if (Math.hypot(dx, dy) < reach) {
        x.set(dx * strength);
        y.set(dy * strength);
      } else {
        x.set(0);
        y.set(0);
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [enabled, radius, strength, x, y]);

  return (
    <motion.span
      ref={ref}
      className={`inline-flex ${className}`}
      style={{ x: springX, y: springY }}
    >
      {children}
    </motion.span>
  );
}
