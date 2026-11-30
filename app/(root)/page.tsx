import type { Metadata } from "next";
import Link from "next/link";
import { FolderGit2, SearchX, Video } from "lucide-react";
import NewsCard, { NewsCardType } from "@/components/news/NewsCard";
import NewsFilters, { type FilterCategory } from "@/components/news/NewsFilters";
import Pagination from "@/components/news/Pagination";
import KindTabs from "@/components/news/KindTabs";
import SearchForm from "@/components/news/SearchForm";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { absoluteUrl, siteConfig } from "@/lib/site";
import {
  buildFilterHref,
  DEFAULT_SORT,
  PAGE_SIZE,
  parseKind,
  parsePage,
  parseSort,
  toSearchPattern,
  type ActiveFilters,
} from "@/lib/news-filters";
import { client, contentCache } from "@/sanity/lib/client";
import { sanityFetch } from "@/sanity/lib/live";
import {
  CATEGORIES_QUERY,
  NEWS_LATEST_QUERY,
  NEWS_POPULAR_QUERY,
} from "@/sanity/lib/queries";

type HomeSearchParams = {
  query?: string;
  category?: string;
  kind?: string;
  sort?: string;
  page?: string;
};

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<HomeSearchParams>;
}): Promise<Metadata> {
  const { query, category, kind: rawKind, sort, page: rawPage } = await searchParams;
  const kind = parseKind(rawKind);
  const activeSort = parseSort(sort);
  const page = parsePage(rawPage);
  // Later pages are distinct content, so each is its own canonical URL and
  // says which page it is in the title.
  const pageSuffix = page > 1 ? ` — page ${page}` : "";

  // Search results are effectively infinite, thin, and duplicate the pages they
  // link to, so they stay out of the index.
  if (query) {
    return {
      title: `Search results for "${query}"`,
      robots: { index: false, follow: true },
      alternates: { canonical: absoluteUrl("/") },
    };
  }

  // A category listing is a genuinely distinct, indexable page. A re-sort of
  // the same set is not — it points its canonical at the default ordering so
  // the two orderings don't compete as duplicates.
  const canonicalPath = buildFilterHref(
    { category, kind, sort: DEFAULT_SORT },
    { sort: DEFAULT_SORT, page },
  );
  const kindTitle = kind === "vlog" ? "Vlogs" : kind === "project" ? "Projects" : null;

  if (category) {
    return {
      title: `${category.replace(/-/g, " ")}${kindTitle ? ` ${kindTitle.toLowerCase()}` : ""}${pageSuffix}`,
      description: `The latest ${category.replace(/-/g, " ")} posts on ${siteConfig.name}.`,
      alternates: { canonical: absoluteUrl(canonicalPath) },
      robots: { index: activeSort === DEFAULT_SORT, follow: true },
    };
  }

  if (kindTitle) {
    return {
      title: `${kindTitle}${pageSuffix}`,
      description:
        kind === "vlog"
          ? `Every vlog on ${siteConfig.name}.`
          : `Write-ups of the projects on ${siteConfig.name}.`,
      alternates: { canonical: absoluteUrl(canonicalPath) },
      robots: { index: activeSort === DEFAULT_SORT, follow: true },
    };
  }

  return {
    // `absolute` bypasses the root layout's `%s | <site name>` template, which
    // would otherwise repeat the site name on both sides of the bar.
    title: { absolute: `${siteConfig.title}${pageSuffix}` },
    description: siteConfig.description,
    alternates: { canonical: absoluteUrl(canonicalPath) },
    robots: { index: activeSort === DEFAULT_SORT, follow: true },
  };
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<HomeSearchParams>;
}) {
  const { query, category, kind: rawKind, sort, page: rawPage } = await searchParams;
  const kind = parseKind(rawKind);
  const activeSort = parseSort(sort);
  const page = parsePage(rawPage);
  const start = (page - 1) * PAGE_SIZE;

  const active: ActiveFilters = { query, category, kind, sort: activeSort };

  const [{ data }, categories] = await Promise.all([
    sanityFetch({
      // Two literal queries instead of one parameterised `order()`, so
      // `sanity typegen` can still derive result types. See sanity/lib/queries.ts.
      query: activeSort === "popular" ? NEWS_POPULAR_QUERY : NEWS_LATEST_QUERY,
      params: {
        search: toSearchPattern(query),
        // `null` rather than `undefined`: the GROQ filter tests `defined($category)`,
        // and an absent param would be a missing-parameter error.
        category: category || null,
        kind: kind ?? null,
        start,
        end: start + PAGE_SIZE,
      },
    }),
    client.fetch<FilterCategory[]>(CATEGORIES_QUERY, {}, contentCache),
  ]);

  const posts = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // A page number past the end (an old link, a hand-edited URL) is not an
  // empty search — say so and offer the way back, rather than "no stories".
  const pastEnd = page > 1 && posts.length === 0 && total > 0;

  const activeCategory = categories?.find(
    (item) => item.slug?.current === category,
  );

  // A kind on its own keeps the full home header: Vlogs and Projects are
  // sections of the site, not a narrowed-down search.
  const isFiltered = Boolean(query || category);

  // Shown as the page <h1> while a search or category is active, so the
  // reader sees what they are looking at without scrolling past a hero.
  const filterHeading = query
    ? `Search results for "${query}"`
    : (activeCategory?.title ?? category?.replace(/-/g, " ") ?? "");

  // Under a "Search results for…" header, "Latest stories" read oddly.
  const kindNoun = kind === "vlog" ? "vlogs" : kind === "project" ? "projects" : "posts";
  const listHeading = query
    ? "Results"
    : activeSort === "popular"
      ? `Most viewed ${kindNoun}`
      : `Latest ${kindNoun}`;

  // The lead-story layout needs a grid underneath it to read as a feature;
  // with one or two results it would just be an oversized card. Search results
  // stay a uniform grid — relevance has no "lead".
  // The newest story leads the first page, full width. Later pages and search
  // results have no "lead": it would promote an arbitrary story from the
  // middle of the list.
  const showLead = !query && page === 1 && posts.length > 0;

  return (
    <>
      {/* Title on the left, search on the right — both on the same edge as
          the list below. The header used to be a tall centred block that
          pushed the first story most of the way down the screen. */}
      <section className={isFiltered ? "page-header page-header--compact" : "page-header"}>
        <div className="masthead">
          <div className="min-w-0">
            <p className="tag">
              {query ? (
                "Search"
              ) : category ? (
                "Category"
              ) : (
                // The name in Burmese and what it means, rather than the
                // name again right under the logo. Letter-spacing is turned
                // off for the Burmese: spacing out its stacked characters
                // breaks how they are drawn.
                <>
                  <span lang="my" className="text-[13px] normal-case tracking-normal">
                    မှတ်တမ်း
                  </span>{" "}
                  · a log
                </>
              )}
            </p>
            <h1 className="heading">
              {isFiltered ? filterHeading : "Vlogs & project notes"}
            </h1>
            {!isFiltered && (
              <p className="sub-heading">
                Videos from what I am up to, and write-ups of the things I
                build: what I made, how it works and what I learned.
              </p>
            )}
          </div>
          <SearchForm query={query ?? ""} category={category} kind={kind} sort={activeSort} />
        </div>
      </section>

      <section className="section_container" aria-labelledby="news-list-heading">
        <div className="list-head">
          <h2 id="news-list-heading" className="text-30-bold">
            {listHeading}
          </h2>
          <p className="filter-count">
            {total} {total === 1 ? kindNoun.slice(0, -1) : kindNoun}
          </p>
        </div>

        <KindTabs active={active} />

        <NewsFilters categories={categories ?? []} active={active} />

        {/* The empty state lives outside the <ul>: an empty list is
            meaningless to a screen reader. */}
        {posts.length > 0 ? (
          <>
            <ul className="mt-6 card_grid">
              {posts.map((post: NewsCardType, index: number) => (
                <NewsCard
                  key={post._id}
                  post={post}
                  featured={showLead && index === 0}
                  priority={index === 0}
                />
              ))}
            </ul>
            <Pagination
              hrefFor={(target) => buildFilterHref(active, { page: target })}
              page={page}
              totalPages={totalPages}
            />
          </>
        ) : pastEnd ? (
          <EmptyState
            className="mt-6"
            icon={<SearchX className="size-6" />}
            title="There is no page that far"
            description={`This list has ${totalPages} ${totalPages === 1 ? "page" : "pages"}.`}
            action={
              <Button asChild variant="outline">
                <Link href={buildFilterHref(active)}>Back to the first page</Link>
              </Button>
            }
          />
        ) : (
          <EmptyState
            className="mt-6"
            icon={
              isFiltered ? (
                <SearchX className="size-6" />
              ) : kind === "vlog" ? (
                <Video className="size-6" />
              ) : (
                <FolderGit2 className="size-6" />
              )
            }
            title={isFiltered ? "Nothing found" : "Nothing here yet"}
            description={
              query
                ? `Nothing matches "${query}"${category ? " in this category" : ""}. Check the spelling or try a broader term.`
                : category
                  ? "There is nothing in this category yet."
                  : kind === "vlog"
                    ? "No vlogs have been posted yet."
                    : kind === "project"
                      ? "No projects have been posted yet."
                  : "Nothing has been posted yet. Check back soon."
            }
            action={
              isFiltered || kind ? (
                <Button asChild variant="outline">
                  <Link href="/">{isFiltered ? "Clear filters" : "Show all posts"}</Link>
                </Button>
              ) : undefined
            }
          />
        )}
      </section>
    </>
  );
}
