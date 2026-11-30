/**
 * Canonical site identity, used for metadata, Open Graph, sitemap and robots.
 *
 * `metadataBase` needs an absolute origin to turn the relative image paths in
 * each page's metadata into absolute URLs — social crawlers reject relative
 * ones, so without this every shared link loses its preview image.
 */
const resolveSiteUrl = (): string => {
  // Explicit configuration always wins.
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  }
  // Vercel exposes the stable production domain here, which is what should end
  // up in canonical URLs — not the per-deployment VERCEL_URL.
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return "http://localhost:3004";
};

/**
 * "Mhat Tan" (မှတ်တမ်း) is Burmese for a record or log — which is what the
 * site is: a log of vlogs and of the projects behind them.
 *
 * This is the only place the name is written. The navbar, footer, page
 * titles and social previews all read it from here.
 */
const SITE_NAME = "Mhat Tan";

export const siteConfig = {
  name: SITE_NAME,
  title: `${SITE_NAME} — Vlogs & Projects`,
  description:
    "Vlogs and write-ups of the projects I build: what I made, how it works and what I learned.",
  url: resolveSiteUrl(),
  /**
   * The owner's portfolio. Used for the "Portfolio" links in the navbar and
   * footer and on the About page. A "Portfolio website" set on the author
   * profile in the Studio takes its place, so it can be changed later
   * without touching the code.
   */
  portfolioUrl: "https://kayv-portfolio-vintage-version.vercel.app/",
  locale: "en_US",
} as const;

/** Build an absolute URL for metadata and structured data. */
export const absoluteUrl = (path: string): string =>
  new URL(path, siteConfig.url).toString();
