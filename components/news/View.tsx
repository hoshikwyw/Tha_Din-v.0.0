import React from 'react'
import { Eye } from 'lucide-react'
import { formatCount } from '@/lib/utils'
import { client } from '@/sanity/lib/client'
import { NEWS_VIEWS_QUERY } from '@/sanity/lib/queries'
import { writeClient } from '@/sanity/lib/write-client'
import { after } from 'next/server'

/**
 * View count, rendered inline in the article byline.
 *
 * It used to be a pill fixed to the bottom-right corner with a permanently
 * pulsing dot. That covered body text on phones, sat on top of the footer, and
 * animated forever for no informational reason — a number in the byline, next
 * to the date, is where a reader expects it.
 */
const View = async ({ id }: { id: string }) => {
    // View counts must never be served from cache, or every reader sees the
    // same stale number and the increment below compounds the staleness.
    const result = await client
        .withConfig({ useCdn: false })
        .fetch(NEWS_VIEWS_QUERY, { id }, { cache: 'no-store' })

    const totalViews = result?.views ?? 0

    after(async () => {
        try {
            // `inc` is applied atomically by Sanity. The previous version read
            // the count and wrote back `totalViews + 1`, so two readers loading
            // the page at once both wrote the same value and one view was lost.
            await writeClient
                .patch(id)
                .setIfMissing({ views: 0 })
                .inc({ views: 1 })
                .commit()
        } catch (error) {
            // A failed counter update must not surface as a page error.
            console.error('[View] failed to increment view count', error)
        }
    })

    return (
        <span className="inline-flex items-center gap-1.5">
            <Eye className="size-4" aria-hidden="true" />
            {formatCount(totalViews)} {totalViews === 1 ? 'view' : 'views'}
        </span>
    )
}

export default View
