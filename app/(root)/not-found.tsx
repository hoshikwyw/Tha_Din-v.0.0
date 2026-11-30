import Link from "next/link";
import { Button } from "@/components/ui/button";

/**
 * Serves the `notFound()` calls in the post routes, which previously fell
 * through to the default Next.js 404 with no site chrome.
 */
export default function NotFound() {
  return (
    <section className="page-header">
      <p className="tag">404</p>
      <h1 className="heading">This page doesn&apos;t exist</h1>
      <p className="sub-heading !max-w-xl">
        The post you&apos;re looking for may have been moved or removed.
      </p>

      <div className="mt-8 flex flex-wrap gap-2">
        <Button asChild>
          <Link href="/">Browse all posts</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/?kind=vlog">Vlogs</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/?kind=project">Projects</Link>
        </Button>
      </div>
    </section>
  );
}
