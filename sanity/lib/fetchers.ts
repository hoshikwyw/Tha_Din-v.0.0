import "server-only";

import { cache } from "react";

import { client, contentCache } from "./client";
import { ABOUT_QUERY, NEWS_BY_ID_QUERY, OWNER_LINKS_QUERY } from "./queries";
import { safeLink } from "@/lib/support";
import { siteConfig } from "@/lib/site";
import { resolveImageUrl } from "./image";

/**
 * Request-scoped memoised reads.
 *
 * `generateMetadata` and the page component both need the same document. React's
 * `cache()` guarantees the query runs once per request instead of twice, which
 * otherwise doubles Sanity traffic on every article view.
 */
export const getNewsById = cache((id: string) =>
  client.fetch(NEWS_BY_ID_QUERY, { id }, contentCache),
);

/** The About page's data, shared by its metadata and its body. */
export const getAbout = cache(() => client.fetch(ABOUT_QUERY, {}, contentCache));

/**
 * The owner's portfolio link and ways to support the site, already screened.
 * Support can be a link, a QR code to scan, or both.
 *
 * Memoised per request, so the navbar, footer and post page share one read.
 * A Sanity hiccup must not take the whole page down for the sake of two
 * optional links, so a failure simply means "no links".
 */
export const getOwnerLinks = cache(async () => {
  try {
    const owner = await client.fetch(OWNER_LINKS_QUERY, {}, contentCache);
    return {
      // The Studio value wins; the one in lib/site.ts is the default.
      portfolioUrl: safeLink(owner?.websiteUrl) ?? safeLink(siteConfig.portfolioUrl),
      supportUrl: safeLink(owner?.supportUrl),
      supportNote: owner?.supportNote?.trim() || null,
      // Width only, no height: a QR code must never be cropped.
      supportQrUrl: resolveImageUrl(owner?.supportQr, { width: 640 }),
      supportQrCaption: owner?.supportQrCaption?.trim() || null,
    };
  } catch (error) {
    console.error("[getOwnerLinks] failed", error);
    return {
      portfolioUrl: safeLink(siteConfig.portfolioUrl),
      supportUrl: null,
      supportNote: null,
      supportQrUrl: null,
      supportQrCaption: null,
    };
  }
});
