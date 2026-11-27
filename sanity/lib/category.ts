/**
 * Category on a news doc may be either a dereferenced object (new schema:
 * { _id, title, slug }) or a plain string (legacy schema). Return the display
 * title in either case.
 */
export const resolveCategoryTitle = (source: unknown): string | null => {
  if (!source) return null;
  if (typeof source === "string") return source;
  if (typeof source === "object" && "title" in (source as Record<string, unknown>)) {
    return (source as { title?: string | null }).title ?? null;
  }
  return null;
};

/**
 * Category slug, used to build `/?category=<slug>` filter links. Legacy
 * documents store the category as a plain title string with no slug, so those
 * return null and the caller falls back to a plain (unlinked) label.
 */
export const resolveCategorySlug = (source: unknown): string | null => {
  if (!source || typeof source !== "object") return null;
  const slug = (source as { slug?: { current?: string | null } | null }).slug;
  return slug?.current ?? null;
};
