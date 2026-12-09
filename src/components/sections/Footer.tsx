import { CircleArrowUp } from "lucide-react";

import { normalizeHref, type TextLink } from "../../lib/data-utils";
import {
  getDisplayName,
  getProfileContactLinks,
  getProfileEmail,
} from "../../lib/profile-contact";
import type { ProfileRow } from "../../types/database";
import LocalTime from "../ui/LocalTime";
import MessageComposer from "../ui/MessageComposer";
import SocialGlyph from "../ui/SocialGlyph";
import Reveal from "../ui/Reveal";

type FooterProps = {
  profile: ProfileRow;
};

/**
 * Contact area. Left: a Control Center column (mail tile, a Settings-style
 * socials list that stretches to fill, location and status tiles). Right: the
 * iMessage composer. On large screens both columns end at the same height.
 */
export default function Footer({ profile }: FooterProps) {
  const displayName = getDisplayName(profile);
  const email = getProfileEmail(profile);
  const socialLinks = getProfileContactLinks(profile).filter(
    (link) => !link.url.startsWith("mailto:"),
  );
  const locationHref = normalizeHref(profile.location_link);
  const year = new Date().getFullYear();

  return (
    <footer id="contact" className="relative px-6 pb-10 pt-24 md:px-10 md:pt-36">
      <div className="mx-auto max-w-[1120px]">
        <Reveal>
          <h2 className="text-center font-display text-[12vw] font-extrabold leading-[0.88] tracking-[-0.05em] md:text-[8.5vw] xl:text-[7.5rem]">
            Let&apos;s build
            <br />
            <span className="text-aurora">something.</span>
          </h2>
        </Reveal>

        <p className="mx-auto mt-6 max-w-md text-center text-base text-haze md:text-lg">
          Open to roles, freelance projects and collaborations. Drop a message below.
        </p>

        <div className="mt-14 grid gap-5 md:mt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-stretch lg:gap-6">
          <Reveal className="order-1 h-full lg:order-2">
            <MessageComposer recipient={displayName} />
          </Reveal>

          <Reveal delay={0.1} className="order-2 h-full lg:order-1">
            <div className="flex h-full flex-col gap-4">
              {email ? (
                <a
                  href={`mailto:${email}`}
                  className="fill-aurora group flex items-center gap-4 rounded-[28px] p-5 shadow-[0_20px_60px_rgba(255,195,0,0.25)] transition-transform hover:scale-[1.01]"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-black/15">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <rect x="3" y="5" width="18" height="14" rx="3" />
                      <path d="m4 7 8 6 8-6" />
                    </svg>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-night/80">Mail me directly</span>
                    {/* Allow the line to break right after "@" rather than mid-word. */}
                    <span className="block break-words text-base font-semibold md:text-lg">
                      {email.split("@")[0]}@<wbr />
                      {email.split("@").slice(1).join("@")}
                    </span>
                  </span>
                  <Arrow className="shrink-0 text-night/70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              ) : null}

              {socialLinks.length > 0 ? (
                <div className="glass flex flex-1 flex-col rounded-[28px] p-2">
                  <p className="px-4 pb-2 pt-3 text-xs font-semibold uppercase tracking-[0.08em] text-dusk">
                    Socials
                  </p>
                  <ul className="flex flex-1 flex-col justify-around">
                    {socialLinks.map((link) => (
                      <li key={link.url}>
                        <a
                          href={link.url}
                          target={link.url.startsWith("http") ? "_blank" : undefined}
                          rel={link.url.startsWith("http") ? "noreferrer" : undefined}
                          className="group flex items-center gap-4 rounded-[20px] px-3 py-3 transition-colors hover:bg-glow/[0.07]"
                        >
                          <span className="fill-aurora grid size-11 shrink-0 place-items-center rounded-[13px]">
                            <SocialGlyph label={link.label} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[15px] font-semibold text-ink">{link.label}</span>
                            <span className="block break-all text-sm text-haze">{handleOf(link)}</span>
                          </span>
                          <Arrow className="shrink-0 text-dusk transition-colors group-hover:text-amber" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="flex-1" />
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="glass flex flex-col gap-2 rounded-[28px] p-5">
                  <span className="flex items-center gap-2 text-xs font-semibold text-amber">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
                    </svg>
                    Based in
                  </span>
                  {locationHref ? (
                    <a href={locationHref} target="_blank" rel="noreferrer" className="text-base font-semibold text-ink hover:text-amber">
                      {profile.location ?? "Indonesia"} ↗
                    </a>
                  ) : (
                    <span className="text-base font-semibold text-ink">{profile.location ?? "Indonesia"}</span>
                  )}
                  <span className="mt-auto text-xs text-dusk tabular-nums">
                    <LocalTime />
                  </span>
                </div>

                <div className="glass flex flex-col gap-3 rounded-[28px] p-5">
                  <span className="flex items-center gap-2 text-xs font-semibold text-amber">
                    <span className="eq flex h-3 items-end gap-[2px]" aria-hidden="true">
                      <span className="h-full w-[2px] rounded-full bg-amber" />
                      <span className="h-full w-[2px] rounded-full bg-amber" />
                      <span className="h-full w-[2px] rounded-full bg-amber" />
                    </span>
                    Now playing
                  </span>
                  <span className="text-base font-semibold leading-snug text-ink">
                    Open to new opportunities
                  </span>
                  <span className="mt-auto flex items-center gap-2 text-xs text-dusk">
                    <span className="size-2 rounded-full bg-[#4ade80]" aria-hidden="true" />
                    Usually replies within a day
                  </span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>

        <div className="mt-24 flex flex-col items-center gap-4 text-center text-xs font-medium text-dusk md:mt-32">
          <a
            href="#top"
            aria-label="Back to top"
            title="Back to top"
            className="text-haze transition-colors duration-300 hover:text-amber"
          >
            <CircleArrowUp aria-hidden="true" className="size-9" strokeWidth={1.5} />
          </a>
          <span>
            © {year} {displayName}
          </span>
        </div>
      </div>
    </footer>
  );
}

/** "@username" from a profile URL, or the bare host when there is no path. */
function handleOf(link: TextLink): string {
  try {
    const url = new URL(link.url);
    const segments = url.pathname.split("/").filter(Boolean);
    const last = segments.at(-1);
    return last ? `@${last.replace(/^@/, "")}` : url.hostname.replace(/^www\./, "");
  } catch {
    return link.url;
  }
}

function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true" className={className}>
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
}
