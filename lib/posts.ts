import { DEFAULT_POST_KIND, type PostKind } from "./validation";

/** A post saved before kinds existed has none; it reads as a project. */
export const postKind = (kind?: string | null): PostKind =>
  kind === "vlog" ? "vlog" : DEFAULT_POST_KIND;

/**
 * Where a post lives: /vlogs/<id> or /projects/<id>. Every link to a post
 * goes through here, so the address scheme is defined in exactly one place.
 */
export const postHref = (post: { _id: string; kind?: string | null }): string =>
  `/${postKind(post.kind) === "vlog" ? "vlogs" : "projects"}/${post._id}`;

/** The admin screens. Not split by kind: a post's kind can change in an edit. */
export const NEW_POST_HREF = "/posts/new";
export const editPostHref = (id: string): string => `/posts/${id}/edit`;
