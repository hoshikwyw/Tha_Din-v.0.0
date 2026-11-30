import "server-only";

import { cache } from "react";

import { client, contentCache } from "./client";
import { ABOUT_QUERY, NEWS_BY_ID_QUERY, OWNER_LINKS_QUERY } from "./queries";
import { safeLink } from "@/lib/support";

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
 * The owner's portfolio and support links, already screened to https.
 *
 * Memoised per request, so the navbar, footer and post page share one read.
 * A Sanity hiccup must not take the whole page down for the sake of two
 * optional links, so a failure simply means "no links".
 */
export const getOwnerLinks = cache(async () => {
  try {
    const owner = await client.fetch(OWNER_LINKS_QUERY, {}, contentCache);
    return {
      portfolioUrl: safeLink(owner?.websiteUrl),
      supportUrl: safeLink(owner?.supportUrl),
      supportNote: owner?.supportNote?.trim() || null,
    };
  } catch (error) {
    console.error("[getOwnerLinks] failed", error);
    return { portfolioUrl: null, supportUrl: null, supportNote: null };
  }
});
