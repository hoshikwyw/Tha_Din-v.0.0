import type { Metadata } from 'next'
import ImageWithFallback from '@/components/shared/ImageWithFallback'
import { NewsCardSkeleton } from '@/components/news/NewsCard'
import UserNews from '@/components/news/UserNews'
import { getSessionWithRole } from '@/lib/admin'
import { parsePage } from '@/lib/news-filters'
import { absoluteUrl, siteConfig } from '@/lib/site'
import { getAuthorById } from '@/sanity/lib/fetchers'
import { notFound } from 'next/navigation'
import React, { Suspense } from 'react'

type ProfileProps = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ page?: string }>
}

export async function generateMetadata({
  params,
  searchParams,
}: ProfileProps): Promise<Metadata> {
  const { id } = await params
  const page = parsePage((await searchParams).page)
  // Each page of an author's stories is its own URL for search engines.
  const profilePath = page > 1 ? `/user/${id}?page=${page}` : `/user/${id}`
  const user = await getAuthorById(id)

  if (!user) {
    return { title: 'Author not found', robots: { index: false, follow: false } }
  }

  const name = user.name ?? user.username ?? 'Author'
  const description = user.bio || `Stories written by ${name} on ${siteConfig.name}.`

  return {
    title: page > 1 ? `${name} — page ${page}` : name,
    description,
    alternates: { canonical: absoluteUrl(profilePath) },
    openGraph: {
      type: 'profile',
      title: name,
      description,
      url: absoluteUrl(`/user/${id}`),
      siteName: siteConfig.name,
      images: user.image ? [user.image] : undefined,
    },
  }
}

const UserProfilePage = async ({ params, searchParams }: ProfileProps) => {
  const id = (await params).id
  const page = parsePage((await searchParams).page)

  const [{ session, isAdmin }, user] = await Promise.all([
    getSessionWithRole(),
    getAuthorById(id),
  ])
  if(!user) return notFound()

  const isOwner = session?.id === id
  const displayName = user.name ?? user.username ?? 'Author'

  return (
    <section className="profile_container">
      {/* Sticky from `lg` up, so the author stays in view while their
          stories scroll past. */}
      <aside className="profile_card" aria-label="Author profile">
        <ImageWithFallback
          src={user.image}
          alt=""
          width={96}
          height={96}
          className="profile_image size-24"
          priority
        />

        <div className="profile_title">
          <h1 className="text-24-black line-clamp-2">{displayName}</h1>
        </div>

        {/* GitHub accounts created without a public login leave this empty;
            a lone "@" looked like a rendering bug. */}
        {user.username && (
          <p className="eyebrow text-black-100">@{user.username}</p>
        )}

        {user.bio && <p className="mt-4 text-14-normal">{user.bio}</p>}
      </aside>

      <div className="flex-1 flex flex-col gap-6 min-w-0">
        <h2 className="text-30-bold">
          {isOwner ? 'Your stories' : `Stories by ${displayName}`}
        </h2>
        {/* Keyed by page so the skeleton shows again when moving between
            pages, instead of the old page sitting there until the new one
            arrives. */}
        <Suspense
          key={page}
          fallback={
            <ul className="card_grid-sm">
              <NewsCardSkeleton count={4} />
            </ul>
          }
        >
          <UserNews id={id} page={page} isOwner={isOwner} canCreate={isOwner && isAdmin} />
        </Suspense>
      </div>
    </section>
  )
}

export default UserProfilePage
