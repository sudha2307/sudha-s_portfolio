# Sudhakar M — Portfolio

Personal portfolio of **Sudhakar M**, Software Developer (Chennai): mobile apps, websites and UI/UX.

A single-page experience with one door per service: walk through a door and its projects open without a page reload.

## Stack

- [Astro 5](https://astro.build) — static pages, no framework runtime
- TypeScript + plain CSS (design tokens in `src/styles/tokens.css`)
- [Lenis](https://lenis.darkroom.engineering) smooth scrolling
- Canvas 2D for the pull cord, colour reveal and story tunnel; CSS 3D for the doors, calendar and ability card
- [simple-icons](https://simpleicons.org) (CC0) for skill logos, inlined at build time
- [Web3Forms](https://web3forms.com) for the contact form, [Vercel Web Analytics](https://vercel.com/analytics) (cookie-free)

## Run it

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
npm run preview   # serve the build
```

## Where things live

| What | Where |
| --- | --- |
| **All text and content** (name, roles, doors, projects, skills, timeline, contact) | `src/data/site.ts` |
| Hero photos (black & white + colour cut-outs) | `public/images/hero-bw.webp`, `hero-color.webp` (originals in `assets-src/hero/`) |
| Project screenshots / recordings | add files under `public/`, then set `media` on the project in `site.ts` |
| Contact form budget ranges | `src/scripts/contact.ts` (`BUDGETS`) |
| Social share image | `public/og.jpg` (1200×630) |

Anything still marked `TODO(content)` in `site.ts` is a placeholder waiting for real details (project links, media, the Hubify year).

### Adding project media

```ts
media: {
  video: '/projects/hubify.mp4',   // screen recording: plays only while its card is visible
  poster: '/projects/hubify.webp', // first frame, shown while the video loads
  shot: '/projects/riverday.webp', // OR a full-length website screenshot: it scrolls itself on the monitor
  icon: '/projects/hubify-icon.webp', // app icon (mobile apps)
},
```

## Sections

1. **Loader** — the door colours stack up as the page loads
2. **Hero** — flip-calendar roles, colour reveal on the photo, pull-cord light/dark switch, ability card
3. **Doors** — Web / Mobile / UI·UX; hover to peek, click to walk through into that service's projects
4. **Skills** — a mechanical keyboard of 18 tools
5. **Story** — the career timeline with a rolling year
6. **Footer + "Hire me"** — a four-step enquiry form

## Deploy

Hosted on Vercel from this repository: every push to `main` deploys. The site's address is picked up from the
Vercel project automatically (set `SITE_URL` in Vercel's environment variables after adding a custom domain).

## Today's visitors (header)

The header shows how many different people have visited today (Chennai time). Each day starts from its own
random number between 10 and 25; the first visitor sees that number + 1, the next new visitor + 2, and so on.
The same person coming back the same day doesn't add to it. Visitors are counted anonymously (a one-way,
daily-salted hash; nothing personal is stored) and bots aren't counted.

It runs as one small Vercel function (`src/pages/api/visitors.ts`) backed by Upstash Redis. To switch it on:
Vercel project → **Storage → Upstash for Redis → Connect**, then add `VISITOR_SALT` (any long random text)
under **Settings → Environment Variables**, and redeploy. See `.env.example`. Until then the header shows the
local time; `npm run dev` uses an in-memory stand-in so it can be tried locally.
