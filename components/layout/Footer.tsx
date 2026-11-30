import Link from "next/link";
import { ArrowUp, ArrowUpRight } from "lucide-react";

import { auth } from "@/auth";
import SignInButton from "@/components/layout/SignInButton";
import { siteConfig } from "@/lib/site";
import { supportLabel } from "@/lib/support";
import { getOwnerLinks } from "@/sanity/lib/fetchers";

/**
 * Site footer: who this is, the sections of the site, and the places it links
 * out to. Links are in two labelled groups so they stay readable on a phone,
 * where a single row of six used to wrap one link onto a line of its own.
 */
const Footer = async () => {
  const [{ portfolioUrl, supportUrl, supportQrUrl }, session] = await Promise.all([
    getOwnerLinks(),
    auth(),
  ]);

  return (
    <footer className="mt-auto border-t border-border bg-white">
      <div className="footer-grid">
        <div className="max-w-sm">
          <p className="text-lg font-bold tracking-tight text-black">
            {siteConfig.name}
            <span className="text-secondary" aria-hidden="true">.</span>
          </p>
          <p className="mt-2 text-sm leading-relaxed text-black-100">
            {siteConfig.description}
          </p>
        </div>

        <nav aria-labelledby="footer-explore">
          <p id="footer-explore" className="footer-heading">
            Explore
          </p>
          <ul className="footer-list">
            <li><Link href="/?kind=vlog" className="footer-link">Vlogs</Link></li>
            <li><Link href="/?kind=project" className="footer-link">Projects</Link></li>
            <li><Link href="/about" className="footer-link">About</Link></li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-elsewhere">
          <p id="footer-elsewhere" className="footer-heading">
            Elsewhere
          </p>
          <ul className="footer-list">
            {/* Links that leave the site open in a new tab, and say so. Each
                appears only once it has been set. */}
            {portfolioUrl && (
              <li>
                <a href={portfolioUrl} target="_blank" rel="noopener noreferrer" className="footer-link">
                  Portfolio
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
              </li>
            )}
            {supportUrl ? (
              <li>
                <a href={supportUrl} target="_blank" rel="noopener noreferrer sponsored" className="footer-link">
                  {supportLabel(supportUrl)}
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
              </li>
            ) : (
              // With only a QR code there is nowhere to send people off to,
              // so the link goes to the code on the About page.
              supportQrUrl && (
                <li>
                  <Link href="/about#support" className="footer-link">
                    Buy me a coffee
                  </Link>
                </li>
              )
            )}
            <li>
              <a href="/feed.xml" className="footer-link">
                RSS feed
              </a>
            </li>
          </ul>
        </nav>
      </div>

      <div className="border-t border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[13px] text-black-100">
          <p>
            &copy; {new Date().getFullYear()} {siteConfig.name}
          </p>
          <div className="flex items-center gap-5">
            {/* Only the owner ever signs in, so it waits down here. */}
            {!session?.user && <SignInButton />}
            <a href="#top" className="footer-link inline-flex items-center gap-1">
              Back to top
              <ArrowUp className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
