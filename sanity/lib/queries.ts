import { defineQuery } from "next-sanity";

/*
 * The news list comes in two sort orders. They are written out as two literal
 * queries rather than one query with a parameterised `order()`, because
 * `defineQuery` strings must stay static for `sanity typegen` to derive result
 * types from them.
 *
 * Both share the same filter: optional full-text search, an optional category
 * slug, and an optional kind (vlog or project). A post saved before kinds
 * existed has none and counts as a project.
 *
 * Each returns `{ total, items }`: the count of everything that matches, and
 * one page of it (`$start...$end`). The home page used to fetch every story
 * in the dataset on each visit.
 *
 * Note `author->name`: this was `author.name`, which silently never matched.
 * `author` is a reference, so the unresolved object only holds `_ref`/`_type` —
 * searching by author name returned nothing.
 */

/** Newest first — the default ordering. */
export const NEWS_LATEST_QUERY =
  defineQuery(`{
    "total": count(*[_type == 'news' && defined(slug.current)
      && (!defined($search) || title match $search || description match $search || category->title match $search || author->name match $search)
      && (!defined($category) || category->slug.current == $category)
      && (!defined($kind) || kind == $kind || ($kind == 'project' && !defined(kind)))
    ]),
    "items": *[_type == 'news' && defined(slug.current)
      && (!defined($search) || title match $search || description match $search || category->title match $search || author->name match $search)
      && (!defined($category) || category->slug.current == $category)
      && (!defined($kind) || kind == $kind || ($kind == 'project' && !defined(kind)))
    ] | order(_createdAt desc) [$start...$end] {
        _id,
        title,
        slug,
        _createdAt,
        author->{
            _id, name, image, bio
        },
        views,
        description,
        image,
        kind,
        youtubeUrl,
        category->{ _id, title, slug }
    }
  }`);

/** Most viewed first, with newest as the tie-breaker so the order is stable. */
export const NEWS_POPULAR_QUERY =
  defineQuery(`{
    "total": count(*[_type == 'news' && defined(slug.current)
      && (!defined($search) || title match $search || description match $search || category->title match $search || author->name match $search)
      && (!defined($category) || category->slug.current == $category)
      && (!defined($kind) || kind == $kind || ($kind == 'project' && !defined(kind)))
    ]),
    "items": *[_type == 'news' && defined(slug.current)
      && (!defined($search) || title match $search || description match $search || category->title match $search || author->name match $search)
      && (!defined($category) || category->slug.current == $category)
      && (!defined($kind) || kind == $kind || ($kind == 'project' && !defined(kind)))
    ] | order(coalesce(views, 0) desc, _createdAt desc) [$start...$end] {
        _id,
        title,
        slug,
        _createdAt,
        author->{
            _id, name, image, bio
        },
        views,
        description,
        image,
        kind,
        youtubeUrl,
        category->{ _id, title, slug }
    }
  }`);

export const  NEWS_BY_ID_QUERY = defineQuery(`*[_type == "news" && _id == $id][0]{
        _id,
        title,
        slug,
        _createdAt,
        _updatedAt,
        author->{
            _id, name, username, image, bio
        },
        views,
        description,
        image,
        kind,
        youtubeUrl,
        category->{ _id, title, slug },
        pitch,
        techStack,
        demoUrl,
        repoUrl,
        facebookLink,
        tiktokLink,
        instagramLink
    }`)

/** Exactly the fields the edit form needs to prefill itself. */
export const NEWS_EDIT_QUERY = defineQuery(`*[_type == "news" && _id == $id][0]{
        _id,
        title,
        description,
        pitch,
        image,
        kind,
        youtubeUrl,
        techStack,
        demoUrl,
        repoUrl,
        "categoryId": category._ref
    }`)

export const NEWS_VIEWS_QUERY = defineQuery(`
    *[_type == "news" && _id == $id][0]{
        _id, views
    }
`)

export const AUTHOR_BY_GITHUB_ID_QUERY = defineQuery(`
    *[_type == "author" && id == $id][0]{
        _id,
        id,
        name,
        username,
        image,
        bio
    }
`)

/**
 * Everything the About page shows, in one round trip.
 *
 * The site has one author. Rather than hard-code an id, "the owner" is the
 * author with the most posts — which is also right on a fresh site, where the
 * first person to publish becomes it.
 */
export const ABOUT_QUERY = defineQuery(`{
  "owner": *[_type == "author"]{
    _id,
    name,
    username,
    image,
    bio,
    about,
    youtubeUrl,
    websiteUrl,
    supportUrl,
    supportNote,
    supportQr,
    supportQrCaption,
    "postCount": count(*[_type == "news" && author._ref == ^._id])
  } | order(postCount desc, _id asc)[0],
  "vlogCount": count(*[_type == "news" && defined(slug.current) && kind == "vlog"]),
  "projectCount": count(*[_type == "news" && defined(slug.current) && kind != "vlog"]),
  "latest": *[_type == "news" && defined(slug.current)] | order(_createdAt desc)[0...6] {
    _id,
    title,
    slug,
    _createdAt,
    views,
    description,
    image,
    kind,
    youtubeUrl,
    category->{ _id, title, slug }
  }
}`);

/**
 * Posts to suggest under a post: the newest from the same category, plus the
 * newest overall to fill the row when that category is thin. The page merges
 * the two lists. Chosen automatically, so a new post never needs anyone to
 * remember to add it to a hand-kept list.
 */
export const RELATED_POSTS_QUERY = defineQuery(`{
  "sameCategory": *[_type == "news" && defined(slug.current) && _id != $id
      && defined($categoryId) && category._ref == $categoryId
    ] | order(_createdAt desc)[0...3] {
    _id, title, slug, _createdAt, views, description, image, kind, youtubeUrl,
    category->{ _id, title, slug }
  },
  "latest": *[_type == "news" && defined(slug.current) && _id != $id]
    | order(_createdAt desc)[0...6] {
    _id, title, slug, _createdAt, views, description, image, kind, youtubeUrl,
    category->{ _id, title, slug }
  }
}`);

/** The newest posts for the RSS feed. */
export const FEED_QUERY = defineQuery(`*[_type == "news" && defined(slug.current)]
  | order(_createdAt desc)[0...30] {
  _id,
  title,
  description,
  kind,
  _createdAt,
  "category": category->title
}`);

export const CATEGORIES_QUERY = defineQuery(`*[_type == "category"] | order(title asc) {
  _id,
  title,
  slug,
  description
}`);

/**
 * The admin list. `storyCount` decides whether a category may be deleted:
 * one that stories still belong to cannot be.
 */
export const CATEGORIES_ADMIN_QUERY = defineQuery(`*[_type == "category"] | order(title asc) {
  _id,
  title,
  description,
  "storyCount": count(*[_type == "news" && category._ref == ^._id])
}`);

/**
 * The owner's outbound links, for the navbar, the footer and the end of each
 * post. A much smaller read than ABOUT_QUERY, since it runs on every page.
 */
export const OWNER_LINKS_QUERY = defineQuery(`*[_type == "author"]{
  _id,
  websiteUrl,
  supportUrl,
  supportNote,
  supportQr,
  supportQrCaption,
  "postCount": count(*[_type == "news" && author._ref == ^._id])
} | order(postCount desc, _id asc)[0]`);

/** Minimal projection for app/sitemap.ts — ids and timestamps only. */
export const NEWS_SITEMAP_QUERY = defineQuery(`*[_type == "news" && defined(slug.current)] | order(_updatedAt desc) {
  _id,
  kind,
  _updatedAt
}`);
