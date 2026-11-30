"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";

type NavLinkProps = {
  href: string;
  label: string;
  icon: ReactNode;
  /**
   * For the Vlogs and Projects links. /vlogs redirects to the home feed with
   * ?kind=vlog, so being "in" that section means either address.
   */
  kind?: "vlog" | "project";
};

const NavLinkView = ({
  href,
  label,
  icon,
  isActive,
}: Omit<NavLinkProps, "kind"> & { isActive: boolean }) => (
  <Link href={href} aria-current={isActive ? "page" : undefined} className="nav-link">
    <span className="sm:hidden" aria-hidden="true">
      {icon}
    </span>
    <span className="sr-only sm:not-sr-only">{label}</span>
  </Link>
);

const NavLinkWithKind = (props: NavLinkProps) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isActive =
    pathname === props.href ||
    pathname.startsWith(`${props.href}/`) ||
    (pathname === "/" && searchParams.get("kind") === props.kind);

  return <NavLinkView {...props} isActive={isActive} />;
};

const NavLinkPathOnly = (props: NavLinkProps) => {
  const pathname = usePathname();
  const isActive = pathname === props.href || pathname.startsWith(`${props.href}/`);
  return <NavLinkView {...props} isActive={isActive} />;
};

/**
 * Navbar link that knows whether it is the current section.
 *
 * Small screens show the icon in a 40px round target, `sm` and up show the
 * text. The label is always in the DOM (visually hidden on mobile) so the link
 * has one accessible name at every width — no `aria-label` to keep in sync.
 */
const NavLink = (props: NavLinkProps) => {
  if (!props.kind) return <NavLinkPathOnly {...props} />;

  // Reading the query string needs a Suspense boundary, or it would force
  // every page that renders the navbar to be fully client-rendered.
  return (
    <Suspense fallback={<NavLinkPathOnly {...props} />}>
      <NavLinkWithKind {...props} />
    </Suspense>
  );
};

export default NavLink;
