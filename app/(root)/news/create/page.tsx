import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import React from 'react'
import NewsForm from '@/components/news/NewsForm'
import { Button } from '@/components/ui/button'
import { requireAdmin } from '@/lib/admin'
import { client } from '@/sanity/lib/client'
import { CATEGORIES_QUERY } from '@/sanity/lib/queries'

// Admin-only screen: keep it out of search results entirely.
export const metadata: Metadata = {
    title: 'Create News',
    robots: { index: false, follow: false },
}

const CreateNewsPage = async () => {
    // Publishing is admin-only. This mirrors the gate in `createNews`; the
    // action enforces it too, since a redirect here is only a UI convenience.
    const session = await requireAdmin()
    if (!session) redirect('/')

    // Must include a category created seconds ago on the /categories screen.
    const categories = await client
        .withConfig({ useCdn: false })
        .fetch(CATEGORIES_QUERY, {}, { cache: 'no-store' })

  return (
    <>
        <section className="page-header page-header--compact page-header--narrow">
            <p className="tag">Admin</p>
            <h1 className="heading">Write a story</h1>
            <p className="sub-heading">
                It is published as soon as you submit, so give it a final read first.
            </p>
        </section>
        {categories.length === 0 && (
            // A story cannot be saved without a category, so say so before
            // the form rather than after a failed submit.
            <div className="form-notice" role="status">
                <p>
                    <strong className="font-semibold text-black">No categories exist yet.</strong>{" "}
                    Every story needs one.
                </p>
                <Button asChild variant="outline" size="sm" className="shrink-0">
                    <Link href="/categories">Create a category</Link>
                </Button>
            </div>
        )}
        <NewsForm categories={categories} />
    </>
  )
}

export default CreateNewsPage
