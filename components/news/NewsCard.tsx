import { cn, formatCount, formatShortDate } from "@/lib/utils";
import { EyeIcon, Play } from "lucide-react";
import ImageWithFallback from "@/components/shared/ImageWithFallback";
import Link from "next/link";
import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveCategorySlug, resolveCategoryTitle } from "@/sanity/lib/category";
import { resolveImageUrl } from "@/sanity/lib/image";
import { youtubeCover } from "@/lib/youtube";
import { postHref } from "@/lib/posts";

/**
 * Only the fields the card reads. It used to be derived from the full `News`
 * document type, which demanded `_type`, `_rev` and `_updatedAt` — fields
 * none of the list queries select. Describing the shape directly lets every
 * query result (home list, author page, playlist) be passed in as it is.
 */
export type NewsCardType = {
  _id: string;
  _createdAt: string;
  title?: string | null;
  description?: string | null;
  views?: number | null;
  /** Sanity image object, or a bare URL string on legacy documents. */
  image?: unknown;
  kind?: string | null;
  youtubeUrl?: string | null;
  author?: {
    _id: string;
    name?: string | null;
    image?: string | null;
  } | null;
  category?: {
    _id: string;
    title?: string | null;
    slug?: { current?: string | null } | null;
  } | null;
};

type NewsCardProps = {
  post: NewsCardType;
  /** Lead story: spans the full grid row with the image beside the text. */
  featured?: boolean;
  /** Load the image eagerly — set for the first card, which is above the fold. */
  priority?: boolean;
};

/**
 * Editorial card: image, meta line, headline, excerpt, then a hairline footer
 * with author and views.
 *
 * The whole card is one click target: the headline link is stretched over the
 * card with a pseudo-element, and the category and author links sit above it.
 * That gives a large tap area on phones without nesting links or duplicating
 * the headline link on the image (which screen readers would announce twice).
 */
const NewsCard = ({ post, featured = false, priority = false }: NewsCardProps) => {
  const { _createdAt, views, author, title, category, image, description } = post;
  const imageSize = featured
    ? { width: 1200, height: 750 }
    : { width: 800, height: 500 };
  const isVlog = post.kind === "vlog";
  // A vlog without its own cover shows the video's thumbnail.
  const ownCover = resolveImageUrl(image, imageSize);
  const videoCover = ownCover ? null : youtubeCover(post.youtubeUrl);

  const categoryTitle = resolveCategoryTitle(category);
  const categorySlug = resolveCategorySlug(category);
  const href = postHref(post);

  return (
    <li className={cn("news-card group", featured && "news-card--featured")}>
      <div className="news-card_media">
        <ImageWithFallback
          src={ownCover ?? videoCover?.src}
          fallbackSrc={videoCover?.fallbackSrc}
          alt=""
          className="news-card_img"
          {...imageSize}
          priority={priority}
          // Without `sizes` the browser assumes 100vw and pulls the largest
          // srcset candidate even for a quarter-width card.
          sizes={
            featured
              ? "(max-width: 768px) 100vw, 50vw"
              : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
          }
        />
        {/* Marks a video at a glance, the way every video site does. */}
        {isVlog && (
          <span className="news-card_play" aria-hidden="true">
            <Play className="size-1/2 translate-x-[6%]" fill="currentColor" strokeWidth={0} />
          </span>
        )}
      </div>

      <div className="news-card_body">
        <div className="news-card_meta">
          {/* Says why this one is bigger than the rest. */}
          {featured && <span className="news-card_badge">Featured</span>}
          {isVlog && <span className="sr-only">Vlog. </span>}
          {categoryTitle &&
            (categorySlug ? (
              <Link
                href={`/?category=${encodeURIComponent(categorySlug)}`}
                className="news-card_category"
              >
                {categoryTitle}
              </Link>
            ) : (
              <span className="news-card_category">{categoryTitle}</span>
            ))}
          {categoryTitle && <span aria-hidden="true">&middot;</span>}
          <time dateTime={_createdAt} className="news-card_date">
            {formatShortDate(_createdAt)}
          </time>
        </div>

        <h3 className="news-card_title">
          <Link href={href} className="news-card_link">
            {title}
          </Link>
        </h3>

        {description && <p className="news-card_desc">{description}</p>}

        <div className="news-card_footer">
          {author?._id ? (
            <Link href={`/user/${author._id}`} className="news-card_author">
              <ImageWithFallback
                src={author.image}
                variant="avatar"
                alt=""
                width={24}
                height={24}
                className="rounded-full border border-border shrink-0"
              />
              <span className="truncate">{author.name}</span>
            </Link>
          ) : (
            // No author document: a link here would point at /user/undefined.
            <span className="news-card_author">Unknown author</span>
          )}

          <span className="news-card_views">
            <EyeIcon className="size-4" aria-hidden="true" />
            {formatCount(views ?? 0)}
            <span className="sr-only"> views</span>
          </span>
        </div>
      </div>
    </li>
  );
};

/**
 * Placeholder cards with the same anatomy as the real thing (image, meta,
 * two headline lines, footer), so the grid does not reflow when data arrives.
 */
export const NewsCardSkeleton = ({ count = 6 }: { count?: number }) => (
  <>
    {Array.from({ length: count }, (_, index) => (
      <li key={index} className="news-card" aria-hidden="true">
        <div className="news-card_media news-card_media--skeleton skeleton" />
        <div className="news-card_body">
          <Skeleton className="h-3 w-32 max-w-full rounded-full" />
          <Skeleton className="mt-3 sm:mt-4 h-5 w-full" />
          <Skeleton className="mt-2 mb-3 sm:mb-5 h-5 w-2/3" />
          <div className="news-card_footer">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-10" />
          </div>
        </div>
      </li>
    ))}
  </>
);

export default NewsCard;
