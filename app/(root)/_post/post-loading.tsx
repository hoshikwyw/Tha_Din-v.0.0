import { Skeleton } from "@/components/ui/skeleton";

/**
 * Mirrors the article's single reading column: back link, eyebrow, headline,
 * standfirst, byline, 16:9 picture, then body copy. Matching the real shape
 * keeps the page from jumping when content arrives.
 */
export default function Loading() {
  return (
    <div className="article" role="status" aria-live="polite">
      <span className="sr-only">Loading article…</span>

      <Skeleton className="h-4 w-20 mb-7" />
      <Skeleton className="h-3 w-24 rounded-full" />
      <Skeleton className="mt-4 h-9 sm:h-11 w-full" />
      <Skeleton className="mt-3 h-9 sm:h-11 w-3/4" />
      <Skeleton className="mt-5 h-5 w-full max-w-xl" />

      <div className="article-byline">
        <div className="flex items-center gap-2.5">
          <Skeleton className="size-9 rounded-full" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Skeleton className="h-4 w-48 max-w-full" />
      </div>

      <div className="article-hero">
        <Skeleton className="w-full aspect-[16/9] rounded-none" />
      </div>

      <div className="article-body space-y-4">
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-5/6" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-2/3" />
      </div>
    </div>
  );
}
