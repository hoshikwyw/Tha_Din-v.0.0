# Mhat Tan

A personal site for sharing vlogs and project write-ups, built with [Next.js 16](https://nextjs.org), [Sanity CMS](https://www.sanity.io/), and TypeScript. Visitors browse a feed of posts, watch vlogs, read how each project was built, and find out who is behind it.

"Mhat Tan" (မှတ်တမ်း) is Burmese for a record or log. The name is set in one place, `lib/site.ts`.

The site began as a news site called Tha Din, which is why some internal names still say `news` and the package is still named `tha-din` (see [Naming](#naming) below).

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack) with React 19
- **CMS:** Sanity v6 with live content and TypeGen (typed GROQ queries)
- **Auth:** NextAuth v5 (beta)
- **Styling:** Tailwind CSS, Radix UI, `class-variance-authority`
- **Content:** Markdown rendering via `@uiw/react-md-editor` and `markdown-it`
- **Video:** YouTube, embedded through a lightweight click-to-load player (`components/news/YouTubePlayer.tsx`)
- **Monitoring:** Sentry
- **Validation:** Zod 4
- **Toasts:** [Ding](https://ding.yusufcengiz.dev/), wrapped by `hooks/use-form-feedback.ts`
- **Runtime:** Node.js 26 (set in `package.json` `engines`)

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

# Who may publish posts and manage categories. One email, or several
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

## Pages

| Address | What it is |
|---|---|
| `/` | The feed. `?kind=vlog` or `?kind=project` narrows it; `?category=`, `?query=`, `?sort=popular` and `?page=` combine with it |
| `/vlogs/<id>` | A vlog: the video, then notes |
| `/projects/<id>` | A project: cover image, tech stack, demo and source links, then the write-up |
| `/about` | Who runs the site, with counts and the latest posts |
| `/posts/new`, `/posts/<id>/edit` | Admin: write and edit posts |
| `/categories` | Admin: manage categories |
| `/studio` | Embedded Sanity Studio |

Older addresses redirect permanently: `/news/<id>` to the post's new address, `/user/<id>` to `/about`, and `/vlogs` and `/projects` to the matching view of the feed.

## Project Structure

```
app/
  (root)/
    _post/        # The post page shared by /vlogs/[id] and /projects/[id]
    vlogs/        # /vlogs/[id]
    projects/     # /projects/[id]
    posts/        # Admin: /posts/new and /posts/[id]/edit
    about/        # About page
    categories/   # Admin: manage categories
    news/         # Redirect from the old /news/[id] address
  api/            # Route handlers
  studio/         # Embedded Sanity Studio
components/
  layout/         # Site chrome: Navbar, Footer, ThemeToggle, sign in/out, AppToaster, RouteProgress
  news/           # Posts: cards, filters, tabs, search, form, video player, view counter
  categories/     # Category management
  shared/         # Cross-feature building blocks (image fallback, empty state, form field, confirm dialog)
  ui/             # shadcn/ui primitives
hooks/            # Client hooks (toast feedback for every action)
sanity/
  schemaTypes/    # Content schemas: author, news (posts), category, playlist
  lib/            # Sanity client, queries, fetchers, image/category helpers
lib/              # Utilities, validation, auth helpers, server actions, post addresses, YouTube helpers
```

## Content Model

Managed in Sanity:

- **News** (a post) — `kind` is `vlog` or `project`. Every post has a title, summary, category, markdown body and view count. A vlog adds a YouTube link and may use the video's thumbnail as its cover. A project adds a tech stack, a live demo link and a source code link.
- **Category** — groups posts and powers the category filter.
- **Author** — the site owner: name, avatar, one-line bio, the longer About text, and optional YouTube and website links. The About text and links are edited in the Studio.
- **Playlist** — the one with slug `hot-feed` fills "More to watch and read" under each post.

## Naming

The Sanity document type for a post is still `news`, and several files and functions keep that word (`components/news`, `createNews`, `NEWS_*` queries). Renaming the document type would orphan existing content, so only what visitors see was renamed. Read `news` in the code as "post".

## Deployment

Deploy on [Vercel](https://vercel.com/new). Make sure all environment variables listed above are configured in your Vercel project settings. Sentry is wired through `instrumentation.ts` and the `sentry.*.config.ts` files.
