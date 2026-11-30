import { NewsCardSkeleton } from "@/components/news/NewsCard";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors the About page: header with avatar and name, text, then cards. */
export default function Loading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>

      <section className="page-header">
        <div className="profile-head">
          <Skeleton className="size-16 sm:size-24 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1">
            <Skeleton className="h-3 w-16 rounded-full" />
            <Skeleton className="mt-3 h-9 sm:h-11 w-full max-w-xs" />
            <Skeleton className="mt-3 h-5 w-full max-w-md" />
          </div>
        </div>
      </section>

      <section className="section_container space-y-4">
        <Skeleton className="h-5 w-full max-w-2xl" />
        <Skeleton className="h-5 w-full max-w-xl" />
        <Skeleton className="h-5 w-2/3 max-w-lg" />
      </section>

      <section className="section_container">
        <ul className="card_grid">
          <NewsCardSkeleton count={3} />
        </ul>
      </section>
    </div>
  );
}
