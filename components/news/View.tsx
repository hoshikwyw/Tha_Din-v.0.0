import React from 'react'
import { Eye } from 'lucide-react'
import { formatCount } from '@/lib/utils'
import { client } from '@/sanity/lib/client'
import { NEWS_VIEWS_QUERY } from '@/sanity/lib/queries'
import { writeClient } from '@/sanity/lib/write-client'
import { after } from 'next/server'
import { headers } from 'next/headers'

/**
 * Crawlers, link-preview fetchers and monitoring tools. They load the page
 * like a reader does, so without this every Google crawl and every link pasted
 * into a chat app counted as a view — a story nobody had read could show
 * thousands.
 */
const BOT_PATTERN =
    /bot|crawl|spider|slurp|preview|fetch|monitor|lighthouse|headless|facebookexternalhit|whatsapp|telegram|discord|slack|embedly|curl|wget|python|axios|node|go-http|okhttp|vercel/i

/** A request that should not add to the view count. */
const isAutomated = (requestHeaders: Headers) => {
    const userAgent = requestHeaders.get('user-agent') ?? ''
    // No user agent at all is never a browser.
    if (!userAgent || BOT_PATTERN.test(userAgent)) return true
    // Next.js prefetching a link the reader has not clicked yet.
    if (requestHeaders.get('next-router-prefetch') || requestHeaders.get('purpose') === 'prefetch') return true
    return false
}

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

    // The count is still shown to everyone; only the increment is skipped.
    const countThisView = !isAutomated(await headers())

    after(async () => {
        if (!countThisView) return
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
