"use client";

import { AnimatePresence, motion, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import Logo from "./ui/Logo";

type NavbarProps = {
  initials: string;
  name: string;
};

type SectionId = "top" | "resume" | "stack" | "projects" | "events" | "contact";

const sections: { id: SectionId; label: string }[] = [
  { id: "top", label: "Home" },
  { id: "resume", label: "Journey" },
  { id: "stack", label: "Stack" },
  { id: "projects", label: "Work" },
  { id: "events", label: "Events" },
  { id: "contact", label: "Contact" },
];

const island = { type: "spring", stiffness: 400, damping: 34, mass: 0.9 } as const;
const CLOSED = { width: 160, height: 44, radius: 22 };
const OPEN_RADIUS = 34;

/**
 * Dynamic Island navigation, centred at the top.
 * Collapsed: a black pill showing the current section like a Live Activity,
 * with a ring that fills as the page scrolls.
 * Tapped: the pill grows into a panel with a 3×2 grid of section tiles.
 *
 * Only the island's own box (width, height, corner radius) animates. Both
 * faces stay at their natural size inside it and cross-fade, so nothing is
 * ever stretched or scaled up while the island opens or closes.
 */
export default function Navbar({ initials, name }: NavbarProps) {
  const navRef = useRef<HTMLElement>(null);
  const openRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<SectionId>("top");
  const [expanded, setExpanded] = useState(false);
  const [openSize, setOpenSize] = useState({ width: 360, height: 270 });

  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.2 });

  // Open panel size: 92% of the screen up to 360px wide; height from its content.
  useEffect(() => {
    const panel = openRef.current;
    if (!panel) {
      return;
    }
    const measure = () => {
      const width = Math.min(window.innerWidth * 0.92, 360);
      panel.style.width = `${width}px`;
      setOpenSize({ width, height: panel.offsetHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) {
          setActive(visible.target.id as SectionId);
        }
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: [0, 0.5, 1] },
    );
    for (const { id } of sections) {
      const element = document.getElementById(id);
      if (element) {
        observer.observe(element);
      }
    }
    return () => observer.disconnect();
  }, []);

  // Collapse on any press outside the island, or on Escape.
  useEffect(() => {
    if (!expanded) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setExpanded(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setExpanded(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [expanded]);

  const activeLabel = sections.find((section) => section.id === active)?.label ?? "Home";

  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-40 flex justify-center px-4 md:top-4">
      <motion.nav
        ref={navRef}
        aria-label="Sections"
        className="pointer-events-auto relative overflow-hidden bg-[#031428] text-white shadow-[0_16px_50px_rgba(0,0,0,0.6)] ring-1 ring-glow/10"
        initial={{ y: -60, opacity: 0, width: CLOSED.width, height: CLOSED.height, borderRadius: CLOSED.radius }}
        animate={{
          y: 0,
          opacity: 1,
          width: expanded ? openSize.width : CLOSED.width,
          height: expanded ? openSize.height : CLOSED.height,
          borderRadius: expanded ? OPEN_RADIUS : CLOSED.radius,
        }}
        transition={island}
      >
        {/* Collapsed face */}
        <motion.button
          type="button"
          onClick={() => setExpanded(true)}
          inert={expanded}
          whileTap={{ scale: 0.96 }}
          aria-label={`Open menu, current section ${activeLabel}`}
          aria-expanded={expanded}
          data-cursor="frame"
          className="absolute left-0 top-0 flex items-center gap-2.5 pl-1.5 pr-2.5"
          style={{ width: CLOSED.width, height: CLOSED.height }}
          animate={{ opacity: expanded ? 0 : 1 }}
          transition={{ duration: expanded ? 0.1 : 0.2, delay: expanded ? 0 : 0.12 }}
        >
          <Logo size={30} alt={`${initials} logo`} className="rounded-[9px]" />
          <span className="relative h-5 w-[72px] overflow-hidden text-center text-sm font-semibold">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={activeLabel}
                className="absolute inset-0"
                initial={{ y: 18, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -18, opacity: 0 }}
                transition={island}
              >
                {activeLabel}
              </motion.span>
            </AnimatePresence>
          </span>
          <ProgressRing progress={progress} />
        </motion.button>

        {/* Expanded face: always laid out (for measuring), hidden and inert while collapsed */}
        <motion.div
          ref={openRef}
          inert={!expanded}
          aria-hidden={!expanded}
          className="absolute left-0 top-0 p-3"
          style={{ width: openSize.width }}
          animate={{ opacity: expanded ? 1 : 0 }}
          transition={{ duration: expanded ? 0.22 : 0.1, delay: expanded ? 0.08 : 0 }}
        >
          <button
            type="button"
            onClick={() => setExpanded(false)}
            aria-label="Close menu"
            data-cursor="frame"
            className="flex w-full items-center gap-3 rounded-[22px] px-1.5 py-1 text-left"
          >
            <Logo size={36} alt={`${initials} logo`} className="rounded-[10px]" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold">{name}</span>
              <span className="block text-xs text-white/60">Now viewing · {activeLabel}</span>
            </span>
            <ProgressRing progress={progress} />
          </button>

          <ul className="mt-3 grid grid-cols-3 gap-2">
            {sections.map((section, index) => {
              const isActive = active === section.id;
              return (
                <motion.li
                  key={section.id}
                  animate={expanded ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 8, scale: 0.92 }}
                  transition={expanded ? { ...island, delay: 0.06 + index * 0.025 } : { duration: 0.08 }}
                >
                  <a
                    href={`#${section.id}`}
                    onClick={() => setExpanded(false)}
                    aria-current={isActive ? "true" : undefined}
                    className="group flex flex-col items-center gap-1.5 rounded-[20px] py-2 transition-colors hover:bg-glow/[0.06]"
                  >
                    <span
                      className={`grid size-[52px] place-items-center rounded-[16px] transition-transform group-active:scale-90 ${
                        isActive
                          ? "bg-ink text-[#010713] shadow-[0_8px_24px_rgba(255,195,0,0.3)]"
                          : "bg-glow/10 text-white"
                      }`}
                    >
                      {icons[section.id]}
                    </span>
                    <span className={`text-xs font-semibold ${isActive ? "text-white" : "text-white/70"}`}>
                      {section.label}
                    </span>
                  </a>
                </motion.li>
              );
            })}
          </ul>
        </motion.div>
      </motion.nav>
    </header>
  );
}

const RING_LENGTH = 2 * Math.PI * 9;

/**
 * Live Activity style ring that fills with page scroll. Drawn with the CSS
 * stroke-dashoffset property (a repaint only) rather than SVG attributes,
 * which would invalidate layout on every scroll frame.
 */
function ProgressRing({ progress }: { progress: MotionValue<number> }) {
  const gradientId = useId();
  const dashOffset = useTransform(progress, (value) => RING_LENGTH * (1 - Math.min(1, Math.max(0, value))));
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" className="-rotate-90 shrink-0">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffd60a" />
          <stop offset="100%" stopColor="#ffc300" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="9" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="3" />
      <motion.circle
        cx="12"
        cy="12"
        r="9"
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={RING_LENGTH}
        style={{ strokeDashoffset: dashOffset }}
      />
    </svg>
  );
}

const stroke = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const icons: Record<SectionId, ReactNode> = {
  top: (
    <svg {...stroke}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
    </svg>
  ),
  resume: (
    <svg {...stroke}>
      <rect x="3" y="7" width="18" height="13" rx="2.5" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18" />
    </svg>
  ),
  stack: (
    <svg {...stroke}>
      <rect x="3" y="3" width="7.5" height="7.5" rx="2" />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" />
    </svg>
  ),
  projects: (
    <svg {...stroke}>
      <path d="m8 9-4 3 4 3M16 9l4 3-4 3M13.5 5l-3 14" />
    </svg>
  ),
  events: (
    <svg {...stroke}>
      <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
    </svg>
  ),
  contact: (
    <svg {...stroke}>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  ),
};
