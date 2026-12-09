"use client";

import { motion, useMotionValue, useScroll, useTransform } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";

import { useMediaQuery } from "../../lib/use-media-query";

type SectionHeadingProps = {
  align?: "left" | "right";
  eyebrow: string;
  index: string;
  title: ReactNode;
};

/** Wide display headline that drifts sideways with scroll, plus an iOS-style pill tag. */
export default function SectionHeading({
  align = "left",
  eyebrow,
  index,
  title,
}: SectionHeadingProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  // Sideways drift only where there is room for it; on phones it would push the title off-screen.
  const wide = useMediaQuery("(min-width: 768px)");
  const amount = useMotionValue(0);
  useEffect(() => {
    amount.set(wide ? (align === "left" ? 50 : -50) : 0);
  }, [align, amount, wide]);
  const x = useTransform(() => (scrollYProgress.get() * 2 - 1) * amount.get());

  return (
    <div
      ref={ref}
      className={`mb-12 flex flex-col gap-6 md:mb-20 ${align === "right" ? "md:items-end md:text-right" : ""}`}
    >
      <span className="glass inline-flex w-fit items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4 text-[13px] font-medium text-haze">
        <span className="fill-aurora grid size-7 place-items-center rounded-full text-xs font-semibold tabular-nums">
          {index}
        </span>
        {eyebrow}
      </span>
      <motion.h2
        style={{ x }}
        className="break-words font-display text-[11.5vw] font-bold leading-[0.9] tracking-[-0.04em] md:text-7xl lg:text-[6.5rem]"
      >
        {title}
      </motion.h2>
    </div>
  );
}
