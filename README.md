# Tha Din

A news and content platform built with [Next.js 16](https://nextjs.org), [Sanity CMS](https://www.sanity.io/), and TypeScript. Users can browse news articles, explore curated playlists, and view author profiles.

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack) with React 19
- **CMS:** Sanity v6 with live content and TypeGen (typed GROQ queries)
- **Auth:** NextAuth v5 (beta)
- **Styling:** Tailwind CSS, Radix UI, `class-variance-authority`
- **Content:** Markdown rendering via `@uiw/react-md-editor` and `markdown-it`
- **Monitoring:** Sentry
- **Validation:** Zod 4
- **Toasts:** [Ding](https://ding.yusufcengiz.dev/), wrapped by `hooks/use-form-feedback.ts`
- **Runtime:** Node.js 24 (set in `package.json` `engines`)

## Getting Started

Install dependencies and run the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3004](http://localhost:3004) to view the app. The Sanity Studio is embedded at [http://localhost:3004/studio](http://localhost:3004/studio).

## Environment Variables

Create a `.env.local` file in the project root with the following:

```bash
NEXT_PUBLIC_SANITY_PROJECT_ID=
NEXT_PUBLIC_SANITY_DATASET=
NEXT_PUBLIC_SANITY_API_VERSION=
SANITY_WRITE_TOKEN=

AUTH_SECRET=
AUTH_GITHUB_ID=
AUTH_GITHUB_SECRET=

# Who may publish stories and manage categories. One email, or several
# separated by commas. If unset, nobody is an admin.
ADMIN_GMAIL=

# Public address of the site, used for canonical URLs, the sitemap and social
# previews. Optional on Vercel, which supplies its production domain.
NEXT_PUBLIC_SITE_URL=

SENTRY_AUTH_TOKEN=
```

Never commit real values for any of these. `SENTRY_AUTH_TOKEN` in particular
belongs only in `.env.local` and in the hosting provider's settings.

## Scripts

- `npm run dev` — start the dev server (runs Sanity typegen first)
- `npm run build` — production build (runs Sanity typegen first)
- `npm run start` — start the production server
- `npm run lint` — lint the project with ESLint (no longer runs as part of the build)
- `npm run typegen` — extract the Sanity schema and regenerate `sanity/types.ts`, including a result type for every query in `sanity/lib/queries.ts`

## Project Structure

```
app/
  (root)/         # Public routes: home, news, user profiles
  api/            # Route handlers
  studio/         # Embedded Sanity Studio
components/
  layout/         # Site chrome: Navbar, Footer, ThemeToggle, sign in/out, AppToaster, RouteProgress
  news/           # News feature: cards, filters, search, form, view counter
  categories/     # Category management form
  shared/         # Cross-feature building blocks (image fallback, empty state, form field)
  ui/             # shadcn/ui primitives
hooks/            # Client hooks (toast feedback for every action)
sanity/
  schemaTypes/    # Content schemas: author, news, category, playlist
  lib/            # Sanity client, queries, fetchers, image/category helpers
lib/              # Utilities, validation, auth helpers and server actions
```

## Content Model

Managed in Sanity, the main schemas are:

- **Author** — profile, bio, and avatar
- **News** — articles authored by users with slugs, views, and categories
- **Playlist** — curated collections of news entries

## Deployment

Deploy on [Vercel](https://vercel.com/new). Make sure all environment variables listed above are configured in your Vercel project settings. Sentry is wired through `instrumentation.ts` and the `sentry.*.config.ts` files.
