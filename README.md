# Annas Sovianto, portfolio

Single-page portfolio (Deep Navy & Gold). Next.js 16 (App Router, static export), React 19,
Tailwind CSS v4, Framer Motion, Lenis, Supabase. Hosted on Cloudflare Pages.

## How it works

- `src/app/page.tsx` reads profile, projects, work experience, education and events from
  Supabase **at build time**. If the credentials are missing or the request fails, it falls
  back to `src/lib/fallback-data.ts`, so the site always builds.
- Because the data is baked in, **a change in Supabase needs a new deployment** to show up.
- Live bits that run in the visitor's browser: the contact form (Supabase insert), the
  USD/IDR rate in the hero (Frankfurter API, cached 6 h) and the local time.
- Tech icons are local SVGs in `public/icons/tech`, served through one sprite. After adding
  or removing an icon, run `npm run sprite` (see `scripts/build-sprite.mjs`).

## Local development

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
npm run lint
npx tsc --noEmit
```

Contact form table: run `supabase/contact_messages.sql` once in the Supabase SQL editor.

## Deploy to Cloudflare Pages

1. Push this folder to GitHub (this folder is the repository root).
2. Cloudflare dashboard > Workers & Pages > Create > Pages > Connect to Git, pick the repo.
3. Build settings:
   - Framework preset: **Next.js (Static HTML Export)** (or None)
   - Build command: `npm run build`
   - Build output directory: `out`
   - Node version: 22 (set by `.node-version`)
4. Settings > Variables and secrets, add for **Production and Preview**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_LOGO_URL` (optional)
5. Deploy. After changing a variable or Supabase content, use Deployments > Retry / push a commit.

`wrangler.toml` only names the project and the output folder; it does not hold secrets.
`public/_headers` sets caching and basic security headers.
Local preview of the built site: `npm run build && npm run preview`.
