import { signOut } from '@/auth'
import { getSessionWithRole } from '@/lib/admin'
import { BadgePlus, LayoutList, LogOut } from 'lucide-react'
import Link from 'next/link'
import React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import NavLink from './NavLink'
import SignInButton from './SignInButton'
import ThemeToggle from './ThemeToggle'

/**
 * Small screens get icon-only controls, `sm` and up get text labels. Every
 * control is at least 40px square so it is comfortable to hit with a thumb —
 * the icons used to be bare 24px glyphs with no padding around them.
 */
const Navbar = async () => {
  const { session, isAdmin } = await getSessionWithRole()

  return (
    // Sticky so navigation and the theme toggle stay reachable while reading a
    // long article. The translucent surface + blur keeps it from feeling heavy.
    <header className="sticky top-0 z-50 font-work-sans
                       bg-white/85 supports-[backdrop-filter]:backdrop-blur-md
                       border-b border-border">
      <nav
        aria-label="Main"
        className="max-w-7xl mx-auto h-16 px-4 sm:px-6 flex justify-between items-center gap-3"
      >
        {/* A span, not an <h1>: the wordmark repeats on every page, and each
            page already has its own <h1>. Two per page breaks the outline. */}
        <Link href="/" className="shrink-0 group" aria-label="Tha Din — home">
          <span className="text-xl sm:text-2xl font-bold tracking-tight text-black transition-colors group-hover:text-secondary">
            Tha Din
          </span>
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          {isAdmin && (
            <>
              <NavLink
                href="/news/create"
                label="Create"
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
              <form
                action={async () => {
                  'use server'
                  await signOut({ redirectTo: '/' })
                }}
              >
                <button type="submit" className="nav-link hover:!text-destructive">
                  <LogOut className="size-5 sm:hidden" aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">Log out</span>
                </button>
              </form>

              <Link
                href={`/user/${session.id}`}
                aria-label="Your profile"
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
