import { NewsCardSkeleton } from "@/components/news/NewsCard";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Streamed instantly while the route's data resolves, so navigation feels
 * immediate instead of hanging on a blank screen. Same shape as the home page:
 * header with search, list heading, filters, then cards.
 */
export default function Loading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading stories…</span>

      <section className="page-header">
        <div className="masthead">
          <div className="min-w-0 flex-1">
            <Skeleton className="h-3 w-20 rounded-full" />
            <Skeleton className="mt-4 h-9 sm:h-11 w-full max-w-md rounded-lg" />
            <Skeleton className="mt-4 h-5 w-full max-w-lg rounded-lg" />
          </div>
          <Skeleton className="h-14 w-full max-w-xl rounded-full lg:w-96 lg:shrink-0" />
        </div>
      </section>

      <section className="section_container">
        <div className="list-head">
          <Skeleton className="h-8 w-40 rounded-lg" />
          <Skeleton className="h-4 w-16 rounded-full" />
        </div>

        {/* Matches the filter bar so the layout doesn't shift when it arrives. */}
        <div className="filter-bar">
          <div className="flex gap-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-10 w-20 rounded-full" />
            ))}
          </div>
          <Skeleton className="h-11 w-44 rounded-full" />
        </div>

        <ul className="mt-6 card_grid">
          <NewsCardSkeleton count={6} />
        </ul>
      </section>
    </div>
  );
}
