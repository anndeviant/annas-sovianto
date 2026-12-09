"use client";

import { animate, useInView } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";

import Reveal from "../ui/Reveal";

export type Stat = {
  /** Section the widget scrolls to when tapped. */
  href: string;
  icon: "projects" | "orgs" | "events" | "years";
  label: string;
  suffix?: string;
  value: number;
};

type StatsProps = {
  stats: Stat[];
};

/**
 * iOS-style widget row with numbers that count up the first time they are seen.
 */
export default function Stats({ stats }: StatsProps) {
  if (!stats.some((stat) => stat.value > 0)) {
    return null;
  }

  return (
    <section aria-label="Highlights" className="relative px-6 py-10 md:px-10 md:py-16">
      <StatWidgets stats={stats} className="mx-auto max-w-[1120px] grid-cols-2 md:grid-cols-4" />
    </section>
  );
}

/** The 2×2 / 1×4 widget grid, shared by the standalone row and the hero. */
export function StatWidgets({
  stats,
  className = "",
  compact = false,
}: {
  stats: Stat[];
  className?: string;
  compact?: boolean;
}) {
  const visible = stats.filter((stat) => stat.value > 0);
  return (
      <ul className={`grid gap-3 md:gap-4 ${className}`}>
        {visible.map((stat, index) => (
          <li key={stat.label}>
            <Reveal delay={0.07 * index} className="h-full">
              <a
                href={stat.href}
                className={`glass group flex h-full flex-col justify-between rounded-[28px] transition-transform duration-300 hover:-translate-y-1 ${
                  compact ? "gap-4 p-4" : "gap-6 p-5 md:p-6"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="fill-aurora grid size-10 place-items-center rounded-[12px]" aria-hidden="true">
                    {icons[stat.icon]}
                  </span>
                  <span className="text-dusk transition-colors group-hover:text-amber" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M7 17 17 7M8 7h9v9" />
                    </svg>
                  </span>
                </div>
                <div>
                  <p
                    className={`text-aurora font-display font-extrabold leading-none tracking-[-0.05em] tabular-nums ${
                      compact ? "text-4xl" : "text-5xl md:text-6xl"
                    }`}
                  >
                    <CountUp value={stat.value} pad={!stat.suffix} />
                    {stat.suffix}
                  </p>
                  <p className={`mt-2 font-semibold text-ink ${compact ? "text-[13px] leading-snug" : "text-sm md:text-[15px]"}`}>{stat.label}</p>
                </div>
              </a>
            </Reveal>
          </li>
        ))}
      </ul>
  );
}

/** Counts up to `value`; `pad` shows two digits ("06"), off for values like "4+". */
function CountUp({ value, pad }: { value: number; pad: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const final = formatCount(value, pad);

  useEffect(() => {
    const element = ref.current;
    if (!inView || !element) {
      return;
    }
    // Writes straight to the DOM: no React re-render per frame.
    const controls = animate(0, value, {
      duration: 1.4,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        element.textContent = formatCount(Math.round(latest), pad);
      },
    });
    return () => controls.stop();
  }, [inView, pad, value]);

  // Server and first paint show the real number, so it is never wrong without JS.
  return <span ref={ref}>{final}</span>;
}

function formatCount(n: number, pad: boolean): string {
  return pad ? String(n).padStart(2, "0") : String(n);
}

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const icons: Record<Stat["icon"], ReactNode> = {
  projects: (
    <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
      <rect x="3" y="3" width="7" height="7" rx="2" />
      <rect x="14" y="3" width="7" height="7" rx="2" />
      <rect x="3" y="14" width="7" height="7" rx="2" />
      <rect x="14" y="14" width="7" height="7" rx="2" />
    </svg>
  ),
  orgs: (
    <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" />
      <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.9.7 3.1 2.4 3.5 5.2" />
    </svg>
  ),
  events: (
    <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
      <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
    </svg>
  ),
  years: (
    <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  ),
};
