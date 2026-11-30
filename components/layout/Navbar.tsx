import { getSessionWithRole } from '@/lib/admin'
import { siteConfig } from '@/lib/site'
import { getOwnerLinks } from '@/sanity/lib/fetchers'
import { ArrowUpRight, BadgePlus, FolderGit2, LayoutList, UserRound, Video } from 'lucide-react'
import Link from 'next/link'
import React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import NavLink from './NavLink'
import SignInButton from './SignInButton'
import SignOutButton from './SignOutButton'
import ThemeToggle from './ThemeToggle'

/**
 * Small screens get icon-only controls, `sm` and up get text labels. Every
 * control is at least 40px square so it is comfortable to hit with a thumb —
 * the icons used to be bare 24px glyphs with no padding around them.
 */
const Navbar = async () => {
  const [{ session, isAdmin }, { portfolioUrl }] = await Promise.all([
    getSessionWithRole(),
    getOwnerLinks(),
  ])

  return (
    // Sticky so navigation and the theme toggle stay reachable while reading a
    // long article. The translucent surface + blur keeps it from feeling heavy.
    <header className="sticky top-0 z-50 font-work-sans
                       bg-white/85 supports-[backdrop-filter]:backdrop-blur-md
                       border-b border-border">
      <nav
        aria-label="Main"
        className="max-w-6xl mx-auto h-14 sm:h-16 px-4 sm:px-6 flex justify-between items-center gap-3"
      >
        {/* A span, not an <h1>: the wordmark repeats on every page, and each
            page already has its own <h1>. Two per page breaks the outline. */}
        <Link href="/" className="shrink-0 group" aria-label={`${siteConfig.name} — home`}>
          <span className="text-xl sm:text-2xl font-bold tracking-tight text-black transition-colors group-hover:text-secondary">
            {siteConfig.name}
            {/* The one place the accent colour appears in the chrome. */}
            <span className="text-secondary" aria-hidden="true">.</span>
          </span>
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          {/* The two sections are tabs on the home page as well, so on a
              phone, where space is short, only About is kept up here. */}
          <div className="hidden md:contents">
            <NavLink href="/vlogs" label="Vlogs" icon={<Video className="size-5" />} />
            <NavLink href="/projects" label="Projects" icon={<FolderGit2 className="size-5" />} />
            {/* An ordinary link, not a NavLink: it leaves the site. The arrow
                says so before the click. */}
            {portfolioUrl && (
              <a href={portfolioUrl} target="_blank" rel="noopener noreferrer" className="nav-link">
                Portfolio
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </a>
            )}
          </div>
          <NavLink href="/about" label="About" icon={<UserRound className="size-5" />} />

          {isAdmin && (
            <>
              <NavLink
                href="/posts/new"
                label="New post"
                icon={<BadgePlus className="size-5" />}
              />
              <NavLink
                href="/categories"
                label="Categories"
                icon={<LayoutList className="size-5" />}
              />
            </>
          )}

          <ThemeToggle />

          {session?.user ? (
            <>
              <SignOutButton />

              <Link
                href="/about"
                aria-label="About you"
                className="shrink-0 ml-1 rounded-full"
              >
                <Avatar className="size-10 border border-border transition-transform duration-150 ease-snap hover:scale-105">
                  {/* Empty alt: the link already has an accessible name, so
                      repeating it here would double-announce. */}
                  <AvatarImage src={session.user.image || ''} alt="" />
                  <AvatarFallback className="bg-accent text-black font-bold">
                    {session.user.name?.trim()?.charAt(0)?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
              </Link>
            </>
          ) : (
            <SignInButton />
          )}
        </div>
      </nav>
    </header>
  )
}

export default Navbar
