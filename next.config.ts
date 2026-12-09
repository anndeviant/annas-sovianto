import type { NextConfig } from "next";

/** Hostname of the Supabase project, read from the same env var the app uses. */
function supabaseHost(): string | null {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname;
  } catch {
    return null;
  }
}

const host = supabaseHost();

const nextConfig: NextConfig = {
  // Static export for Cloudflare Pages: `npm run build` writes the site to ./out.
  // Supabase data is read at build time, so a data change needs a new build.
  output: "export",
  images: {
    unoptimized: true,
    remotePatterns: host
      ? [{ protocol: "https", hostname: host, pathname: "/storage/v1/object/public/**" }]
      : [],
  },
};

export default nextConfig;
