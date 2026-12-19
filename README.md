# BuildCrew website

The website for [BuildCrew](https://www.buildcrew.co.in), a web development studio. It is a
React single-page app with a three.js glass hero, GSAP and Framer Motion animations, and an
admin dashboard backed by Supabase.

## Tech stack

| Technology | Purpose |
| --- | --- |
| React 19 + React Router 7 | UI and client-side routing |
| Vite 7 | Build tool and dev server |
| Tailwind CSS 4 | Styling |
| three.js | 3D glass hero, field and work gallery (loaded on demand) |
| GSAP, Framer Motion, Lenis | Animation and smooth scrolling |
| Supabase | Dashboard content, inquiries and media |
| EmailJS | Contact form email |
| Vercel | Hosting and analytics |

## Local development

```bash
npm install
cp .env.example .env   # then fill in the values
npm run dev
```

`npm run build` builds to `dist/` and writes `dist/sitemap.xml`. `npm run lint` must pass
with no errors.

## Environment variables

Set these in Vercel → Project → Settings → Environment Variables (and in `.env` locally).
All are public values that end up in the browser bundle.

| Variable | Required | What it is |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | For the dashboard | Supabase → Project Settings → API → Project URL |
| `VITE_SUPABASE_ANON_KEY` | For the dashboard | Supabase anon or publishable key |
| `VITE_EMAILJS_SERVICE_ID` | No | EmailJS service ID (defaults to the current one) |
| `VITE_EMAILJS_TEMPLATE_ID` | No | EmailJS template ID (defaults to the current one) |
| `VITE_EMAILJS_PUBLIC_KEY` | No | EmailJS public key (defaults to the current one) |

Without the Supabase values the public site still works, using `src/Data/*.json`.

## Deploying

Vercel builds with `npm run build` and serves `dist/`. `vercel.json` sends every route to
`index.html` and sets security and cache headers.

Before going live, check:

- In EmailJS → Account → Security, restrict requests to `buildcrew.co.in`.
- In Supabase, set the Site URL and redirect URLs as described in the dashboard doc.
- Submit `https://www.buildcrew.co.in/sitemap.xml` in Google Search Console.

## SEO

Each route gets its own title, description and canonical link from `src/lib/seo.js`.
Unknown URLs show the 404 page with `noindex`. When you add a page, add its entry there and
in `scripts/make-sitemap.mjs`.

## Dashboard

Projects, services, team and contact inquiries are managed from `/admin`. Setup steps are in
[docs/DASHBOARD.md](docs/DASHBOARD.md).
