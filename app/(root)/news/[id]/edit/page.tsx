import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import React from 'react'
import NewsForm from '@/components/news/NewsForm'
import { requireAdmin } from '@/lib/admin'
import { client } from '@/sanity/lib/client'
import { resolveImageUrl } from '@/sanity/lib/image'
import { CATEGORIES_QUERY, NEWS_EDIT_QUERY } from '@/sanity/lib/queries'
import { DEFAULT_POST_KIND } from '@/lib/validation'
import { youtubeThumbnail } from '@/lib/youtube'

// Admin-only screen: keep it out of search results entirely.
export const metadata: Metadata = {
    title: 'Edit story',
    robots: { index: false, follow: false },
}

const EditNewsPage = async ({ params }: { params: Promise<{ id: string }> }) => {
    // Mirrors the gate in `updateNews`; the action enforces it too, since a
    // redirect here is only a UI convenience.
    const session = await requireAdmin()
    if (!session) redirect('/')

    const { id } = await params

    // Always the stored version, never a cached one: editing a stale copy
    // would silently undo whatever changed in between.
    const fresh = client.withConfig({ useCdn: false })
    const [story, categories] = await Promise.all([
        fresh.fetch(NEWS_EDIT_QUERY, { id }, { cache: 'no-store' }),
        fresh.fetch(CATEGORIES_QUERY, {}, { cache: 'no-store' }),
    ])

    if (!story) notFound()

    return (
        <>
            <section className="page-header page-header--compact page-header--narrow">
                <p className="tag">Admin</p>
                <h1 className="heading">Edit story</h1>
                <p className="sub-heading">
                    Changes go live as soon as you save.
                </p>
            </section>
            <NewsForm
                categories={categories}
                story={{
                    _id: story._id,
                    title: story.title ?? '',
                    description: story.description ?? '',
                    pitch: story.pitch ?? '',
                    categoryId: story.categoryId ?? '',
                    imageUrl:
                        resolveImageUrl(story.image, { width: 240, height: 150 }) ??
                        youtubeThumbnail(story.youtubeUrl),
                    kind: story.kind === 'vlog' ? 'vlog' : DEFAULT_POST_KIND,
                    youtubeUrl: story.youtubeUrl ?? '',
                    techStack: (story.techStack ?? []).join(', '),
                    demoUrl: story.demoUrl ?? '',
                    repoUrl: story.repoUrl ?? '',
                }}
            />
        </>
    )
}

export default EditNewsPage
