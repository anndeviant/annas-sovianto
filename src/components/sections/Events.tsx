"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";

import type { EventRow } from "../../types/database";
import Reveal from "../ui/Reveal";
import SectionHeading from "../ui/SectionHeading";

type EventsProps = {
  events: EventRow[];
};

type Tile = {
  /** grid-column / grid-row for the 6-column desktop grid. */
  column: string;
  row: string;
  large: boolean;
};

/**
 * Desktop bento, built from blocks of three that always tile a 6×2 area with
 * no holes, however many events there are:
 *   block: one large tile (4 cols × 2 rows) + two small tiles stacked (2 cols);
 *   every other block is mirrored, giving an editorial zig-zag.
 * Leftovers after the last full block: 1 → a full-width banner, 2 → halves.
 * Positions are explicit, so the browser never has to guess (and leave gaps).
 */
function bento(count: number): Tile[] {
  const tiles: Tile[] = [];
  const fullBlocks = Math.floor(count / 3);
  for (let block = 0; block < fullBlocks; block++) {
    const top = block * 2 + 1;
    const mirrored = block % 2 === 1;
    tiles.push({ column: mirrored ? "3 / span 4" : "1 / span 4", row: `${top} / span 2`, large: true });
    tiles.push({ column: mirrored ? "1 / span 2" : "5 / span 2", row: `${top} / span 1`, large: false });
    tiles.push({ column: mirrored ? "1 / span 2" : "5 / span 2", row: `${top + 1} / span 1`, large: false });
  }
  const top = fullBlocks * 2 + 1;
  const leftover = count % 3;
  if (leftover === 1) {
    tiles.push({ column: "1 / span 6", row: `${top} / span 2`, large: true });
  } else if (leftover === 2) {
    tiles.push({ column: "1 / span 3", row: `${top} / span 2`, large: true });
    tiles.push({ column: "4 / span 3", row: `${top} / span 2`, large: true });
  }
  return tiles;
}

export default function Events({ events }: EventsProps) {
  const tiles = bento(events.length);

  return (
    <section id="events" className="relative px-6 py-24 md:px-10 md:py-36">
      <div className="mx-auto max-w-[1120px]">
        <SectionHeading
          index="05"
          eyebrow="Events & achievements"
          title={
            <>
              On the <span className="text-aurora">record</span>
            </>
          }
        />

        {/* Phones: one column (large tiles twice as tall). md+: the 6-column bento. */}
        <ul className="grid auto-rows-[190px] grid-cols-1 gap-4 md:auto-rows-[210px] md:grid-cols-6 md:gap-5">
          {events.map((event, index) => {
            const tile = tiles[index];
            return (
              <li
                key={event.id}
                className={`${tile.large ? "row-span-2" : "row-span-1"} md:[grid-column:var(--column)] md:[grid-row:var(--row)]`}
                style={{ "--column": tile.column, "--row": tile.row } as CSSProperties}
              >
                <Reveal className="h-full" delay={0.05 * (index % 3)}>
                  <EventWidget event={event} large={tile.large} />
                </Reveal>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/**
 * Photo with a dark placeholder underneath: the tile keeps its look while the
 * image loads, then the photo fades in (opacity only, so it stays cheap).
 * Photos are lazy-loaded by the browser a screen or so before they are needed.
 */
function EventPhoto({ alt, sizes, src }: { alt: string; sizes: string; src: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(145deg,#001d3d,#001229)]" />
      {/* Fade-in on load lives on this wrapper, so the image itself only ever
          transitions its transform on hover (like the Proof of work cards). */}
      <div className={`absolute inset-0 transition-opacity duration-700 ${loaded ? "opacity-100" : "opacity-0"}`}>
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          ref={(img) => {
            // Cached images can finish before React attaches onLoad.
            if (img?.complete && img.naturalWidth > 0) {
              setLoaded(true);
            }
          }}
          onLoad={() => setLoaded(true)}
          // will-change puts the photo on its own GPU layer ahead of time, so the
          // first hover frame does not have to re-paint the whole tile.
          className="object-cover will-change-transform transition-transform duration-700 group-hover:scale-[1.04]"
        />
      </div>
    </>
  );
}

function EventWidget({ event, large }: { event: EventRow; large: boolean }) {
  if (event.image_url) {
    return (
      <article className="group relative h-full overflow-hidden rounded-[30px] ring-1 ring-glow/10">
        <EventPhoto
          src={event.image_url}
          alt={event.title}
          sizes={large ? "(min-width: 768px) 560px, 100vw" : "(min-width: 768px) 280px, 50vw"}
        />
        {/* Dark scrim keeps the white text readable on any photo */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/10" />
        <div className="relative flex h-full flex-col justify-between p-5 text-white md:p-6">
          <div className="flex items-center justify-between gap-2">
            {event.event_type ? (
              <span className="rounded-full bg-black/65 px-3 py-1 text-xs font-semibold">
                {event.event_type}
              </span>
            ) : (
              <span />
            )}
            {event.display_date ? (
              <span className="rounded-full bg-black/65 px-3 py-1 text-xs font-semibold tabular-nums">
                {event.display_date}
              </span>
            ) : null}
          </div>
          <div>
            <h3 className={`font-display font-bold leading-tight tracking-[-0.03em] ${large ? "text-2xl md:text-4xl" : "text-lg"}`}>
              {event.title}
            </h3>
            {large && event.description ? (
              <p className="mt-2 line-clamp-2 text-sm text-white/85">{event.description}</p>
            ) : null}
          </div>
        </div>
      </article>
    );
  }

  // Calendar-widget look for events without a photo.
  return (
    <article className="glass flex h-full flex-col justify-between rounded-[30px] p-5 md:p-6">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-[0.08em] text-amber">
          {event.event_type ?? "Event"}
        </span>
        <span className="fill-aurora grid size-8 shrink-0 place-items-center rounded-full" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
            <rect x="3" y="5" width="18" height="16" rx="3" />
            <path d="M3 10h18M8 3v4M16 3v4" />
          </svg>
        </span>
      </div>
      <div className="min-w-0">
        {event.display_date ? (
          <p className="font-display text-4xl font-extrabold leading-none tracking-[-0.05em] text-ink tabular-nums md:text-5xl">
            {event.display_date}
          </p>
        ) : null}
        <h3 className="mt-2 line-clamp-2 text-sm font-semibold leading-snug text-haze md:text-[15px]">
          {event.title}
        </h3>
      </div>
    </article>
  );
}
