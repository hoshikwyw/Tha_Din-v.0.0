import type { MetadataRoute } from "next";

import { postHref } from "@/lib/posts";
import { siteConfig } from "@/lib/site";
import { client } from "@/sanity/lib/client";
import {
  AUTHORS_SITEMAP_QUERY,
  CATEGORIES_QUERY,
  NEWS_SITEMAP_QUERY,
} from "@/sanity/lib/queries";

/**
 * Declared locally and kept deliberately loose: the fetches below sit in a
 * try/catch that falls back to empty lists, which needs plain array types.
 */
type SitemapDoc = { _id: string; _updatedAt: string; kind?: string | null };
type SitemapCategory = { slug?: { current?: string | null } | null };

// Rebuild the sitemap at most hourly rather than on every crawler request.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let news: SitemapDoc[] = [];
  let authors: SitemapDoc[] = [];
  let categories: SitemapCategory[] = [];

  try {
    [news, authors, categories] = await Promise.all([
      client.fetch<SitemapDoc[]>(NEWS_SITEMAP_QUERY),
      client.fetch<SitemapDoc[]>(AUTHORS_SITEMAP_QUERY),
      client.fetch<SitemapCategory[]>(CATEGORIES_QUERY),
    ]);
  } catch (error) {
    // A Sanity outage should still yield a valid sitemap of static routes
    // rather than a 500 that makes crawlers drop the file entirely.
    console.error("[sitemap] failed to load documents", error);
  }

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: siteConfig.url,
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 1,
    },
  ];

  // The two sections of the site.
  const sectionRoutes: MetadataRoute.Sitemap = ["vlog", "project"].map((kind) => ({
    url: `${siteConfig.url}/?kind=${kind}`,
    changeFrequency: "daily",
    priority: 0.9,
  }));

  const newsRoutes: MetadataRoute.Sitemap = news.map((item) => ({
    url: `${siteConfig.url}${postHref(item)}`,
    lastModified: new Date(item._updatedAt),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const authorRoutes: MetadataRoute.Sitemap = authors.map((item) => ({
    url: `${siteConfig.url}/user/${item._id}`,
    lastModified: new Date(item._updatedAt),
    changeFrequency: "weekly",
    priority: 0.5,
  }));

  // Category listings are indexable pages (see generateMetadata on the home
  // page) but were never listed here.
  const categoryRoutes: MetadataRoute.Sitemap = categories
    .filter((item) => item.slug?.current)
    .map((item) => ({
      url: `${siteConfig.url}/?category=${encodeURIComponent(item.slug!.current as string)}`,
      changeFrequency: "daily",
      priority: 0.6,
    }));

  return [...staticRoutes, ...sectionRoutes, ...categoryRoutes, ...newsRoutes, ...authorRoutes];
}
