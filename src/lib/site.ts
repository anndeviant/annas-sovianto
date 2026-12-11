import { splitList } from "./data-utils";
import { getDisplayName, getProfileContactLinks } from "./profile-contact";
import type { ProfileRow } from "../types/database";

export const SITE_URL = "https://annas-sovianto.pages.dev";

export const SITE_TITLE = "Annas Sovianto";

export const SITE_DESCRIPTION =
  "Annas Portfolio, focused on software engineering, data science, machine learning, and modern web experiences.";

/** Builds schema.org Person + WebSite JSON-LD from the fetched profile row. */
export function buildPortfolioJsonLd(profile: ProfileRow): string {
  const name = getDisplayName(profile);
  const roles = splitList(profile.descriptions);
  const skills = splitList(profile.skills);
  const sameAs = getProfileContactLinks(profile)
    .map((link) => link.url)
    .filter((url) => url.startsWith("http://") || url.startsWith("https://"));

  const person: Record<string, unknown> = {
    "@type": "Person",
    name,
    url: `${SITE_URL}/`,
    image: profile.avatar_url || `${SITE_URL}/assets/preview-img.png`,
    jobTitle: roles[0] ?? "Software Engineer and AI Builder",
    description: profile.summary?.trim() || SITE_DESCRIPTION,
  };

  if (skills.length > 0) {
    person.knowsAbout = skills;
  }

  if (sameAs.length > 0) {
    person.sameAs = sameAs;
  }

  if (profile.location) {
    person.homeLocation = {
      "@type": "Place",
      name: profile.location,
    };
  }

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      person,
      {
        "@type": "WebSite",
        name: "Annas Sovianto Portfolio",
        url: `${SITE_URL}/`,
        author: {
          "@type": "Person",
          name,
        },
      },
    ],
  };

  return JSON.stringify(graph).replace(/</g, "\\u003c");
}
