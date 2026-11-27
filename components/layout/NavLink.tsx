"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Navbar link that knows whether it is the current section.
 *
 * Small screens show the icon in a 40px round target, `sm` and up show the
 * text. The label is always in the DOM (visually hidden on mobile) so the link
 * has one accessible name at every width — no `aria-label` to keep in sync.
 */
const NavLink = ({
  href,
  label,
  icon,
}: {
  href: string;
  label: string;
  icon: ReactNode;
}) => {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className="nav-link"
    >
      <span className="sm:hidden" aria-hidden="true">
        {icon}
      </span>
      <span className="sr-only sm:not-sr-only">{label}</span>
    </Link>
  );
};

export default NavLink;
