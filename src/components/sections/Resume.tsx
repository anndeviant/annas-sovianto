"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";

import { normalizeHref, splitBullets } from "../../lib/data-utils";
import { getScrollY } from "../../lib/smooth-scroll";
import type { EducationRow, WorkExperienceRow } from "../../types/database";
import Reveal from "../ui/Reveal";
import SectionHeading from "../ui/SectionHeading";

type ResumeProps = {
  education: EducationRow[];
  workExperience: WorkExperienceRow[];
};

type TimelineItem = {
  badge: string;
  bullets: string[];
  endDate: string | null;
  href: string | null;
  id: string;
  location: string | null;
  logoUrl: string | null;
  organization: string;
  role: string;
  startDate: string | null;
};

/** Category order on the page. Anything not listed follows, in the order it first appears. */
const CATEGORY_ORDER = ["education", "internship", "apprenticeship", "community"];

/** Shown label per category (the database badge stays as is). */
const CATEGORY_LABELS: Record<string, string> = { internship: "Apprenticeship" };

/** Accent per category; unknown categories use the blue. */
const CATEGORY_COLORS: Record<string, string> = {
  education: "#6aa8ff",
  internship: "#ffc300",
  apprenticeship: "#ffc300",
  community: "#cfe0ff",
};

type Category = { color: string; items: TimelineItem[]; key: string; label: string };

function categoryLabel(badge: string): string {
  return CATEGORY_LABELS[badge.trim().toLowerCase()] ?? badge;
}

/**
 * Journey grouped by category. Each group has a vertical rail on the left (a
 * glowing dot, the category written upright, and its number) that stays pinned
 * while you scroll through that group's cards. Cards inside a group still deal
 * onto a wallet-style pile; see useStackLayout for how tall cards stay readable
 * and the pile leaves together. Categories come from the badge column, so a new
 * badge in the database becomes a new group automatically.
 */
export default function Resume({ education, workExperience }: ResumeProps) {
  const categories = useMemo<Category[]>(() => {
    const items = [...workExperience.map(mapWorkItem), ...education.map(mapEducationItem)].sort(
      (a, b) => sortYear(b) - sortYear(a) || toYear(b.startDate) - toYear(a.startDate),
    );
    const byKey = new Map<string, Category>();
    for (const item of items) {
      const key = item.badge.trim().toLowerCase();
      const existing = byKey.get(key);
      if (existing) {
        existing.items.push(item);
      } else {
        byKey.set(key, {
          color: CATEGORY_COLORS[key] ?? "#6aa8ff",
          items: [item],
          key,
          label: categoryLabel(item.badge),
        });
      }
    }
    const rank = (key: string) => {
      const position = CATEGORY_ORDER.indexOf(key);
      return position === -1 ? CATEGORY_ORDER.length : position;
    };
    // Array.sort is stable, so unlisted categories keep their first-seen order.
    return [...byKey.values()].sort((a, b) => rank(a.key) - rank(b.key));
  }, [education, workExperience]);

  return (
    <section id="resume" className="relative px-6 py-24 md:px-10 md:py-36">
      <div className="mx-auto max-w-[1120px]">
        <SectionHeading
          index="02"
          eyebrow="Work & education"
          title={
            <>
              The <span className="text-aurora">journey</span>
            </>
          }
        />

        <div className="flex flex-col gap-12 md:gap-20">
          {categories.map((category) => (
            <CategoryGroup key={category.key} category={category} />
          ))}
        </div>
      </div>
    </section>
  );
}

function CategoryGroup({ category }: { category: Category }) {
  const listRef = useRef<HTMLOListElement>(null);
  const stack = useStackLayout(listRef, category.items.length);
  const [active, setActive] = useState(0);
  useCoverClip(listRef, stack, setActive);
  const count = category.items.length;
  const shown = Math.min(active, count - 1) + 1;

  return (
    <section
      aria-label={category.label}
      className="grid grid-cols-[34px_minmax(0,1fr)] gap-x-2 md:grid-cols-[62px_minmax(0,1fr)] md:gap-x-4"
      style={{ "--cat": category.color } as CSSProperties}
    >
      <div className="relative">
        {/* The rail line, fading downward. */}
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 rounded-full"
          style={{ background: "linear-gradient(to bottom, var(--cat), color-mix(in srgb, var(--cat) 8%, transparent))" }}
        />
        <div className="sticky top-24 flex flex-col items-center gap-3 pt-1">
          <span
            aria-hidden="true"
            className="relative z-10 size-3.5 rounded-full border-[3px] bg-plum"
            style={{ borderColor: "var(--cat)", boxShadow: "0 0 14px var(--cat)" }}
          />
          <h3
            className="relative z-10 bg-plum py-2.5 font-display text-[13px] font-extrabold uppercase tracking-[0.2em] [writing-mode:vertical-rl] md:text-[clamp(17px,1.9vw,22px)] md:tracking-[0.26em]"
            style={{ color: "var(--cat)" }}
          >
            {category.label}
          </h3>
          <span className="relative z-10 bg-plum py-1 font-display text-[10px] font-bold md:text-xs tabular-nums text-dusk">
            {String(shown).padStart(2, "0")}/{String(count).padStart(2, "0")}
          </span>
        </div>
      </div>

      <ol ref={listRef} className="flex flex-col gap-6 md:gap-10">
        {category.items.map((item, itemIndex) => (
          <li
            key={item.id}
            className="sticky"
            style={
              stack[itemIndex]
                ? {
                    top: stack[itemIndex].top,
                    marginTop: stack[itemIndex].marginTop,
                    marginBottom: stack[itemIndex].marginBottom,
                  }
                : { top: `calc(6rem + ${itemIndex * 1.5}rem)` }
            }
          >
            <Reveal>
              <TimelineCard item={item} />
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * Hides the part of each card that the next card has slid over. Cards keep
 * their natural heights, so a taller card behind a shorter one would
 * otherwise show its bottom below the front card. Each card is clipped to
 * the strip above the next card (plus the corner radius, so rounded corners
 * never reveal a gap).
 *
 * Performance: card positions are never read from the DOM while scrolling
 * (that forces a layout every frame). Their flow offsets, heights and pin
 * lines are measured once (again on resize), and each frame computes where
 * every sticky card sits from window.scrollY alone, then only writes styles.
 */
function useCoverClip(
  listRef: RefObject<HTMLOListElement | null>,
  stack: StackSlot[],
  /** Called with the index of the card on top of the pile whenever it changes. */
  onActive?: (index: number) => void,
) {
  const onActiveRef = useRef(onActive);
  useEffect(() => {
    onActiveRef.current = onActive;
  }, [onActive]);

  useEffect(() => {
    const list = listRef.current;
    if (!list || stack.length !== list.children.length) {
      return;
    }
    const OVERLAP = 32; // matches the card corner radius
    // The clip only needs to cut the bottom. Top and sides reach past the card
    // (more than the 0 -12px 32px shadow), so the card's shadow is not cut off
    // in a straight line above it or around its rounded corners.
    const SHADOW_ROOM = 56;
    type Card = { offset: number; height: number; pin: number; marginBottom: number };
    let geometry: { docTop: number; height: number; cards: Card[] } | null = null;
    let frame = 0;
    let nearScreen = false;
    let lastActive = -1;

    const measure = () => {
      const items = [...list.children] as HTMLElement[];
      const gap = Number.parseFloat(getComputedStyle(list).rowGap) || 0;
      let cursor = 0;
      const cards = items.map((item, index) => {
        const slot = stack[index];
        const offset = cursor + slot.marginTop;
        const height = item.offsetHeight;
        cursor = offset + height + slot.marginBottom + gap;
        return { offset, height, pin: slot.top, marginBottom: slot.marginBottom };
      });
      geometry = { docTop: list.getBoundingClientRect().top + window.scrollY, height: list.offsetHeight, cards };
    };

    const update = () => {
      frame = 0;
      if (!nearScreen || !geometry) {
        return;
      }
      const listTop = geometry.docTop - getScrollY();
      const listBottom = listTop + geometry.height;
      // Where each sticky card sits now: its flow position, held at its pin
      // line, and pushed up once the end of the list arrives.
      const tops = geometry.cards.map((card) =>
        Math.min(Math.max(listTop + card.offset, card.pin), listBottom - card.height - card.marginBottom),
      );
      // The card on top of the pile is the last one whose natural position has reached its pin line.
      let active = 0;
      geometry.cards.forEach((card, index) => {
        if (listTop + card.offset <= card.pin + 1) {
          active = index;
        }
      });
      if (active !== lastActive) {
        lastActive = active;
        onActiveRef.current?.(active);
      }
      const items = list.children;
      geometry.cards.forEach((card, index) => {
        const item = items[index] as HTMLElement | undefined;
        if (!item) {
          return;
        }
        const nextTop = tops[index + 1];
        const visible = nextTop === undefined ? Infinity : nextTop - tops[index] + OVERLAP;
        const hidden = card.height - visible;
        const clip = hidden > 0 ? `inset(-${SHADOW_ROOM}px -${SHADOW_ROOM}px ${hidden.toFixed(1)}px -${SHADOW_ROOM}px)` : "";
        if (item.style.clipPath !== clip) {
          item.style.clipPath = clip;
        }
      });
    };

    const schedule = () => {
      if (nearScreen && !frame) {
        frame = requestAnimationFrame(update);
      }
    };
    const remeasure = () => {
      measure();
      schedule();
    };

    measure();
    const visibility = new IntersectionObserver(
      ([entry]) => {
        nearScreen = entry.isIntersecting;
        schedule();
      },
      { rootMargin: "50% 0px 50% 0px" },
    );
    visibility.observe(list);
    // Content above the list (images, fonts) can move it: re-measure on any size change.
    const sizes = new ResizeObserver(remeasure);
    sizes.observe(list);
    sizes.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", remeasure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", remeasure);
      sizes.disconnect();
      visibility.disconnect();
    };
  }, [listRef, stack]);
}

type StackSlot = { marginBottom: number; marginTop: number; top: number };

/**
 * Layout for the whole pile, computed together:
 * 1. Pin offsets always increase card by card (the newest card covers
 *    everything) while every card, even one taller than a phone screen, is
 *    fully visible before the next one slides over it:
 *      top[i] = base + i * step,  base = min(start, min over i of (vh - h[i] - gap - i * step))
 * 2. A sticky card is released when its margin box reaches the end of the
 *    list, so a taller card would leave the pile early. Each card gets an
 *    invisible bottom margin that makes every pinned margin box end at the
 *    same line, so the whole pile releases together. The next card cancels
 *    that margin with a negative top margin, so scroll spacing is unchanged.
 */
function useStackLayout(listRef: RefObject<HTMLOListElement | null>, count: number): StackSlot[] {
  const [slots, setSlots] = useState<StackSlot[]>([]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) {
      return;
    }
    const measure = () => {
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const mobile = window.innerWidth < 768;
      const start = (mobile ? 5 : 6) * rem;
      const step = (mobile ? 0.75 : 1.5) * rem;
      const heights = [...list.children].map((child) => (child as HTMLElement).offsetHeight);
      const base = heights.reduce(
        (lowest, height, index) => Math.min(lowest, window.innerHeight - height - rem - index * step),
        start,
      );
      const tops = heights.map((_, index) => base + index * step);
      const releaseLine = Math.max(...tops.map((top, index) => top + heights[index]));
      const bottoms = tops.map((top, index) => releaseLine - top - heights[index]);
      setSlots(
        tops.map((top, index) => ({
          top,
          marginBottom: bottoms[index],
          marginTop: index === 0 ? 0 : -bottoms[index - 1],
        })),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const child of list.children) {
      observer.observe(child);
    }
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [count, listRef]);

  return slots;
}

function TimelineCard({ item }: { item: TimelineItem }) {
  return (
    <article className="solid-card grid gap-5 rounded-[26px] p-5 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-10 md:rounded-[32px] md:p-10">
      <div className="flex flex-col gap-4 md:gap-5">
        <div className="flex items-center gap-4">
          {item.logoUrl ? (
            <div className="relative size-12 shrink-0 overflow-hidden rounded-[14px] bg-white md:size-14 md:rounded-[16px] ring-1 ring-glow/20">
              <Image
                src={item.logoUrl}
                alt={`${item.organization} logo`}
                fill
                sizes="56px"
                className="object-contain p-1.5"
              />
            </div>
          ) : (
            <div className="fill-aurora grid size-12 shrink-0 place-items-center rounded-[14px] font-display text-sm md:size-14 md:rounded-[16px] font-bold">
              {item.organization.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-glow/10 px-3 py-1 text-xs font-semibold text-ink">
              {categoryLabel(item.badge)}
            </span>
            {item.location ? (
              <span className="rounded-full border border-glow/15 px-3 py-1 text-xs font-medium text-haze">
                {item.location}
              </span>
            ) : null}
          </div>
        </div>

        <div>
          <h3 className="font-display text-xl font-bold leading-tight tracking-[-0.03em] md:text-[2rem]">
            {item.href ? (
              <a href={item.href} target="_blank" rel="noreferrer" className="transition-colors hover:text-amber">
                {item.organization} <span className="text-dusk">↗</span>
              </a>
            ) : (
              item.organization
            )}
          </h3>
          <p className="mt-1.5 text-sm font-medium text-amber md:mt-2 md:text-base">{item.role}</p>
        </div>

        <p className="mt-auto whitespace-nowrap font-display text-2xl font-bold tracking-[-0.04em] text-ink/90 tabular-nums md:text-5xl">
          {item.startDate ?? "—"}
          <span className="mx-1.5 text-dusk md:mx-2">–</span>
          {item.endDate ?? "Now"}
        </p>
      </div>

      {item.bullets.length > 0 ? (
        <ul className="flex flex-col gap-2.5 md:gap-3 md:border-l md:border-glow/10 md:pl-10">
          {item.bullets.map((bullet) => (
            <li key={bullet} className="flex gap-2.5 text-[13px] leading-relaxed text-haze md:gap-3 md:text-[15px]">
              <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-amber md:mt-2.5" />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="hidden items-center justify-center rounded-[24px] border border-dashed border-glow/10 text-sm text-dusk md:flex">
          {item.role}
        </div>
      )}
    </article>
  );
}

function mapWorkItem(item: WorkExperienceRow): TimelineItem {
  return {
    badge: item.badge ?? "Experience",
    bullets: splitBullets(item.description),
    endDate: item.end_date,
    href: normalizeHref(item.href),
    id: `work-${item.id}`,
    location: item.location,
    logoUrl: item.logo_url,
    organization: item.company ?? "Organization",
    role: item.title ?? "Role",
    startDate: item.start_date,
  };
}

function mapEducationItem(item: EducationRow): TimelineItem {
  return {
    badge: "Education",
    bullets: [],
    endDate: item.end_date,
    href: normalizeHref(item.href),
    id: `education-${item.id}`,
    location: null,
    logoUrl: item.logo_url,
    organization: item.school ?? "School",
    role: item.degree ?? "Degree",
    startDate: item.start_date,
  };
}

function toYear(value: string | null): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function sortYear(item: TimelineItem): number {
  if (!item.endDate || /present|now/i.test(item.endDate)) {
    return 9999;
  }
  return toYear(item.endDate);
}
