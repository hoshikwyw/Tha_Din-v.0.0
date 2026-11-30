import { NewsCardSkeleton } from "@/components/news/NewsCard";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors the profile page: header with avatar and name, then the stories. */
export default function Loading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading profile…</span>

      <section className="page-header">
        <div className="profile-head">
          <Skeleton className="size-16 sm:size-24 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1">
            <Skeleton className="h-3 w-24 rounded-full" />
            <Skeleton className="mt-3 h-9 sm:h-11 w-full max-w-xs" />
            <Skeleton className="mt-3 h-5 w-full max-w-md" />
          </div>
        </div>
      </section>

      <section className="section_container">
        <Skeleton className="h-8 w-32 mb-6" />
        <ul className="card_grid">
          <NewsCardSkeleton count={3} />
        </ul>
      </section>
    </div>
  );
}
