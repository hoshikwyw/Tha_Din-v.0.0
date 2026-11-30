import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import LinkPending from "@/components/shared/LinkPending";
import { buildFilterHref, type ActiveFilters } from "@/lib/news-filters";

/**
 * Which page numbers to show: always the first and last, the current page and
 * its neighbours, with a gap marker where pages are skipped. Seven pages or
 * fewer are simply listed in full.
 */
const pageItems = (current: number, total: number): (number | "gap")[] => {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);

  const wanted = new Set([1, total, current - 1, current, current + 1]);
  const pages = [...wanted].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);

  const items: (number | "gap")[] = [];
  pages.forEach((page, index) => {
    if (index > 0 && page - pages[index - 1] > 1) items.push("gap");
    items.push(page);
  });
  return items;
};

/**
 * Page links for the news list. Plain links, like the filters: the page is
 * URL state, so it stays shareable and works without client JavaScript.
 */
const Pagination = ({
  active,
  page,
  totalPages,
}: {
  active: ActiveFilters;
  page: number;
  totalPages: number;
}) => {
  if (totalPages <= 1) return null;

  const hrefFor = (target: number) => buildFilterHref(active, { page: target });

  return (
    <nav aria-label="Pages" className="pagination">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} rel="prev" className="pagination_step">
          <ChevronLeft className="size-4" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Previous</span>
          <LinkPending />
        </Link>
      ) : (
        <span className="pagination_step pagination_step--disabled" aria-hidden="true">
          <ChevronLeft className="size-4" />
          <span className="sr-only sm:not-sr-only">Previous</span>
        </span>
      )}

      <ul className="pagination_pages">
        {pageItems(page, totalPages).map((item, index) =>
          item === "gap" ? (
            <li key={`gap-${index}`} className="pagination_gap" aria-hidden="true">
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                href={hrefFor(item)}
                aria-label={`Page ${item}`}
                aria-current={item === page ? "page" : undefined}
                className="pagination_page"
              >
                {item}
              </Link>
            </li>
          ),
        )}
      </ul>

      {/* On a phone the numbered list is hidden; this says where you are. */}
      <p className="pagination_status">
        Page {page} of {totalPages}
      </p>

      {page < totalPages ? (
        <Link href={hrefFor(page + 1)} rel="next" className="pagination_step">
          <span className="sr-only sm:not-sr-only">Next</span>
          <ChevronRight className="size-4" aria-hidden="true" />
          <LinkPending />
        </Link>
      ) : (
        <span className="pagination_step pagination_step--disabled" aria-hidden="true">
          <span className="sr-only sm:not-sr-only">Next</span>
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
};

export default Pagination;
