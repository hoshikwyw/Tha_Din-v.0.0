import Link from "next/link";

import { siteConfig } from "@/lib/site";
import { supportLabel } from "@/lib/support";
import { getOwnerLinks } from "@/sanity/lib/fetchers";

const FOOTER_LINKS = [
  { href: "/?kind=vlog", label: "Vlogs" },
  { href: "/?kind=project", label: "Projects" },
  { href: "/about", label: "About" },
  { href: "/feed.xml", label: "RSS" },
  // A plain anchor to the top of the page; long articles end a long way down.
  { href: "#top", label: "Back to top" },
] as const;

/**
 * Site footer. The pages used to simply stop after the last card, which reads
 * as "still loading" on a short list. This gives every page a clear end and a
 * second route back to the main lists.
 */
const Footer = async () => {
  const { portfolioUrl, supportUrl, supportQrUrl } = await getOwnerLinks();

  return (
  <footer className="mt-auto border-t border-border bg-white">
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
      <div className="max-w-sm">
        <p className="text-lg font-bold tracking-tight text-black">
          {siteConfig.name}
          <span className="text-secondary" aria-hidden="true">.</span>
        </p>
        <p className="mt-2 text-sm leading-relaxed text-black-100">
          {siteConfig.description}
        </p>
      </div>

      <nav aria-label="Footer">
        <ul className="-ml-3 flex flex-wrap gap-x-2 sm:ml-0">
          {FOOTER_LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="nav-link !px-3">
                {link.label}
              </Link>
            </li>
          ))}
          {/* Both leave the site, so they open in a new tab. Each appears
              only once its link has been set in the Studio. */}
          {portfolioUrl && (
            <li>
              <a href={portfolioUrl} target="_blank" rel="noopener noreferrer" className="nav-link !px-3">
                Portfolio
              </a>
            </li>
          )}
          {supportUrl ? (
            <li>
              <a href={supportUrl} target="_blank" rel="noopener noreferrer sponsored" className="nav-link !px-3">
                {supportLabel(supportUrl)}
              </a>
            </li>
          ) : (
            // With only a QR code there is nowhere to send people off to, so
            // the link goes to the code on the About page.
            supportQrUrl && (
              <li>
                <Link href="/about#support" className="nav-link !px-3">
                  Buy me a coffee
                </Link>
              </li>
            )
          )}
        </ul>
      </nav>
    </div>

    <div className="border-t border-border">
      <p className="max-w-6xl mx-auto px-4 sm:px-6 py-5 text-[13px] text-black-100">
        &copy; {new Date().getFullYear()} {siteConfig.name}
      </p>
    </div>
  </footer>
  );
};

export default Footer;
