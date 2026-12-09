"use client";

import { AnimatePresence, motion, useMotionValue, useScroll, useTransform } from "framer-motion";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { normalizeHref, splitList, splitParagraphs } from "../../lib/data-utils";
import { getDisplayName, getProfileContactLinks } from "../../lib/profile-contact";
import { smoothScrollTo } from "../../lib/smooth-scroll";
import { useMediaQuery } from "../../lib/use-media-query";
import CodeOrbits from "../ui/CodeOrbits";
import { useUsdIdr, type UsdIdr } from "../../lib/use-usd-idr";
import type { ProfileRow } from "../../types/database";
import Logo from "../ui/Logo";
import Magnetic from "../ui/Magnetic";
import SocialGlyph from "../ui/SocialGlyph";

type HeroProps = {
  profile: ProfileRow;
};

const ease = [0.22, 1, 0.36, 1] as const;
/** Vertical stretch of the first name, like the tall iOS lock-screen clock. */
const NAME_STRETCH = 1.32;
const spring = { type: "spring", stiffness: 320, damping: 32 } as const;

/** "Sunday, 6 December" (en-GB has no comma after the weekday by default). */
function formatToday(date: Date): string {
  const parts = Object.fromEntries(dateFormatter.formatToParts(date).map((part) => [part.type, part.value]));
  return `${parts.weekday}, ${parts.day} ${parts.month}`;
}

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "Asia/Jakarta",
});

/**
 * Lock-screen hero, laid out so everything (date, name, portrait, the
 * "At a glance" notification, both buttons and the swipe hint) fits in one
 * phone screen.
 */
export default function Hero({ profile }: HeroProps) {
  const ref = useRef<HTMLElement>(null);
  const [activeTitle, setActiveTitle] = useState(0);
  const [today, setToday] = useState<string | null>(null);
  const usdIdr = useUsdIdr();
  const [noteOpen, setNoteOpen] = useState(false);
  // The clamped "…" preview is swapped in only after the closing animation
  // finishes; swapping first would make the card snap shut.
  const [noteClamped, setNoteClamped] = useState(true);
  // The portrait is a transparent cut-out, so its layout is known up front: no
  // second download or canvas check, and no card-to-cutout jump after load.
  const cutout = Boolean(profile.avatar_url);
  // The photo fades in only once it has loaded; the glow and rings behind it
  // are already in place, so the slot never shows a half-loaded picture.
  const [portraitReady, setPortraitReady] = useState(false);

  const displayName = getDisplayName(profile);
  const [firstName, ...rest] = displayName.toUpperCase().split(/\s+/);
  const lastName = rest.join(" ");
  const titles = useMemo(() => {
    const parsed = splitList(profile.descriptions);
    return parsed.length > 0 ? parsed : ["Software Engineer and AI Builder"];
  }, [profile.descriptions]);
  const paragraphs = useMemo(() => splitParagraphs(profile.summary), [profile.summary]);
  const locationHref = normalizeHref(profile.location_link);
  const cvUrl = getCvUrl(profile);
  const socials = useMemo(
    () => getProfileContactLinks(profile).filter((link) => !link.url.startsWith("mailto:")),
    [profile],
  );

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const nameY = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const nameScale = useTransform(scrollYProgress, [0, 1], [1, 0.92]);
  // Portrait parallax only where it reads (wide screens); on phones it just
  // forces the portrait to be repainted on every scroll frame.
  const wideScreen = useMediaQuery("(min-width: 768px)");
  // Poster layout (xl): the note is always fully open and the portrait stands
  // on the bottom edge of the screen, so it does not drift with parallax.
  const posterLayout = useMediaQuery("(min-width: 1280px)");
  const avatarShift = useMotionValue(0);
  useEffect(() => {
    avatarShift.set(wideScreen && !posterLayout ? -60 : 0);
  }, [avatarShift, posterLayout, wideScreen]);
  const avatarY = useTransform(() => scrollYProgress.get() * avatarShift.get());
  // A function transform runs in JS. A keyframe-array transform would be
  // handed to a native scroll timeline, which stops applying outside its
  // range, so the hint and the name could pop back to full opacity.
  const fade = useTransform(scrollYProgress, (value) => Math.max(0, 1 - value / 0.7));

  // Safety net: if the photo is slow or fails, show whatever there is after a while.
  useEffect(() => {
    const id = window.setTimeout(() => setPortraitReady(true), 3000);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => setToday(formatToday(new Date())), 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (titles.length < 2) {
      return;
    }
    const id = window.setInterval(
      () => setActiveTitle((current) => (current + 1) % titles.length),
      3000,
    );
    return () => window.clearInterval(id);
  }, [titles.length]);

  const exploreNext = () => {
    const next = ref.current?.nextElementSibling;
    if (next instanceof HTMLElement) {
      smoothScrollTo(next);
    }
  };

  return (
    <section
      id="top"
      ref={ref}
      className="relative flex min-h-svh flex-col items-center px-6 pb-4 pt-[4.5rem] md:px-10 md:pb-3 md:pt-[5.5rem]"
    >
      {/* Lock-screen date line, right under the island */}
      <motion.div
        className="flex flex-col items-center gap-0.5 text-center xl:absolute xl:inset-x-0 xl:top-4 xl:mx-auto xl:h-11 xl:max-w-[1520px] xl:flex-row xl:items-center xl:justify-between xl:px-10"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease, delay: 0.2 }}
      >
        {/* Date + live USD/IDR rate: desktop only (removed on phones to keep the
            lock screen clean). Its own classes, so "hidden" is not overridden by
            the shared pill's display. The rate appears once it has loaded. */}
        <span
          className="hidden w-fit items-center gap-3 rounded-full border border-glow/10 bg-glow/[0.04] px-4 py-2 text-sm font-medium text-haze xl:inline-flex"
          suppressHydrationWarning
        >
          {today ?? "Portfolio"}
          {usdIdr ? <RateTicker value={usdIdr} /> : null}
        </span>
        {profile.location ? (
          locationHref ? (
            <a
              href={locationHref}
              target="_blank"
              rel="noreferrer"
              aria-label={`${profile.location} (opens map in a new tab)`}
              className={locationPill + " transition-colors hover:border-glow/25 hover:text-ink"}
            >
              <LiveDot />
              {profile.location}
            </a>
          ) : (
            <span className={locationPill}>
              <LiveDot />
              {profile.location}
            </span>
          )
        ) : null}
      </motion.div>

      {/* Social links (xl only): a column under the location, right-aligned with
          it, layered above the portrait (which keeps its own position). */}
      {socials.length > 0 ? (
        <motion.ul
          className="absolute right-[calc(max(0px,(100vw-1520px)/2)+2.5rem)] top-[6.75rem] z-30 hidden flex-col items-center gap-3 xl:flex"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease, delay: 0.6 }}
        >
          {socials.map((link, index) => (
            <li key={link.url}>
              {/* Odd positions (1st, 3rd, …) are lit, echoing the lit middle action by the note. */}
              <QuickAction
                href={link.url}
                label={`${link.label} (new tab)`}
                caption={link.label}
                external
                primary={index % 2 === 0}
              >
                <SocialGlyph label={link.label} />
              </QuickAction>
            </li>
          ))}
        </motion.ul>
      ) : null}

      {/* Layout: one stacked column up to xl. From xl (>= 1280px) it becomes a
          poster: a giant left-aligned name, the note and actions under it, and
          a tall cut-out portrait standing on the bottom-right edge. */}
      <div className="flex min-h-0 w-full flex-1 flex-col items-center xl:max-w-[1440px] xl:items-start">
      {/* Name with the portrait in front of it (iOS depth effect) */}
      <div
        className={`relative mt-3 flex w-full max-w-[1280px] flex-col items-center md:mt-4 xl:static xl:mt-2 xl:flex-none xl:items-start ${
          cutout ? "min-h-0 flex-1" : ""
        }`}
      >
        <h1 className="sr-only">{displayName}</h1>
        <motion.div
          aria-hidden="true"
          className="pointer-events-none relative z-0 flex w-full flex-col items-center font-display font-extrabold leading-[0.86] tracking-[-0.05em] will-change-transform xl:items-start"
          style={{ y: nameY, scale: nameScale, opacity: fade }}
        >
          <motion.span
            className="text-aurora mt-[0.22em] block text-[18vw] md:text-[min(10.5vw,14vh)] xl:text-[min(15vw,23vh)]"
            style={{ originY: 1 }}
            initial={{ y: 60, scaleY: NAME_STRETCH, opacity: 0, filter: "blur(12px)" }}
            animate={{ y: 0, scaleY: NAME_STRETCH, opacity: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
            transition={{ duration: 1.1, ease }}
          >
            {firstName}
          </motion.span>
          {lastName ? (
            <motion.span
              className="text-outline block text-[12.5vw] md:text-[min(9vw,13.5vh)] xl:text-[min(9.4vw,14.5vh)] xl:pl-[0.08em]"
              initial={{ y: 60, opacity: 0, filter: "blur(12px)" }}
              animate={{ y: 0, opacity: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
              transition={{ duration: 1.1, ease, delay: 0.12 }}
            >
              {lastName}
            </motion.span>
          ) : null}
        </motion.div>

        {cutout ? (
          // Background-free portrait: it grows to fill the spare screen height
          // (bottom-aligned), so the card always overlaps its waist-cut edge.
          // No frame, a silhouette shadow, an aurora
          // glow behind, and a soft fade at the bottom into the page.
          <motion.div
            className="pointer-events-none relative z-10 -mt-[27vw] min-h-[200px] w-[min(92vw,420px)] flex-1 will-change-transform md:-mt-[9vw] md:w-[440px] xl:absolute xl:-bottom-px xl:right-[max(2.5rem,calc((100vw-1440px)/2))] xl:m-0 xl:h-[calc(100%-5.5rem)] xl:w-[min(44vw,680px)] xl:flex-none"
            style={{ y: avatarY }}
            initial={{ opacity: 0, y: 80, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1.1, ease, delay: 0.3 }}
          >
            {/* Orbit rings with random code tokens behind the portrait (wide screens only). */}
            <CodeOrbits />
            {/* closest-side makes the glow reach full transparency exactly at the
                box edges, so it never shows a hard (boxy) outline. */}
            <div aria-hidden="true" className="absolute inset-x-[2%] bottom-[2%] top-[12%] bg-[radial-gradient(closest-side,rgba(1,70,135,0.7),rgba(1,53,101,0.25)_55%,transparent)]" />
            {/* The masked layer reaches 12% past the portrait on the sides and top so
                its shadow has room and is never cut off in a straight line. */}
            <motion.div
              className="absolute -inset-x-[12%] -top-[12%] bottom-0 [mask-image:linear-gradient(to_bottom,black_80%,transparent)] xl:[mask-image:linear-gradient(to_bottom,black_88%,transparent)]"
              initial={false}
              animate={{ opacity: portraitReady ? 1 : 0 }}
              transition={{ duration: 0.7, ease }}
            >
              <div className="absolute inset-x-[9.68%] bottom-0 top-[10.71%]">
              <Image
                src={profile.avatar_url ?? ""}
                alt={`${displayName} portrait`}
                fill
                preload
                ref={(img) => {
                  // Already in the cache (or finished before hydration): onLoad will not fire again.
                  if (img?.complete && img.naturalWidth > 0) {
                    setPortraitReady(true);
                  }
                }}
                onLoad={() => setPortraitReady(true)}
                sizes="(min-width: 1280px) 680px, (min-width: 768px) 440px, 92vw"
                // Silhouette shadow only on md+: on phone GPUs a large filtered,
                // masked layer can render as a dark rectangle, and it is costly.
                className="object-contain object-bottom md:[filter:drop-shadow(0_18px_22px_rgba(0,0,0,0.7))_drop-shadow(0_2px_5px_rgba(0,0,0,0.55))]"
              />
              </div>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            className="pointer-events-none relative z-10 -mt-[14vw] aspect-[4/5] w-[46vw] max-w-[300px] overflow-hidden will-change-transform rounded-[36px] ring-1 ring-glow/15 shadow-[0_24px_48px_rgba(5,2,12,0.6)] md:-mt-[min(7vw,12vh)] md:w-[min(240px,24vh)] xl:-mt-[min(6.5rem,12vh)]"
            style={{ y: avatarY }}
            initial={{ opacity: 0, y: 80, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1.1, ease, delay: 0.3 }}
          >
            <div className="fill-aurora grid h-full place-items-center font-display text-5xl font-bold">
              {profile.initials ?? "AS"}
            </div>
            <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-plum/80 to-transparent" />
          </motion.div>
        )}
      </div>

      {/* Spare height goes here, so the card, buttons and hint settle at the
          bottom of the screen like the lower half of a lock screen. */}
      {cutout ? null : <div aria-hidden="true" className="min-h-0 flex-1" />}

      {/* Left widgets. Below xl this wrapper has no box of its own ("contents"),
          so the note and buttons keep the stacked phone layout. */}
      <div className="contents xl:relative xl:z-20 xl:mt-auto xl:flex xl:flex-row xl:items-center xl:gap-5 xl:pb-2">
      {/* "At a glance" notification: collapsed preview, tap to expand */}
      <motion.div
        className={`relative z-20 w-full max-w-[440px] xl:mt-0 xl:w-[520px] xl:max-w-[520px] ${cutout ? "-mt-10 md:-mt-12" : "mt-3 md:mt-5"}`}
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease, delay: 0.55 }}
      >
        <button
          type="button"
          disabled={posterLayout}
          onClick={() => {
            if (posterLayout) {
              return;
            }
            if (!noteOpen) {
              setNoteClamped(false);
            }
            setNoteOpen((open) => !open);
          }}
          aria-expanded={posterLayout ? undefined : noteOpen}
          className="glass relative z-10 block w-full rounded-[26px] p-4 text-left will-change-transform [contain:layout_paint] [backdrop-filter:none] [-webkit-backdrop-filter:none]"
        >
          <div className="flex items-center gap-3">
            <Logo size={40} alt="" className="rounded-[11px]" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <span className="font-semibold text-ink">At a glance</span>
                <span className="flex items-center gap-1.5 text-dusk">
                  {noteOpen && !posterLayout ? "Show less" : "Now"}
                  <motion.svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    aria-hidden="true"
                    className="xl:hidden"
                    animate={{ rotate: noteOpen ? 180 : 0 }}
                    transition={spring}
                  >
                    <path d="m6 9 6 6 6-6" />
                  </motion.svg>
                </span>
              </div>
              <div className="relative h-6 overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.p
                    key={titles[activeTitle]}
                    className="absolute inset-0 truncate text-[15px] font-semibold text-ink"
                    initial={{ y: 22, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -22, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 28 }}
                  >
                    {titles[activeTitle]}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>
          </div>

          {paragraphs.length > 0 ? (
            // Collapsed: two lines ending in "…" (line-clamp, no mask layer).
            // Expanded: every paragraph; only the height animates.
            <motion.div
              className="overflow-hidden"
              initial={false}
              animate={{ height: noteOpen || posterLayout ? "auto" : 54 }}
              onAnimationComplete={() => {
                if (!noteOpen) {
                  setNoteClamped(true);
                }
              }}
              transition={spring}
            >
              <div className="mt-2 space-y-2 text-justify text-sm leading-relaxed text-haze hyphens-auto">
                {!noteClamped || posterLayout ? (
                  paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)
                ) : (
                  // Same alignment as the full text, so swapping in the clamp does not reflow.
                  <p className="line-clamp-2">{paragraphs[0]}</p>
                )}
              </div>
            </motion.div>
          ) : null}
        </button>

        {/* Stacked notifications peeking out behind; they tuck away when expanded */}
        <motion.div
          aria-hidden="true"
          className="absolute inset-x-4 -bottom-2.5 h-6 rounded-b-[22px] border border-glow/10 bg-[#021a36] xl:hidden"
          animate={{ opacity: noteOpen ? 0 : 0.7, y: noteOpen ? -10 : 0 }}
          transition={spring}
        />
        <motion.div
          aria-hidden="true"
          className="absolute inset-x-8 -bottom-5 h-6 rounded-b-[20px] border border-glow/10 bg-[#011430] xl:hidden"
          animate={{ opacity: noteOpen ? 0 : 0.4, y: noteOpen ? -20 : 0 }}
          transition={spring}
        />
      </motion.div>

      {/* Quick actions, icon-only like the lock-screen buttons */}
      <motion.div
        className="relative z-20 mt-5 flex items-center justify-center gap-4 md:mt-6 md:gap-5 xl:mt-0 xl:flex-col xl:gap-3"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease, delay: 0.7 }}
      >
        {cvUrl ? (
          <QuickAction href={cvUrl} label="Open my CV (new tab)" caption="CV" external>
            <span aria-hidden="true" className="font-display text-[15px] font-bold tracking-[-0.02em]">
              CV
            </span>
          </QuickAction>
        ) : null}
        <QuickAction href="#projects" label="See selected work" caption="Work" primary>
          <svg {...actionIcon}>
            <path d="m8 9-4 3 4 3M16 9l4 3-4 3M13.5 5l-3 14" />
          </svg>
        </QuickAction>
        <QuickAction href="#contact" label="Get in touch" caption="Contact">
          <svg {...actionIcon}>
            <rect x="3" y="5" width="18" height="14" rx="3" />
            <path d="m4 7 8 6 8-6" />
          </svg>
        </QuickAction>
      </motion.div>

      </div>

      </div>

      {/* Home indicator: tap (or swipe) to move on */}
      <motion.button
        type="button"
        onClick={exploreNext}
        className="flex flex-col items-center gap-2.5 pt-5 md:pt-4"
        style={{ opacity: fade }}
      >
        <span className="shimmer text-sm font-medium">
          Swipe up to explore
        </span>
        <span aria-hidden="true" className="h-[5px] w-32 rounded-full bg-ink/80" />
      </motion.button>
    </section>
  );
}

/** Location pill, like v1: thin border, soft fill, a live dot on the left. */
const locationPill =
  "inline-flex w-fit items-center gap-2 rounded-full border border-glow/10 bg-glow/[0.04] px-3 py-1.5 text-xs font-medium text-haze xl:px-4 xl:py-2 xl:text-sm";

const rateFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const rateDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** "· USD/IDR 18,375 ▼0.17%": fades in next to the date once the rate is known. */
function RateTicker({ value }: { value: UsdIdr }) {
  const change = Math.round(value.change * 100) / 100;
  const up = change > 0;
  const down = change < 0;
  const asOf = rateDate.format(new Date(`${value.date}T00:00:00Z`));
  return (
    <motion.span
      className="inline-flex items-center gap-3"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, ease }}
      title={`ECB reference rate, ${asOf} (via Frankfurter)`}
    >
      <span aria-hidden="true" className="text-dusk/60">
        ·
      </span>
      <span className="tabular-nums">
        <span className="text-dusk">USD/IDR</span>{" "}
        <span className="font-semibold text-ink">{rateFormatter.format(value.rate)}</span>{" "}
        <span
          className={`text-xs font-semibold ${up ? "text-emerald-400" : down ? "text-rose-400" : "text-dusk"}`}
        >
          <span aria-hidden="true">{up ? "▲" : down ? "▼" : "■"}</span>
          <span className="sr-only">{up ? "up" : down ? "down" : "unchanged"}</span>
          {Math.abs(change).toFixed(2)}%
        </span>
      </span>
    </motion.span>
  );
}

/** Blinking "active" indicator (a ping ring around a solid dot). */
function LiveDot() {
  return (
    <span aria-hidden="true" className="relative inline-flex size-2.5 items-center justify-center">
      <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/70 motion-reduce:animate-none" />
      <span className="relative size-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.85)]" />
    </span>
  );
}

const actionIcon = {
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

/** Round icon button; the name lives in aria-label and the hover tooltip. */
function QuickAction({
  caption,
  children,
  external = false,
  href,
  label,
  primary = false,
}: {
  caption: string;
  children: ReactNode;
  external?: boolean;
  href: string;
  label: string;
  primary?: boolean;
}) {
  return (
    <Magnetic>
      <a
        href={href}
        aria-label={label}
        title={caption}
        target={external ? "_blank" : undefined}
        rel={external ? "noreferrer" : undefined}
        className={`grid place-items-center rounded-full transition-transform hover:scale-[1.06] active:scale-95 ${
          primary
            ? "fill-aurora size-[52px] shadow-[0_14px_40px_rgba(255,195,0,0.3)] md:size-14"
            : "glass size-12 text-ink md:size-[52px]"
        }`}
      >
        {children}
      </a>
    </Magnetic>
  );
}

/**
 * The CV link lives in profiles.url (e.g. a Google Drive share link). The
 * seed placeholder "your-domain.com" counts as empty, so no dead button shows.
 */
function getCvUrl(profile: ProfileRow): string | null {
  const url = normalizeHref(profile.url);
  if (!url || /your-domain.com/i.test(url)) {
    return null;
  }
  return url;
}
