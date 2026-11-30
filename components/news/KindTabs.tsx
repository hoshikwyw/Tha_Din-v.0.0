import Link from "next/link";
import { FolderGit2, LayoutGrid, Video } from "lucide-react";

import LinkPending from "@/components/shared/LinkPending";
import { cn } from "@/lib/utils";
import { buildFilterHref, KIND_OPTIONS, type ActiveFilters } from "@/lib/news-filters";

const ICONS = { all: LayoutGrid, vlog: Video, project: FolderGit2 } as const;

/**
 * All / Vlogs / Projects. The first choice a visitor makes, so it sits beside
 * the list heading, above the finer category and sort controls.
 */
const KindTabs = ({ active }: { active: ActiveFilters }) => (
  <nav aria-label="Kind of post" className="kind-tabs">
    {KIND_OPTIONS.map((option) => {
      const Icon = ICONS[option.value ?? "all"];
      const isActive = (active.kind ?? null) === option.value;

      return (
        <Link
          key={option.label}
          href={buildFilterHref(active, { kind: option.value })}
          scroll={false}
          aria-current={isActive ? "true" : undefined}
          className={cn("kind-tab", isActive && "kind-tab--active")}
        >
          <Icon className="size-4 shrink-0" aria-hidden="true" />
          {option.label}
          <LinkPending />
        </Link>
      );
    })}
  </nav>
);

export default KindTabs;
