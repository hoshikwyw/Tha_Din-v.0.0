/**
 * URL contract for the news list filters, defined in one place so the page,
 * the filter bar and the metadata all agree on it.
 *
 *   /?kind=vlog&query=...&category=<slug>&sort=popular&page=2
 *
 * The default sort is deliberately omitted from the URL: `/` and `/?sort=latest`
 * would otherwise be two URLs for identical content.
 */

export const SORT_OPTIONS = [
  { value: "latest", label: "Latest" },
  { value: "popular", label: "Popular" },
] as const;

export type SortValue = (typeof SORT_OPTIONS)[number]["value"];

export const DEFAULT_SORT: SortValue = "latest";

/** Never trust the raw query string — fall back to the default on anything else. */
export const parseSort = (value?: string | null): SortValue =>
  SORT_OPTIONS.some((option) => option.value === value)
    ? (value as SortValue)
    : DEFAULT_SORT;

/** Stories per page on the home list. Divides evenly into 2, 3 and 4 columns. */
export const PAGE_SIZE = 12;

/** Anything that is not a whole number above zero means the first page. */
export const parsePage = (value?: string | null): number => {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
};

/** The feed can show everything, or just one kind of post. */
export const KIND_OPTIONS = [
  { value: null, label: "All" },
  { value: "vlog", label: "Vlogs" },
  { value: "project", label: "Projects" },
] as const;

export type KindValue = "vlog" | "project";

/** Anything other than the two known kinds means "all". */
export const parseKind = (value?: string | null): KindValue | undefined =>
  value === "vlog" || value === "project" ? value : undefined;

export type ActiveFilters = {
  query?: string;
  category?: string;
  kind?: KindValue;
  sort: SortValue;
};

/**
 * Build a list URL from the currently active filters plus a change. Filters
 * compose rather than replace one another, so switching sort keeps the selected
 * category and any search term.
 *
 * Pass `category: null` to clear the category, `kind: null` to show all kinds.
 *
 * The page number is only ever written when asked for explicitly: changing the
 * category or sort always starts again from the first page, otherwise you
 * could land on page 4 of a list that only has two.
 */
export const buildFilterHref = (
  active: ActiveFilters,
  patch: {
    category?: string | null;
    kind?: KindValue | null;
    sort?: SortValue;
    page?: number;
  } = {},
): string => {
  const category =
    patch.category !== undefined ? patch.category : active.category;
  const sort = patch.sort !== undefined ? patch.sort : active.sort;
  const kind = patch.kind !== undefined ? patch.kind : active.kind;

  const params = new URLSearchParams();
  if (kind) params.set("kind", kind);
  if (active.query) params.set("query", active.query);
  if (category) params.set("category", category);
  if (sort !== DEFAULT_SORT) params.set("sort", sort);
  if (patch.page && patch.page > 1) params.set("page", String(patch.page));

  const queryString = params.toString();
  return queryString ? `/?${queryString}` : "/";
};

/** Longest search term sent to Sanity; the input enforces the same limit. */
export const MAX_QUERY_LENGTH = 100;

/**
 * Turn what the reader typed into a GROQ `match` pattern.
 *
 * `match` compares whole tokens, so the raw term "tech" did not find
 * "technology" — a search only worked if every word was typed in full. A
 * trailing `*` on each word makes it a prefix match; with several words, all
 * of them still have to match.
 *
 * Returns null for an empty term, which the queries read as "no search".
 */
export const toSearchPattern = (query?: string | null): string | null => {
  const words = (query ?? "")
    .slice(0, MAX_QUERY_LENGTH)
    .split(/\s+/)
    // The reader's own wildcards and quotes would change the pattern's meaning.
    .map((word) => word.replace(/[*"]/g, ""))
    .filter(Boolean);

  return words.length > 0 ? words.map((word) => `${word}*`).join(" ") : null;
};
