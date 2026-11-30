import type { MetadataRoute } from "next";

import { siteConfig } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/studio", // Sanity Studio — admin surface, never useful in search
          "/posts/", // admin screens: new post, edit post
          "/categories",
          "/?query=", // search result pages are noindex; skip the crawl budget
        ],
      },
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
    host: siteConfig.url,
  };
}
