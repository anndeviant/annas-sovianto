"use client";

import techStacks from "../../data/tech_stacks.json";
import Reveal from "../ui/Reveal";
import SectionHeading from "../ui/SectionHeading";

type TechItem = {
  icon: string;
  name: string;
};

type TechGroup = {
  stack: TechItem[];
  title: string;
};

type TechStackProps = {
  /** Profile skills, shown as the dock when they match a known icon. */
  skills: string[];
};

const groups: TechGroup[] = techStacks;

const SPRITE = "/icons/tech/sprite.svg";
/** "/icons/tech/next-js.svg" -> "next-js" (the symbol id inside the sprite). */
const iconId = (icon: string) => icon.split("/").pop()?.replace(/\.svg$/, "") ?? "";

const iconByName = new Map(
  groups.flatMap((group) => group.stack).map((item) => [item.name.toLowerCase(), item]),
);

/** "Daily drivers": one folder-widget per category (iOS home-screen style) */
export default function TechStack({ skills }: TechStackProps) {
  const dock = skills
    .map((skill) => iconByName.get(skill.toLowerCase()))
    .filter((item): item is TechItem => Boolean(item))
    .slice(0, 6);

  return (
    <section id="stack" className="relative px-6 py-24 md:px-10 md:py-32">
      <div className="mx-auto max-w-[1120px]">
        <SectionHeading
          align="right"
          index="03"
          eyebrow="Toolkit"
          title={
            <>
              Daily <span className="text-aurora">drivers</span>
            </>
          }
        />

        <div className="grid gap-5 md:grid-cols-2 md:gap-6">
          {groups.map((group, index) => (
            <Reveal key={group.title} delay={0.04 * (index % 2)}>
              <div className="panel-solid h-full rounded-[34px] p-5 md:p-7">
                <div className="mb-5 flex items-baseline justify-between">
                  <h3 className="font-display text-xl font-bold tracking-[-0.02em] md:text-2xl">
                    {group.title}
                  </h3>
                  <span className="text-xs font-medium text-dusk tabular-nums">
                    {group.stack.length} apps
                  </span>
                </div>
                <ul className="grid grid-cols-4 gap-x-3 gap-y-5 sm:grid-cols-5 md:grid-cols-4 lg:grid-cols-5">
                  {group.stack.map((item) => (
                    <li key={item.name} className="group/app flex flex-col items-center gap-2">
                      <AppIcon item={item} />
                      <span className="w-full truncate text-center text-[11px] font-medium text-haze transition-colors duration-300 group-hover/app:text-ink">
                        {item.name}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>

        {dock.length > 0 ? (
          <Reveal className="mt-8 flex justify-center" delay={0.1}>
            <div className="panel-solid flex items-center gap-3 rounded-[30px] p-3 md:gap-4">
              {dock.map((item) => (
                <div key={item.name} title={item.name} className="transition-transform duration-300 hover:-translate-y-2 hover:scale-110">
                  <AppIcon item={item} />
                </div>
              ))}
            </div>
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}

/**
 * App tile. On hover (of its `group/app` parent) a gold light shines up from
 * under the tile and a short gold line lights on its bottom edge. Only shadows and
 * opacity change, so nothing moves and nothing re-lays out.
 */
function AppIcon({ item }: { item: TechItem }) {
  return (
    <span className="relative grid size-14 place-items-center rounded-[16px] bg-gradient-to-b from-[#0c3b6e] to-[#03244a] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_8px_20px_rgba(5,2,12,0.5)] ring-1 ring-glow/10 transition-[box-shadow] duration-300 group-hover/app:shadow-[inset_0_-14px_18px_-8px_rgba(255,195,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12),0_10px_24px_rgba(255,195,0,0.18)] group-hover/app:ring-amber/45 md:size-[60px] md:rounded-[17px]">
      <span
        aria-hidden="true"
        className="absolute -bottom-px left-1/2 h-[2px] w-4 -translate-x-1/2 rounded-full bg-gold opacity-0 shadow-[0_0_8px_1px_rgba(255,195,0,0.75)] transition-opacity duration-300 group-hover/app:opacity-100"
      />
      {/* One shared sprite file: a single request, cached, fetched with the page
          instead of 42 lazy image requests that pop in while scrolling. */}
      <svg role="img" aria-label={item.name} viewBox="0 0 24 24" className="size-7 md:size-[30px]">
        <use href={`${SPRITE}#${iconId(item.icon)}`} />
      </svg>
    </span>
  );
}
