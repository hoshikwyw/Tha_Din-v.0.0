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
import { ArrowLeft, ArrowUpRight, Github } from "lucide-react";
import { notFound, permanentRedirect } from "next/navigation";
import React, { Suspense } from "react";
import markdownit from "markdown-it";
import sanitizeHtml from "sanitize-html";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import View from "@/components/news/View";
import StoryAdminActions from "@/components/news/StoryAdminActions";
import SupportCard from "@/components/shared/SupportCard";
import ShareButton from "@/components/news/ShareButton";
import ReadingProgress from "@/components/news/ReadingProgress";
import YouTubePlayer from "@/components/news/YouTubePlayer";
import { youtubeId, youtubeThumbnail } from "@/lib/youtube";
import { postHref, postKind } from "@/lib/posts";
import type { PostKind } from "@/lib/validation";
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

/**
 * The page for one post, shared by /vlogs/[id] and /projects/[id]. Each route
 * is a two-line file that calls into here with its kind.
 */
export async function postMetadata(id: string): Promise<Metadata> {
  // Memoised, so this does not cost a second Sanity round trip — the page
  // component below calls the same fetcher.
  const post = await getNewsById(id);

  if (!post) {
    return { title: "Post not found", robots: { index: false, follow: false } };
  }

  const url = absoluteUrl(postHref(post));
  const image = ogImageFor(post.image) ?? youtubeThumbnail(post.youtubeUrl);
  const description = post.description ?? siteConfig.description;

  return {
    title: post.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      // Social sites treat "video.other" links as playable video cards.
      type: post.kind === "vlog" ? "video.other" : "article",
      title: post.title ?? siteConfig.name,
      description,
      url,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      ...(post.kind === "vlog"
        ? {}
        : {
            publishedTime: post._createdAt,
            modifiedTime: post._updatedAt,
            authors: post.author?.name ? [post.author.name] : undefined,
          }),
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

export const PostPage = async ({ id, kind }: { id: string; kind: PostKind }) => {
  const [post, playlist] = await Promise.all([
    getNewsById(id),
    client.fetch(PLAYLIST_BY_SLUG_QUERY, { slug: "hot-feed" }, contentCache),
  ]);

  if (!post) return notFound();

  // A vlog opened under /projects (or the reverse) is sent to its real
  // address, so each post has exactly one URL for search engines and sharing.
  if (postKind(post.kind) !== kind) permanentRedirect(postHref(post));

  const suggestPosts = playlist?.select ?? [];
  const parsedContent = sanitizeHtml(md.render(post?.pitch || ""), ARTICLE_HTML);
  // 16:9 to match how it renders — the old 600x600 square was being letterboxed.
  const thumbnail = resolveImageUrl(post.image, { width: 1200, height: 675 });
  const ogImage = ogImageFor(post.image) ?? youtubeThumbnail(post.youtubeUrl);
  const categoryTitle = resolveCategoryTitle(post.category);
  const categorySlug = resolveCategorySlug(post.category);
  const minutes = readingMinutes(post.pitch || "");
  const videoId = post.kind === "vlog" ? youtubeId(post.youtubeUrl) : null;
  const techStack = post.techStack ?? [];
  const hasProjectFacts = techStack.length > 0 || Boolean(post.demoUrl || post.repoUrl);

  const pageUrl = absoluteUrl(postHref(post));
  const author = post.author?.name
    ? {
        "@type": "Person",
        name: post.author.name,
        url: absoluteUrl("/about"),
      }
    : undefined;

  // Structured data tells search engines what the page is. It used to say
  // "NewsArticle" for everything. A vlog is described as a video — with the
  // thumbnail, upload date and player address Google asks for — and a project
  // as an ordinary article.
  const articleJsonLd = videoId
    ? {
        "@context": "https://schema.org",
        "@type": "VideoObject",
        name: post.title,
        description: post.description,
        thumbnailUrl: [ogImage ?? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`],
        uploadDate: post._createdAt,
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
        contentUrl: `https://www.youtube.com/watch?v=${videoId}`,
        mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
        ...(author ? { author } : {}),
      }
    : {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: post.title,
        description: post.description,
        datePublished: post._createdAt,
        dateModified: post._updatedAt,
        mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
        ...(ogImage ? { image: [ogImage] } : {}),
        ...(author ? { author } : {}),
        ...(categoryTitle ? { articleSection: categoryTitle } : {}),
        ...(techStack.length > 0 ? { keywords: techStack.join(", ") } : {}),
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
      {/* One reading column: headline, picture, text and author box all
          share the same edges. */}
      <ReadingProgress targetId="article" />
      <article id="article" className="article">
        <header>
          {/* A way back that does not depend on the browser's back button —
              readers often arrive here directly from a shared link. */}
          <Link href="/" className="back-link">
            <ArrowLeft className="size-4" aria-hidden="true" />
            All posts
          </Link>

          {categoryTitle &&
            (categorySlug ? (
              <Link
                href={`/?category=${encodeURIComponent(categorySlug)}`}
                className="tag block w-fit hover:opacity-75 transition-opacity"
              >
                {categoryTitle}
              </Link>
            ) : (
              <p className="tag">{categoryTitle}</p>
            ))}
          <h1 className="heading">{post.title}</h1>
          {post.description && <p className="sub-heading">{post.description}</p>}

          {/* Author and the facts about the story on the left, Share on the
              right. The date line sits under the name so the row keeps its
              shape on a phone instead of wrapping into three. */}
          <div className="article-byline">
            <div className="flex min-w-0 items-center gap-3">
              <ImageWithFallback
                src={post.author?.image}
                variant="avatar"
                alt=""
                width={40}
                height={40}
                className="size-10 rounded-full border border-border shrink-0"
              />
              <div className="min-w-0">
                {post.author?._id ? (
                  <Link
                    href="/about"
                    className="block truncate text-[15px] font-semibold text-black transition-opacity hover:opacity-75"
                  >
                    {post.author.name}
                  </Link>
                ) : (
                  <span className="block text-[15px] font-semibold text-black">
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
            </div>

            <ShareButton title={post.title ?? siteConfig.name} />
          </div>

          {/* Streams in separately: checking the session must not hold up the
              article for the readers who are not admins, which is nearly all. */}
          <Suspense fallback={null}>
            <StoryAdminActions id={id} title={post.title ?? "This post"} />
          </Suspense>
        </header>

        {videoId ? (
          // The video is the point of a vlog, so it takes the picture's place.
          <div className="article-hero youtube-player">
            <YouTubePlayer
              videoId={videoId}
              title={post.title ?? "Video"}
              poster={thumbnail}
            />
          </div>
        ) : (
          thumbnail && (
            <div className="article-hero">
              <ImageWithFallback
                src={thumbnail}
                // Decorative here: the headline directly above already names
                // the story, so repeating it as alt text is read out twice.
                alt=""
                width={1200}
                height={675}
                className="w-full aspect-[16/9] object-cover"
                sizes="(max-width: 704px) 100vw, 704px"
                priority
              />
            </div>
          )
        )}

        {/* What a visitor wants from a project before reading about it: what
            it is built with, and where to try it or read the code. */}
        {hasProjectFacts && (
          <aside className="project-facts" aria-label="Project details">
            {techStack.length > 0 && (
              <div>
                <p className="eyebrow text-black-100">Built with</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {techStack.map((item) => (
                    <li key={item} className="tech-chip">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {(post.demoUrl || post.repoUrl) && (
              <div className="flex flex-wrap gap-2">
                {post.demoUrl && (
                  <Button asChild size="sm">
                    <a href={post.demoUrl} target="_blank" rel="noopener noreferrer">
                      Live demo
                      <ArrowUpRight aria-hidden="true" />
                    </a>
                  </Button>
                )}
                {post.repoUrl && (
                  <Button asChild variant="outline" size="sm">
                    <a href={post.repoUrl} target="_blank" rel="noopener noreferrer">
                      <Github aria-hidden="true" />
                      Source code
                    </a>
                  </Button>
                )}
              </div>
            )}
          </aside>
        )}

        <div className="article-body">
          {parsedContent ? (
            <div
              className="prose sm:prose-lg max-w-none dark:prose-invert font-work-sans break-words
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
        </div>

        <SupportCard className="mt-10 sm:mt-12" />

        {post.author?._id && (
          <aside className="author-card" aria-label="About the author">
            <ImageWithFallback
              src={post.author.image}
              variant="avatar"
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
              <Link href="/about">About me</Link>
            </Button>
          </aside>
        )}
      </article>

      {/* Wider than the reading column: this is a grid of cards, not prose. */}
      {suggestPosts.length > 0 && (
        <div className="more-stories">
          <section className="section_container" aria-labelledby="more-stories-heading">
            <h2 id="more-stories-heading" className="text-26-semibold">
              More to watch and read
            </h2>
            <ul className="mt-6 card_grid">
              {suggestPosts.map((suggested: NewsCardType) => (
                <NewsCard key={suggested._id} post={suggested} />
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
};
