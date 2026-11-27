import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import NewsCard, { NewsCardType } from "@/components/news/NewsCard";
import NewsFilters, { type FilterCategory } from "@/components/news/NewsFilters";
import SearchForm from "@/components/news/SearchForm";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { absoluteUrl, siteConfig } from "@/lib/site";
import {
  buildFilterHref,
  DEFAULT_SORT,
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
  sort?: string;
};

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<HomeSearchParams>;
}): Promise<Metadata> {
  const { query, category, sort } = await searchParams;
  const activeSort = parseSort(sort);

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
    { category, sort: DEFAULT_SORT },
    { sort: DEFAULT_SORT },
  );

  if (category) {
    return {
      title: `${category.replace(/-/g, " ")} news`,
      description: `The latest ${category.replace(/-/g, " ")} stories on ${siteConfig.name}.`,
      alternates: { canonical: absoluteUrl(canonicalPath) },
      robots: { index: activeSort === DEFAULT_SORT, follow: true },
    };
  }

  return {
    // `absolute` bypasses the root layout's `%s | Tha Din` template, which
    // would otherwise render "Tha Din — Curated News Highlights | Tha Din".
    title: { absolute: siteConfig.title },
    description: siteConfig.description,
    alternates: { canonical: absoluteUrl("/") },
    robots: { index: activeSort === DEFAULT_SORT, follow: true },
  };
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<HomeSearchParams>;
}) {
  const { query, category, sort } = await searchParams;
  const activeSort = parseSort(sort);

  const active: ActiveFilters = { query, category, sort: activeSort };

  const [{ data: posts }, categories] = await Promise.all([
    sanityFetch({
      // Two literal queries instead of one parameterised `order()`, so
      // `sanity typegen` can still derive result types. See sanity/lib/queries.ts.
      query: activeSort === "popular" ? NEWS_POPULAR_QUERY : NEWS_LATEST_QUERY,
      params: {
        search: toSearchPattern(query),
        // `null` rather than `undefined`: the GROQ filter tests `defined($category)`,
        // and an absent param would be a missing-parameter error.
        category: category || null,
      },
    }),
    client.fetch<FilterCategory[]>(CATEGORIES_QUERY, {}, contentCache),
  ]);

  const activeCategory = categories?.find(
    (item) => item.slug?.current === category,
  );

  const isFiltered = Boolean(query || category);

  // Shown as the page <h1> while a search or category is active, so the
  // reader sees what they are looking at without scrolling past a hero.
  const filterHeading = query
    ? `Search results for "${query}"`
    : `${activeCategory?.title ?? category?.replace(/-/g, " ") ?? ""} news`;

  const listHeading = activeSort === "popular" ? "Most read" : "Latest stories";

  // The lead-story layout needs a grid underneath it to read as a feature;
  // with one or two results it would just be an oversized card. Search results
  // stay a uniform grid — relevance has no "lead".
  const showLead = !query && (posts?.length ?? 0) > 2;

  return (
    <>
      {isFiltered ? (
        <section className="page-header page-header--compact">
          <p className="tag">{query ? "Search" : "Category"}</p>
          <h1 className="heading">{filterHeading}</h1>
          <SearchForm query={query ?? ""} category={category} sort={activeSort} />
        </section>
      ) : (
        <section className="page-header">
          <p className="tag">{siteConfig.name}</p>
          <h1 className="heading">Curated news highlights</h1>
          {/* Was a 60-word paragraph that pushed the first story below the
              fold on every screen size. One line says the same thing. */}
          <p className="sub-heading">
            Stories that spark curiosity and innovation, across technology,
            healthcare and industry.
          </p>
          <SearchForm query="" category={category} sort={activeSort} />
        </section>
      )}

      <section className="section_container" aria-labelledby="news-list-heading">
        <h2 id="news-list-heading" className="text-30-bold">
          {listHeading}
        </h2>

        <NewsFilters
          categories={categories ?? []}
          active={active}
          total={posts?.length ?? 0}
        />

        {/* The empty state lives outside the <ul>: an empty list is
            meaningless to a screen reader. */}
        {posts?.length > 0 ? (
          <ul className="mt-7 card_grid">
            {posts.map((post: NewsCardType, index: number) => (
              <NewsCard
                key={post?._id}
                post={post}
                featured={showLead && index === 0}
                priority={index === 0}
              />
            ))}
          </ul>
        ) : (
          <EmptyState
            className="mt-7"
            icon={<SearchX className="size-6" />}
            title="No stories found"
            description={
              query
                ? `Nothing matches "${query}"${category ? " in this category" : ""}. Check the spelling or try a broader term.`
                : category
                  ? "There are no stories in this category yet."
                  : "No stories have been published yet. Check back soon."
            }
            action={
              isFiltered ? (
                <Button asChild variant="outline">
                  <Link href="/">Clear filters</Link>
                </Button>
              ) : undefined
            }
          />
        )}
      </section>
    </>
  );
}
