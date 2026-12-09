"use client";

import { motion, useMotionValue, useMotionValueEvent, useScroll, useSpring, useTransform } from "framer-motion";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { extractJsonLinks, normalizeHref, splitList, type TextLink } from "../../lib/data-utils";
import { getScrollY, glideToY, nudgeScroll, smoothScrollTo } from "../../lib/smooth-scroll";
import type { ProjectRow } from "../../types/database";
import Magnetic from "../ui/Magnetic";

type ProjectsProps = {
  projects: ProjectRow[];
};

/**
 * Signature section: the page pins and vertical scrolling drives the cards
 * sideways. The section is exactly as tall as the horizontal distance, and
 * that distance ends with the last card centred on screen.
 *
 * Touch and trackpad: a sideways swipe inside the section moves the cards too
 * (it is turned into page scroll), and on release the carousel settles on the
 * nearest card, or the next one for a quick flick. Vertical scrolling keeps
 * working as usual; the motion is always horizontal.
 */
export default function Projects({ projects }: ProjectsProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const distanceValue = useMotionValue(0);
  // Scroll offsets (from the section top) at which each card sits centred.
  const stopsRef = useRef<number[]>([0]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) {
      return;
    }
    const measure = () => {
      const trackLeft = track.getBoundingClientRect().left;
      const centre = window.innerWidth / 2;
      const cards = [...track.querySelectorAll<HTMLElement>("[data-project-card]")];
      const centres = cards.map((card) => {
        const rect = card.getBoundingClientRect();
        return rect.left - trackLeft + rect.width / 2 - centre;
      });
      const next = Math.max(0, centres.at(-1) ?? 0);
      stopsRef.current = [0, ...centres.map((value) => Math.min(next, Math.max(0, value)))];
      distanceValue.set(next);
      setDistance(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [distanceValue]);

  // Sideways gestures inside the pinned area drive the same scroll.
  useEffect(() => {
    const sticky = stickyRef.current;
    const section = sectionRef.current;
    if (!sticky || !section) {
      return;
    }
    const bounds = () => {
      const top = section.getBoundingClientRect().top + getScrollY();
      return { top, end: top + distanceValue.get() };
    };
    const nearestStop = (offset: number, direction: number) => {
      const stops = stopsRef.current;
      let index = 0;
      stops.forEach((stop, i) => {
        if (Math.abs(stop - offset) < Math.abs(stops[index] - offset)) {
          index = i;
        }
      });
      // A deliberate swipe always moves at least one card.
      if (direction !== 0 && Math.sign(stops[index] - offset) !== direction) {
        index = Math.min(stops.length - 1, Math.max(0, index + direction));
      }
      return stops[index];
    };

    let startX = 0;
    let startY = 0;
    let startScroll = 0;
    let axis: "x" | "y" | null = null;
    let samples: { x: number; t: number }[] = [];

    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      startScroll = window.scrollY;
      axis = null;
      samples = [{ x: touch.clientX, t: event.timeStamp }];
    };
    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (!axis && Math.hypot(dx, dy) > 8) {
        axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      }
      if (axis !== "x") {
        return;
      }
      const { top, end } = bounds();
      // Finger left = cards move left = further along = scroll down (1:1).
      window.scrollTo(0, Math.min(end, Math.max(top, startScroll - dx)));
      samples.push({ x: touch.clientX, t: event.timeStamp });
      if (samples.length > 5) {
        samples.shift();
      }
    };
    const onTouchEnd = () => {
      if (axis !== "x") {
        return;
      }
      const first = samples[0];
      const last = samples.at(-1) ?? first;
      const velocity = last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0; // px per ms
      const { top } = bounds();
      const offset = window.scrollY - top;
      const flick = Math.abs(velocity) > 0.3 ? -Math.sign(velocity) : 0;
      const travelled = startX - last.x;
      const direction = flick || (Math.abs(travelled) > 40 ? Math.sign(travelled) : 0);
      glideToY(top + nearestStop(offset - velocity * 120, direction), 0.55);
    };

    // Trackpads: a mostly-horizontal wheel gesture scrolls the section.
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || Math.abs(event.deltaX) < 2) {
        return;
      }
      event.preventDefault();
      const { top, end } = bounds();
      nudgeScroll(event.deltaX, top, end);
    };

    sticky.addEventListener("touchstart", onTouchStart, { passive: true });
    sticky.addEventListener("touchmove", onTouchMove, { passive: true });
    sticky.addEventListener("touchend", onTouchEnd, { passive: true });
    sticky.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      sticky.removeEventListener("touchstart", onTouchStart);
      sticky.removeEventListener("touchmove", onTouchMove);
      sticky.removeEventListener("touchend", onTouchEnd);
      sticky.removeEventListener("wheel", onWheel);
    };
  }, [distanceValue]);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const x = useTransform(() => -scrollYProgress.get() * distanceValue.get());
  // Desktop: progress bar with a counter that follows the card nearest the centre.
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  const counter = useTransform(scrollYProgress, (value) => {
    const offset = value * distanceValue.get();
    const stops = stopsRef.current.slice(1);
    let index = 0;
    stops.forEach((stop, i) => {
      if (Math.abs(stop - offset) < Math.abs(stops[index] - offset)) {
        index = i;
      }
    });
    return String(Math.min(projects.length, index + 1)).padStart(2, "0");
  });

  // Phones: 0 = the title panel, 1..n = the project card nearest the centre of the screen.
  const [active, setActive] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (value) => {
    const offset = value * distanceValue.get();
    const stops = stopsRef.current;
    let index = 0;
    stops.forEach((stop, i) => {
      if (Math.abs(stop - offset) < Math.abs(stops[index] - offset)) {
        index = i;
      }
    });
    setActive(Math.min(projects.length, index));
  });

  /** Glide the page so card `index` (1-based) sits centred. */
  const goTo = (index: number) => {
    const section = sectionRef.current;
    const stop = stopsRef.current[index];
    if (!section || stop === undefined) {
      return;
    }
    glideToY(section.getBoundingClientRect().top + getScrollY() + stop, 0.7);
  };

  // While the chip fades out on the title panel it keeps the first card's text,
  // so it never flashes "Next: <first project>" on the way out.
  const shown = Math.max(active, 1);
  const isLast = shown >= projects.length;
  const nextTitle = isLast ? "On the record" : (projects[shown]?.title ?? "Next project");

  return (
    <section
      id="projects"
      data-scroll-flush
      ref={sectionRef}
      className="relative"
      style={{ height: `calc(100svh + ${distance}px)` }}
    >
      <div
        ref={stickyRef}
        className="sticky top-0 flex h-svh touch-pan-y flex-col justify-center overflow-hidden"
      >
        <motion.div
          ref={trackRef}
          className="flex w-max items-stretch gap-5 px-6 will-change-transform md:gap-8 md:px-10"
          style={{ x }}
        >
          <IntroPanel count={projects.length} />
          {projects.map((project, index) => (
            <ProjectCard key={project.id} project={project} index={index} total={projects.length} />
          ))}
        </motion.div>

        <div className="mx-auto mt-10 hidden w-full max-w-[560px] items-center gap-4 px-6 md:flex">
          <motion.span className="font-display text-sm font-bold tabular-nums text-ink">
            {counter}
          </motion.span>
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-glow/10">
            <motion.div
              className="fill-aurora h-full origin-left rounded-full"
              style={{ scaleX: progress }}
            />
          </div>
          <span className="font-display text-sm font-bold tabular-nums text-dusk">
            {String(projects.length).padStart(2, "0")}
          </span>
        </div>

        {/* Phones only: page dots + "Next" chip. */}
        <nav aria-label="Projects" className="mt-7 flex flex-col items-center gap-4 px-6 md:hidden">
          {/* iOS-style page dots: one per project, the active one stretches into a gold pill. */}
          <ul className="flex items-center">
            {projects.map((project, index) => (
              <li key={project.id}>
                <button
                  type="button"
                  aria-label={`Go to ${project.title ?? `project ${index + 1}`}`}
                  aria-current={active === index + 1 ? "true" : undefined}
                  onClick={() => goTo(index + 1)}
                  className="group/dot grid h-6 place-items-center px-[3.5px]"
                >
                  <span
                    className={`block h-2 rounded-full transition-[width,background-color] duration-300 ${
                      active === index + 1 ? "w-[26px] bg-amber" : "w-2 bg-glow/30 group-hover/dot:bg-glow/50"
                    }`}
                  />
                </button>
              </li>
            ))}
          </ul>

          {/* "Next" chip, gold-edged. Hidden on the title panel; on the last card it points to the next section. */}
          <button
            type="button"
            onClick={() => (isLast ? smoothScrollTo("#events") : goTo(shown + 1))}
            aria-hidden={active === 0 ? true : undefined}
            tabIndex={active === 0 ? -1 : undefined}
            className={`next-chip inline-flex max-w-full items-center gap-2 rounded-full px-4 py-[7px] text-[13px] font-semibold text-ink transition-[opacity,transform] duration-200 ${
              active === 0 ? "pointer-events-none translate-y-1.5 opacity-0" : "opacity-100"
            }`}
          >
            <span className="shrink-0 text-[10.5px] font-bold uppercase tracking-[0.12em] text-amber">
              {isLast ? "Next section" : "Next"}
            </span>
            <span className="truncate">{nextTitle}</span>
          </button>
        </nav>
      </div>
    </section>
  );
}

function IntroPanel({ count }: { count: number }) {
  return (
    <div className="flex w-[82vw] shrink-0 flex-col justify-between py-4 md:w-[38vw] md:max-w-[520px]">
      <span className="glass inline-flex w-fit items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4 text-[13px] font-medium text-haze">
        <span className="fill-aurora grid size-7 place-items-center rounded-full text-xs font-semibold tabular-nums">
          04
        </span>
        Selected work
      </span>
      <h2 className="my-8 font-display text-[15vw] font-extrabold leading-[0.88] tracking-[-0.05em] md:text-[6vw]">
        Proof of
        <br />
        <span className="text-aurora">work</span>
      </h2>
      <p className="flex items-center gap-3 text-sm font-medium text-haze">
        <span className="glass grid size-10 place-items-center rounded-full">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M5 12h14M13 5l7 7-7 7" />
          </svg>
        </span>
        Keep scrolling · {count} projects
      </p>
    </div>
  );
}

function ProjectCard({ project, index, total }: { project: ProjectRow; index: number; total: number }) {
  const links = getProjectLinks(project);
  const primary = links[0] ?? null;
  const technologies = splitList(project.technologies);
  const title = project.title ?? "Untitled project";

  return (
    <article
      data-project-card
      data-cursor={primary ? "view" : undefined}
      className="solid-card group relative flex w-[82vw] shrink-0 flex-col overflow-hidden rounded-[34px] p-3 md:w-[min(560px,42vw)]"
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-[26px] bg-night">
        <ProjectMedia project={project} />
        <span className="absolute left-3 top-3 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white tabular-nums backdrop-blur-md">
          {String(index + 1).padStart(2, "0")}
          <span className="text-white/60">/{String(total).padStart(2, "0")}</span>
        </span>
        {project.dates ? (
          <span className="absolute right-3 top-3 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
            {project.dates}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4 md:p-5">
        <h3 className="font-display text-2xl font-bold tracking-[-0.03em] md:text-3xl">
          {primary ? (
            <a
              href={primary.url}
              target="_blank"
              rel="noreferrer"
              className="after:absolute after:inset-0 after:content-['']"
            >
              {title}
            </a>
          ) : (
            title
          )}
        </h3>
        {project.description ? (
          <p className="line-clamp-3 text-[15px] leading-relaxed text-haze">{project.description}</p>
        ) : null}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
          {technologies.length > 0 ? (
            <ul className="flex flex-wrap gap-1.5">
              {technologies.map((technology) => (
                <li key={technology} className="rounded-full bg-glow/[0.08] px-2.5 py-1 text-xs font-medium text-ink">
                  {technology}
                </li>
              ))}
            </ul>
          ) : null}
          {links.length > 1 ? (
            <ul className="relative z-10 flex gap-2">
              {links.slice(1).map((link) => (
                <li key={link.url}>
                  <Magnetic radius={20}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-night"
                    >
                      {link.label} ↗
                    </a>
                  </Magnetic>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function ProjectMedia({ project }: { project: ProjectRow }) {
  if (project.video_url) {
    return (
      <video
        src={project.video_url}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        className="size-full object-cover"
      />
    );
  }

  if (project.image_url) {
    return (
      <Image
        src={project.image_url}
        alt={`${project.title ?? "Project"} preview`}
        fill
        sizes="(min-width: 768px) 560px, 82vw"
        className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
      />
    );
  }

  return (
    <div className="fill-aurora grid size-full place-items-center p-6 text-center font-display text-2xl font-bold">
      {project.title}
    </div>
  );
}

function getProjectLinks(project: ProjectRow): TextLink[] {
  const links = extractJsonLinks(project.links);
  const href = normalizeHref(project.href);

  if (href) {
    links.unshift({ label: "Live Site", url: href });
  }

  const seen = new Set<string>();
  return links.filter((link) => {
    if (seen.has(link.url)) {
      return false;
    }
    seen.add(link.url);
    return true;
  });
}
