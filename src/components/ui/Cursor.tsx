"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import { useEffect, useState } from "react";

import { useRichPointer } from "../../lib/use-media-query";

const DOT = 14;
const PAD = 6;

type Mode = "dot" | "morph" | "frame" | "view";

/**
 * iPadOS-style pointer: a soft translucent dot that morphs into a highlight
 * the exact shape of the link or button underneath it. Elements marked
 * `data-cursor="view"` get a large "View" badge instead; `data-cursor="frame"`
 * gets a brighter outline.
 */
export default function Cursor() {
  const enabled = useRichPointer();
  const [mode, setMode] = useState<Mode>("dot");
  const [visible, setVisible] = useState(false);

  const spring = { stiffness: 480, damping: 38, mass: 0.4 };
  const x = useSpring(useMotionValue(-100), spring);
  const y = useSpring(useMotionValue(-100), spring);
  const width = useSpring(DOT, spring);
  const height = useSpring(DOT, spring);
  const radius = useSpring(DOT / 2, spring);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const root = document.documentElement;
    root.classList.add("has-custom-cursor");

    let lastX = -100;
    let lastY = -100;
    let settleTimer = 0;

    // Shapes the pointer for whatever sits under (px, py).
    const shapeFor = (px: number, py: number, target: Element | null) => {
      const event = { clientX: px, clientY: py };
      setVisible(true);

      const viewTarget = target?.closest<HTMLElement>("[data-cursor='view']");
      if (viewTarget) {
        setMode("view");
        width.set(96);
        height.set(96);
        radius.set(48);
        x.set(event.clientX - 48);
        y.set(event.clientY - 48);
        return;
      }

      const interactive = target?.closest<HTMLElement>("a, button");
      if (interactive) {
        const rect = interactive.getBoundingClientRect();
        // Only morph onto compact controls; large link areas keep the dot.
        if (rect.width < 420 && rect.height < 160) {
          const style = window.getComputedStyle(interactive);
          const elementRadius = Number.parseFloat(style.borderTopLeftRadius) || 12;
          // Let the highlight drift slightly toward the pointer, like iPadOS.
          const driftX = (event.clientX - (rect.left + rect.width / 2)) * 0.12;
          const driftY = (event.clientY - (rect.top + rect.height / 2)) * 0.12;
          // data-cursor="frame": a control that fills its whole surface (the
          // navigation island) gets a bright outline, as a faint fill would vanish.
          setMode(interactive.closest("[data-cursor='frame']") ? "frame" : "morph");
          width.set(rect.width + PAD * 2);
          height.set(rect.height + PAD * 2);
          radius.set(Math.min(elementRadius + PAD, (rect.height + PAD * 2) / 2));
          x.set(rect.left - PAD + driftX);
          y.set(rect.top - PAD + driftY);
          return;
        }
      }

      setMode("dot");
      width.set(DOT);
      height.set(DOT);
      radius.set(DOT / 2);
      x.set(event.clientX - DOT / 2);
      y.set(event.clientY - DOT / 2);
    };

    const onMove = (event: PointerEvent) => {
      lastX = event.clientX;
      lastY = event.clientY;
      shapeFor(lastX, lastY, event.target instanceof Element ? event.target : null);
    };

    // A click can open, close or move what is under a still pointer (the
    // navigation island morphs). Re-shape once that animation has settled.
    const onClick = () => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        shapeFor(lastX, lastY, document.elementFromPoint(lastX, lastY));
      }, 320);
    };

    const onLeave = () => setVisible(false);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("click", onClick, true);
    document.addEventListener("pointerleave", onLeave);

    return () => {
      root.classList.remove("has-custom-cursor");
      window.clearTimeout(settleTimer);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled, height, radius, width, x, y]);

  if (!enabled) {
    return null;
  }

  const look: Record<Mode, string> = {
    // Solid dot with a thin dark edge: readable on dark and light areas alike.
    // (mix-blend-mode: difference looked similar but forced the browser to
    // re-blend everything under it on every scroll frame.)
    dot: "bg-ink/90 ring-1 ring-black/40 shadow-[0_2px_8px_rgba(0,0,0,0.35)]",
    morph: "bg-glow/[0.12] ring-1 ring-glow/25",
    frame: "bg-glow/[0.06] ring-[1.5px] ring-glow/70 shadow-[0_0_18px_rgba(106,168,255,0.35)]",
    view: "fill-aurora shadow-[0_10px_40px_rgba(255,195,0,0.4)]",
  };

  return (
    <motion.div
      aria-hidden="true"
      className={`pointer-events-none fixed left-0 top-0 z-[100] flex items-center justify-center text-sm font-semibold transition-[background-color,box-shadow,opacity] duration-200 ${look[mode]}`}
      style={{ x, y, width, height, borderRadius: radius, opacity: visible ? 1 : 0 }}
    >
      {mode === "view" ? "View" : null}
    </motion.div>
  );
}
