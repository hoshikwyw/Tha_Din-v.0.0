import Link from 'next/link'
import { Newspaper, SearchX } from 'lucide-react'
import React from 'react'
import EmptyState from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { PAGE_SIZE } from '@/lib/news-filters'
import { NEW_POST_HREF } from '@/lib/posts'
import { client, contentCache } from '@/sanity/lib/client'
import { NEWS_BY_AUTHOR_QUERY } from '@/sanity/lib/queries'
import NewsCard, { NewsCardType } from './NewsCard'
import Pagination from './Pagination'

type UserNewsProps = {
    id: string
    /** 1-based page number, already validated by the caller. */
    page?: number
    /** The signed-in user is looking at their own profile. */
    isOwner?: boolean
    /** Owner who is also allowed to publish — gets a "write" shortcut. */
    canCreate?: boolean
}

/**
 * An author's stories, a page at a time.
 *
 * It renders its own list rather than bare <li>s for the parent's <ul>, so
 * the page links and the empty states can sit beside the list instead of
 * having to be squeezed inside it.
 */
const UserNews = async ({ id, page = 1, isOwner = false, canCreate = false }: UserNewsProps) => {
    const start = (page - 1) * PAGE_SIZE
    const { total, items } = await client.fetch(
        NEWS_BY_AUTHOR_QUERY,
        { id, start, end: start + PAGE_SIZE },
        contentCache,
    )

    const profileHref = (target: number) =>
        target > 1 ? `/user/${id}?page=${target}` : `/user/${id}`

    if (total === 0) {
        return (
            <EmptyState
                icon={<Newspaper className="size-6" />}
                title="Nothing posted yet"
                description={
                    isOwner
                        ? "Vlogs and projects you publish will appear here."
                        : "This author hasn't published anything yet."
                }
                action={
                    canCreate ? (
                        <Button asChild>
                            <Link href={NEW_POST_HREF}>New post</Link>
                        </Button>
                    ) : undefined
                }
            />
        )
    }

    const totalPages = Math.ceil(total / PAGE_SIZE)

    // A page number past the end: an old link or a hand-edited URL.
    if (items.length === 0) {
        return (
            <EmptyState
                icon={<SearchX className="size-6" />}
                title="There is no page that far"
                description={`This list has ${totalPages} ${totalPages === 1 ? "page" : "pages"}.`}
                action={
                    <Button asChild variant="outline">
                        <Link href={profileHref(1)}>Back to the first page</Link>
                    </Button>
                }
            />
        )
    }

    return (
        <>
            <ul className="card_grid">
                {items.map((post: NewsCardType) => (
                    <NewsCard key={post._id} post={post} />
                ))}
            </ul>
            <Pagination hrefFor={profileHref} page={page} totalPages={totalPages} />
        </>
    )
}

export default UserNews
