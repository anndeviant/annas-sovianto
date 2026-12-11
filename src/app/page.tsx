import Navbar from "../components/Navbar";
import Events from "../components/sections/Events";
import Footer from "../components/sections/Footer";
import Hero from "../components/sections/Hero";
import Stats, { type Stat } from "../components/sections/Stats";
import Projects from "../components/sections/Projects";
import Resume from "../components/sections/Resume";
import TechStack from "../components/sections/TechStack";
import AssetWarmup from "../components/ui/AssetWarmup";
import {
  fallbackEducation,
  fallbackEvents,
  fallbackPortfolioData,
  fallbackProfile,
  fallbackProjects,
  fallbackWorkExperience,
} from "../lib/fallback-data";
import { splitList } from "../lib/data-utils";
import { getDisplayName } from "../lib/profile-contact";
import { buildPortfolioJsonLd } from "../lib/site";
import { getSupabaseClient } from "../lib/supabase";
import type {
  EducationRow,
  EventRow,
  PortfolioData,
  ProjectRow,
  WorkExperienceRow,
} from "../types/database";

export const revalidate = 300;

export default async function Home() {
  const data = await getPortfolioData();
  const stats = getStats(data);

  // Below-the-fold images, in page order, warmed up in the background.
  const warmupUrls = [
    ...data.workExperience.map((item) => item.logo_url),
    ...data.education.map((item) => item.logo_url),
    ...data.projects.map((item) => item.image_url),
    ...data.events.map((item) => item.image_url),
  ].filter((url): url is string => Boolean(url));

  return (
    <main className="relative overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: buildPortfolioJsonLd(data.profile) }}
      />
      <Navbar initials={data.profile.initials ?? "AS"} name={getDisplayName(data.profile)} />
      <Hero profile={data.profile} />
      <Stats stats={stats} />
      <Resume education={data.education} workExperience={data.workExperience} />
      <TechStack skills={splitList(data.profile.skills)} />
      <Projects projects={data.projects} />
      <Events events={data.events} />
      <Footer profile={data.profile} />
      <AssetWarmup urls={warmupUrls} />
    </main>
  );
}

async function getPortfolioData(): Promise<PortfolioData> {
  const supabase = getSupabaseClient();

  if (!supabase) {
    return fallbackPortfolioData;
  }

  const [
    profileResult,
    projectsResult,
    workResult,
    educationResult,
    eventsResult,
  ] = await Promise.all([
    supabase.from("profiles").select("*").limit(1).maybeSingle(),
    supabase
      .from("projects")
      .select("*")
      .eq("active", "true")
      .order("id", { ascending: true }),
    supabase
      .from("work_experience")
      .select("*")
      .order("id", { ascending: true }),
    supabase.from("education").select("*").order("id", { ascending: true }),
    supabase
      .from("events")
      .select("*")
      .order("sort_order", { ascending: true, nullsFirst: false })
      .order("id", { ascending: true }),
  ]);

  const errors = [
    profileResult.error,
    projectsResult.error,
    workResult.error,
    educationResult.error,
    eventsResult.error,
  ].filter(Boolean);

  if (errors.length > 0) {
    console.warn(
      "Supabase portfolio fetch failed, rendering fallback data:",
      errors.map((error) => error?.message).join("; "),
    );

    return fallbackPortfolioData;
  }

  return {
    profile: profileResult.data ?? fallbackProfile,
    projects: withFallback<ProjectRow>(projectsResult.data, fallbackProjects),
    workExperience: withFallback<WorkExperienceRow>(
      workResult.data,
      fallbackWorkExperience,
    ),
    education: withFallback<EducationRow>(
      educationResult.data,
      fallbackEducation,
    ),
    events: withFallback<EventRow>(eventsResult.data, fallbackEvents),
  };
}

/** Headline numbers for the widget row, all derived from the fetched rows. */
function getStats(data: PortfolioData): Stat[] {
  const years = [...data.workExperience, ...data.education]
    .map((row) => Number.parseInt(row.start_date ?? "", 10))
    .filter((year) => !Number.isNaN(year));
  const firstWorkYear = data.workExperience
    .map((row) => Number.parseInt(row.start_date ?? "", 10))
    .filter((year) => !Number.isNaN(year));
  const since = firstWorkYear.length > 0 ? Math.min(...firstWorkYear) : Math.min(...years);
  const yearsBuilding = Number.isFinite(since) ? new Date().getFullYear() - since : 0;

  return [
    { href: "#projects", icon: "projects", label: "Projects shipped", value: data.projects.length },
    { href: "#resume", icon: "orgs", label: "Organizations & communities", value: data.workExperience.length },
    { href: "#events", icon: "events", label: "Events & achievements", value: data.events.length },
    { href: "#resume", icon: "years", label: "Years building", suffix: "+", value: yearsBuilding },
  ];
}

function withFallback<Row>(rows: Row[] | null, fallbackRows: Row[]): Row[] {
  return rows && rows.length > 0 ? rows : fallbackRows;
}
