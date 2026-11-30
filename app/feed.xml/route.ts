import { postHref } from "@/lib/posts";
import { siteConfig } from "@/lib/site";
import { client } from "@/sanity/lib/client";
import { FEED_QUERY } from "@/sanity/lib/queries";

// Rebuilt at most every ten minutes; feed readers poll far more often than
// new posts appear.
export const revalidate = 600;

/** The five characters that must never appear raw inside XML text. */
const escapeXml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

/**
 * RSS 2.0 feed of the newest posts, at /feed.xml.
 *
 * Lets people follow the site in a feed reader instead of having to remember
 * to come back. Each item carries the title, summary and link — the full text
 * and the video stay on the site.
 */
export async function GET() {
  let posts: Awaited<ReturnType<typeof fetchPosts>> = [];
  try {
    posts = await fetchPosts();
  } catch (error) {
    // An empty but valid feed is better for subscribers than an error page,
    // which some readers treat as "this feed is dead".
    console.error("[feed] failed to load posts", error);
  }

  const items = posts
    .map((post) => {
      const url = `${siteConfig.url}${postHref(post)}`;
      const kind = post.kind === "vlog" ? "Vlog" : "Project";
      return `    <item>
      <title>${escapeXml(post.title ?? "Untitled")}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${new Date(post._createdAt).toUTCString()}</pubDate>
      <description>${escapeXml(post.description ?? "")}</description>
      <category>${escapeXml(kind)}</category>${
        post.category ? `\n      <category>${escapeXml(post.category)}</category>` : ""
      }
    </item>`;
    })
    .join("\n");

  const newest = posts[0]?._createdAt;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(siteConfig.name)}</title>
    <link>${escapeXml(siteConfig.url)}</link>
    <description>${escapeXml(siteConfig.description)}</description>
    <language>en</language>
    <atom:link href="${escapeXml(`${siteConfig.url}/feed.xml`)}" rel="self" type="application/rss+xml" />${
      newest ? `\n    <lastBuildDate>${new Date(newest).toUTCString()}</lastBuildDate>` : ""
    }
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=600, stale-while-revalidate=3600",
    },
  });
}

const fetchPosts = () => client.fetch(FEED_QUERY);
