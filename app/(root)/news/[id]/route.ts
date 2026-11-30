import { notFound } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";

import { postHref } from "@/lib/posts";
import { getNewsById } from "@/sanity/lib/fetchers";

/**
 * /news/<id> was the address of every post before the site split into vlogs
 * and projects. Links to it are already out in the world (shared, bookmarked,
 * indexed), so they are redirected permanently rather than left to 404.
 *
 * This is a route handler, not a page, on purpose: a page that redirects after
 * the layout has started streaming answers "200" and redirects in the browser.
 * A handler answers with a real 308, which is what search engines act on.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const post = await getNewsById((await params).id);
  if (!post) notFound();

  return NextResponse.redirect(new URL(postHref(post), request.url), 308);
}
