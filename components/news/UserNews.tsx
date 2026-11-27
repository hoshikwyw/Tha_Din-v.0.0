import Link from 'next/link'
import { Newspaper } from 'lucide-react'
import React from 'react'
import EmptyState from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { client, contentCache } from '@/sanity/lib/client'
import { NEWS_BY_AUTHOR_QUERY } from '@/sanity/lib/queries'
import NewsCard, { NewsCardType } from './NewsCard'

type UserNewsProps = {
    id: string
    /** The signed-in user is looking at their own profile. */
    isOwner?: boolean
    /** Owner who is also allowed to publish — gets a "write" shortcut. */
    canCreate?: boolean
}

const UserNews = async ({ id, isOwner = false, canCreate = false }: UserNewsProps) => {
    const news = await client.fetch(NEWS_BY_AUTHOR_QUERY, { id }, contentCache)

    if (news.length === 0) {
        return (
            // Rendered into the parent's <ul>, so the empty state has to be an <li>.
            <li className="col-span-full list-none">
                <EmptyState
                    icon={<Newspaper className="size-6" />}
                    title="No stories yet"
                    description={
                        isOwner
                            ? "Stories you publish will appear here."
                            : "This author hasn't published anything yet."
                    }
                    action={
                        canCreate ? (
                            <Button asChild>
                                <Link href="/news/create">Write a story</Link>
                            </Button>
                        ) : undefined
                    }
                />
            </li>
        )
    }

    return (
        <>
            {news.map((post: NewsCardType) => (
                <NewsCard key={post._id} post={post} />
            ))}
        </>
    )
}

export default UserNews
