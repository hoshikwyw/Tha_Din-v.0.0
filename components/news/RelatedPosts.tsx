import NewsCard from "@/components/news/NewsCard";
import { client, contentCache } from "@/sanity/lib/client";
import { RELATED_POSTS_QUERY } from "@/sanity/lib/queries";

/** How many suggestions to show: one row of the three-column grid. */
const RELATED_COUNT = 3;

/**
 * "More to watch and read" under a post.
 *
 * It used to come from a playlist someone had to maintain by hand in the
 * Studio — and showed nothing at all until that playlist existed. Now it is
 * worked out from the post itself: same-category posts first, then the newest
 * others to fill the row.
 */
const RelatedPosts = async ({
  id,
  categoryId,
}: {
  id: string;
  categoryId?: string | null;
}) => {
  const { sameCategory, latest } = await client.fetch(
    RELATED_POSTS_QUERY,
    { id, categoryId: categoryId ?? null },
    contentCache,
  );

  // Same category first; then top up, skipping anything already chosen.
  const chosen = new Set(sameCategory.map((post) => post._id));
  const posts = [
    ...sameCategory,
    ...latest.filter((post) => !chosen.has(post._id)),
  ].slice(0, RELATED_COUNT);

  if (posts.length === 0) return null;

  return (
    // Wider than the reading column: this is a grid of cards, not prose.
    <div className="more-stories">
      <section className="section_container" aria-labelledby="more-stories-heading">
        <h2 id="more-stories-heading" className="text-26-semibold">
          More to watch and read
        </h2>
        <ul className="mt-6 card_grid">
          {posts.map((post) => (
            <NewsCard key={post._id} post={post} />
          ))}
        </ul>
      </section>
    </div>
  );
};

export default RelatedPosts;
