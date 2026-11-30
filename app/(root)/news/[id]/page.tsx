import type { Metadata } from "next";
import { formatDate } from "@/lib/utils";
import { absoluteUrl, siteConfig } from "@/lib/site";
import { client, contentCache } from "@/sanity/lib/client";
import { getNewsById } from "@/sanity/lib/fetchers";
import { PLAYLIST_BY_SLUG_QUERY } from "@/sanity/lib/queries";
import { resolveCategorySlug, resolveCategoryTitle } from "@/sanity/lib/category";
import { resolveImageUrl } from "@/sanity/lib/image";
import ImageWithFallback from "@/components/shared/ImageWithFallback";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import React, { Suspense } from "react";
import markdownit from "markdown-it";
import sanitizeHtml from "sanitize-html";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import View from "@/components/news/View";
import StoryAdminActions from "@/components/news/StoryAdminActions";
import NewsCard, { NewsCardType } from "@/components/news/NewsCard";

const md = markdownit();

/**
 * What survives from the story's markdown once it is rendered to HTML.
 *
 * The defaults drop <img> entirely, so pictures written into a story never
 * appeared. They are allowed now, on these terms:
 *  - https only. No `data:` (can smuggle in huge or scriptable payloads) and
 *    no `http:` (blocked as mixed content on an https page anyway).
 *  - only `src`, `alt` and `title` are kept from what the author wrote.
 *  - lazy-loaded, and fetched without a Referer header, so the site hosting an
 *    image does not learn which article a reader was on.
 * A reader's browser still contacts that other site to fetch the picture —
 * that is inherent to showing an image hosted elsewhere.
 */
const ARTICLE_HTML: sanitizeHtml.IOptions = {
  allowedTags: [...sanitizeHtml.defaults.allowedTags, "img"],
  allowedAttributes: {
    ...sanitizeHtml.defaults.allowedAttributes,
    img: ["src", "alt", "title", "loading", "decoding", "referrerpolicy"],
  },
  allowedSchemesByTag: { img: ["https"] },
  // `//host/pic.jpg` would otherwise slip past the https-only rule above.
  allowProtocolRelative: false,
  transformTags: {
    img: (tagName, attribs) => ({
      tagName,
      attribs: {
        ...attribs,
        loading: "lazy",
        decoding: "async",
        referrerpolicy: "no-referrer",
      },
    }),
  },
};

/** Average adult reading speed for on-screen prose. */
const WORDS_PER_MINUTE = 200;

const readingMinutes = (text: string) => {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
};

/** 1200x630 is the aspect ratio Facebook, X and LinkedIn all crop to. */
const ogImageFor = (image: unknown) =>
  resolveImageUrl(image, { width: 1200, height: 630 });

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  // Memoised, so this does not cost a second Sanity round trip — the page
  // component below calls the same fetcher.
  const post = await getNewsById(id);

  if (!post) {
    return { title: "Story not found", robots: { index: false, follow: false } };
  }

  const url = absoluteUrl(`/news/${id}`);
  const image = ogImageFor(post.image);
  const description = post.description ?? siteConfig.description;

  return {
    title: post.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: post.title ?? siteConfig.name,
      description,
      url,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      publishedTime: post._createdAt,
      modifiedTime: post._updatedAt,
      authors: post.author?.name ? [post.author.name] : undefined,
      images: image ? [{ url: image, width: 1200, height: 630, alt: post.title ?? "" }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title ?? siteConfig.name,
      description,
      images: image ? [image] : undefined,
    },
  };
}

const NewsDetailPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const id = (await params).id;

  const [post, playlist] = await Promise.all([
    getNewsById(id),
    client.fetch(PLAYLIST_BY_SLUG_QUERY, { slug: "hot-feed" }, contentCache),
  ]);

  if (!post) return notFound();

  const suggestPosts = playlist?.select ?? [];
  const parsedContent = sanitizeHtml(md.render(post?.pitch || ""), ARTICLE_HTML);
  // 16:9 to match how it renders — the old 600x600 square was being letterboxed.
  const thumbnail = resolveImageUrl(post.image, { width: 1200, height: 675 });
  const ogImage = ogImageFor(post.image);
  const categoryTitle = resolveCategoryTitle(post.category);
  const categorySlug = resolveCategorySlug(post.category);
  const minutes = readingMinutes(post.pitch || "");

  // NewsArticle structured data — what makes an article eligible for Google
  // News and rich results.
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: post.title,
    description: post.description,
    datePublished: post._createdAt,
    dateModified: post._updatedAt,
    mainEntityOfPage: { "@type": "WebPage", "@id": absoluteUrl(`/news/${id}`) },
    ...(ogImage ? { image: [ogImage] } : {}),
    ...(post.author?.name
      ? {
          author: {
            "@type": "Person",
            name: post.author.name,
            url: absoluteUrl(`/user/${post.author._id}`),
          },
        }
      : {}),
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/logo.png"),
      },
    },
    ...(categoryTitle ? { articleSection: categoryTitle } : {}),
  };

  return (
    <div>
      <script
        type="application/ld+json"
        // Serialised from trusted CMS fields only; JSON.stringify escapes the
        // values, and `<` is escaped to close off `</script>` injection.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <section className="page-header">
        {/* A way back that does not depend on the browser's back button —
            readers often arrive here directly from a shared link. */}
        <Link href="/" className="back-link">
          <ArrowLeft className="size-4" aria-hidden="true" />
          All news
        </Link>

        {categoryTitle &&
          (categorySlug ? (
            <Link
              href={`/?category=${encodeURIComponent(categorySlug)}`}
              className="tag hover:opacity-75 transition-opacity"
            >
              {categoryTitle}
            </Link>
          ) : (
            <p className="tag">{categoryTitle}</p>
          ))}
        <h1 className="heading">{post.title}</h1>
        {post.description && <p className="sub-heading">{post.description}</p>}

        <div className="article-byline">
          {post.author?._id ? (
            <Link
              href={`/user/${post.author._id}`}
              className="flex gap-2.5 items-center min-w-0 transition-opacity hover:opacity-75"
            >
              <ImageWithFallback
                src={post.author.image}
                alt=""
                width={36}
                height={36}
                className="rounded-full border border-border shrink-0"
              />
              <span className="text-[15px] font-semibold text-black truncate">
                {post.author.name}
              </span>
            </Link>
          ) : (
            <span className="text-[15px] font-semibold text-black">
              Unknown author
            </span>
          )}

          <ul className="article-meta">
            <li>
              <time dateTime={post._createdAt}>
                {formatDate(post._createdAt)}
              </time>
            </li>
            <li>{minutes} min read</li>
            <li>
              <Suspense fallback={<Skeleton className="h-4 w-16" />}>
                <View id={id} />
              </Suspense>
            </li>
          </ul>
        </div>

        {/* Streams in separately: checking the session must not hold up the
            article for the readers who are not admins, which is nearly all. */}
        <Suspense fallback={null}>
          <StoryAdminActions id={id} title={post.title ?? "This story"} />
        </Suspense>
      </section>

      <section className="section_container">
        {thumbnail && (
          <div className="max-w-4xl mx-auto overflow-hidden rounded-xl border border-border bg-muted">
            <ImageWithFallback
              src={thumbnail}
              // Decorative here: the headline directly above already names
              // the story, so repeating it as alt text is read out twice.
              alt=""
              width={1200}
              height={675}
              className="w-full aspect-[16/9] object-cover"
              sizes="(max-width: 896px) 100vw, 896px"
              priority
            />
          </div>
        )}

        {/* max-w-2xl at 18px is roughly 65-70 characters a line — the
            comfortable range for long-form reading. */}
        <div className="mt-10 max-w-2xl mx-auto">
          {parsedContent ? (
            <article
              className="prose prose-lg dark:prose-invert font-work-sans break-words
                         prose-headings:font-bold prose-headings:tracking-tight prose-headings:text-black
                         prose-p:leading-[1.75]
                         prose-a:text-secondary prose-a:font-medium prose-a:underline-offset-4
                         prose-img:rounded-lg prose-img:border prose-img:border-border
                         prose-blockquote:border-secondary prose-blockquote:text-black
                         !text-black/85 prose-strong:text-black"
              dangerouslySetInnerHTML={{ __html: parsedContent }}
            />
          ) : (
            <p className="no-result">No details provided</p>
          )}

          {post.author?._id && (
            <aside className="author-card" aria-label="About the author">
              <ImageWithFallback
                src={post.author.image}
                alt=""
                width={48}
                height={48}
                className="rounded-full border border-border shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="eyebrow text-black-100">Written by</p>
                <p className="mt-0.5 font-bold text-black truncate">
                  {post.author.name}
                </p>
              </div>
              <Button asChild variant="outline" size="sm" className="shrink-0">
                <Link href={`/user/${post.author._id}`}>All stories</Link>
              </Button>
            </aside>
          )}
        </div>

        {/* The divider belongs to the section it introduces; it used to render
            even with nothing underneath it. */}
        {suggestPosts.length > 0 && (
          <>
            <hr className="divider" />
            <div className="max-w-5xl mx-auto">
              <h2 className="text-26-semibold">More stories</h2>
              <ul className="mt-7 card_grid-sm">
                {suggestPosts.map((suggested: NewsCardType) => (
                  <NewsCard key={suggested._id} post={suggested} />
                ))}
              </ul>
            </div>
          </>
        )}
      </section>
    </div>
  );
};

export default NewsDetailPage;
