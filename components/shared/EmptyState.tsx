import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Empty result block: icon, what happened, and a way forward.
 *
 * Replaces the bare "No stories match these filters." line, which gave no
 * hint about why the list was empty or how to get back to one that isn't.
 */
const EmptyState = ({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) => (
  <div className={cn("empty-state", className)}>
    {icon && (
      <span className="empty-state_icon" aria-hidden="true">
        {icon}
      </span>
    )}
    <p className="text-lg font-bold tracking-tight text-black">{title}</p>
    {description && (
      <p className="mt-1.5 max-w-md text-[15px] leading-relaxed text-black-100">
        {description}
      </p>
    )}
    {action && <div className="mt-6">{action}</div>}
  </div>
);

export default EmptyState;
