"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import slugify from "slugify";
import { parseServerActionResponse } from "./utils";
import { requireAdmin } from "./admin";
import {
  blankToUndefined,
  categorySchema,
  newsEditSchema,
  newsFormSchema,
  parseTechStack,
  pickedFile,
} from "./validation";
import { writeClient } from "@/sanity/lib/write-client";

export type ActionResponse = {
  error: string;
  status: "INITIAL" | "SUCCESS" | "ERROR";
  /** Present only on a successful create — the new document id. */
  _id?: string;
};

const UNAUTHORIZED = {
  // Deliberately identical for "not signed in" and "signed in but not an admin",
  // so the response can't be used to probe who holds admin.
  error: "You are not allowed to perform this action",
  status: "ERROR" as const,
};

/**
 * `slugify` in strict mode keeps only Latin letters and digits, so a title
 * written entirely in Burmese (or any other non-Latin script) came out as an
 * empty string. For a category that was fatal: the home-page filter skips
 * categories with no slug, so the category existed but could never be selected.
 * Fall back to a short random slug rather than an empty one.
 */
const toSlug = (title: string, prefix: string) =>
  slugify(title, { lower: true, strict: true }) ||
  `${prefix}-${crypto.randomUUID().slice(0, 8)}`;

/** The fields both the create and edit forms submit, read off the FormData. */
const readPostForm = (form: FormData, pitch: string) => ({
  kind: form.get("kind"),
  title: form.get("title"),
  description: form.get("description"),
  category: form.get("category"),
  image: pickedFile(form.get("image")),
  pitch,
  youtubeUrl: blankToUndefined(form.get("youtubeUrl")),
  techStack: blankToUndefined(form.get("techStack")),
  demoUrl: blankToUndefined(form.get("demoUrl")),
  repoUrl: blankToUndefined(form.get("repoUrl")),
});

type PostInput = {
  kind: "vlog" | "project";
  youtubeUrl?: string;
  techStack?: string;
  demoUrl?: string;
  repoUrl?: string;
};

/**
 * The kind-specific fields to store. Fields belonging to the other kind are
 * left out, so switching a post from project to vlog does not leave a stale
 * demo link behind — see `staleKindFields`.
 */
const kindFields = (values: PostInput): Record<string, unknown> =>
  values.kind === "vlog"
    ? { kind: "vlog", youtubeUrl: values.youtubeUrl }
    : {
        kind: "project",
        techStack: parseTechStack(values.techStack),
        ...(values.demoUrl ? { demoUrl: values.demoUrl } : {}),
        ...(values.repoUrl ? { repoUrl: values.repoUrl } : {}),
      };

/** Fields to clear on save: the other kind's, and any link that was emptied. */
const staleKindFields = (values: PostInput): string[] =>
  values.kind === "vlog"
    ? ["techStack", "demoUrl", "repoUrl"]
    : [
        "youtubeUrl",
        ...(values.demoUrl ? [] : ["demoUrl"]),
        ...(values.repoUrl ? [] : ["repoUrl"]),
      ];

/** Turn a ZodError into the single message most useful to the user. */
const firstZodMessage = (error: z.ZodError) =>
  error.issues[0]?.message ?? "Please check your inputs and try again";

export const createNews = async (
  // Supplied by `useActionState` as the previous state. Unused here — every
  // return value is built fresh — but it must stay in the signature.
  _prevState: ActionResponse,
  form: FormData,
  pitch: string,
): Promise<ActionResponse> => {
  const session = await requireAdmin();
  // `session.id` is the author document id. It is missing when the author
  // lookup failed at sign-in, and publishing then would store a story with a
  // broken author reference.
  if (!session?.id) return parseServerActionResponse(UNAUTHORIZED);

  // Re-validate on the server. The client-side check in the form is a UX
  // affordance only — a server action is a public HTTP endpoint and can be
  // called directly with any payload.
  let values;
  try {
    values = await newsFormSchema.parseAsync(readPostForm(form, pitch));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return parseServerActionResponse({
        error: firstZodMessage(error),
        status: "ERROR",
      });
    }
    throw error;
  }

  const slug = toSlug(values.title, "post");

  try {
    // A vlog may have no cover of its own; it borrows the video's thumbnail.
    const imageAsset = values.image
      ? await writeClient.assets.upload("image", values.image, {
          filename: values.image.name,
        })
      : null;

    const result = await writeClient.create({
      _type: "news",
      ...kindFields(values),
      title: values.title,
      description: values.description,
      views: 0,
      category: { _type: "reference", _ref: values.category },
      ...(imageAsset
        ? {
            image: {
              _type: "image",
              asset: { _type: "reference", _ref: imageAsset._id },
            },
          }
        : {}),
      slug: { _type: "slug", current: slug },
      author: { _type: "reference", _ref: session.id },
      pitch: values.pitch,
    });

    // Publish immediately instead of waiting out the revalidate window.
    revalidatePath("/");
    revalidatePath(`/user/${session.id}`);

    return parseServerActionResponse({
      ...result,
      error: "",
      status: "SUCCESS",
    });
  } catch (error) {
    // Log the real error server-side; never serialise it to the client, it can
    // carry the Sanity project id, dataset, and token-scope details.
    console.error("[createNews] failed", error);

    return parseServerActionResponse({
      error: "Could not publish this post. Please try again.",
      status: "ERROR",
    });
  }
};

/** What update and delete need to know about the story they are acting on. */
type ExistingStory = {
  _id: string;
  authorId: string | null;
  imageAssetId: string | null;
};

/**
 * Look the story up by id before touching it. The id arrives from the client,
 * so it is checked to be a published news document — not a draft, and not
 * some other document type that happens to share the write token's reach.
 */
const findStory = async (id: unknown): Promise<ExistingStory | null> => {
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]+$/.test(id)) return null;

  return writeClient.fetch<ExistingStory | null>(
    `*[_type == "news" && _id == $id][0]{
      _id,
      "authorId": author._ref,
      "imageAssetId": image.asset._ref
    }`,
    { id },
  );
};

/** Every page that shows this story, so an edit or delete appears at once. */
const revalidateStory = (story: ExistingStory) => {
  revalidatePath("/");
  // Both, because an edit can move a post from one kind to the other.
  revalidatePath(`/vlogs/${story._id}`);
  revalidatePath(`/projects/${story._id}`);
  if (story.authorId) revalidatePath(`/user/${story.authorId}`);
};

export const updateNews = async (
  _prevState: ActionResponse,
  form: FormData,
  pitch: string,
  id: string,
): Promise<ActionResponse> => {
  // Any admin may edit any story, not only their own.
  const session = await requireAdmin();
  if (!session) return parseServerActionResponse(UNAUTHORIZED);

  let values;
  try {
    values = await newsEditSchema.parseAsync(readPostForm(form, pitch));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return parseServerActionResponse({
        error: firstZodMessage(error),
        status: "ERROR",
      });
    }
    throw error;
  }

  try {
    const story = await findStory(id);
    if (!story) {
      return parseServerActionResponse({
        error: "This post no longer exists.",
        status: "ERROR",
      });
    }

    const changes: Record<string, unknown> = {
      ...kindFields(values),
      title: values.title,
      description: values.description,
      category: { _type: "reference", _ref: values.category },
      pitch: values.pitch,
    };

    // The slug and the author are left alone: the URL is built from the id,
    // and editing someone's story should not move it to the editor's profile.
    if (values.image) {
      const imageAsset = await writeClient.assets.upload("image", values.image, {
        filename: values.image.name,
      });
      changes.image = {
        _type: "image",
        asset: { _type: "reference", _ref: imageAsset._id },
      };
    }

    await writeClient
      .patch(story._id)
      .set(changes)
      .unset(staleKindFields(values))
      .commit();
    revalidateStory(story);

    return parseServerActionResponse({
      _id: story._id,
      error: "",
      status: "SUCCESS",
    });
  } catch (error) {
    console.error("[updateNews] failed", error);

    return parseServerActionResponse({
      error: "Could not save your changes. Please try again.",
      status: "ERROR",
    });
  }
};

export const deleteNews = async (id: string): Promise<ActionResponse> => {
  // Any admin may delete any story, not only their own.
  const session = await requireAdmin();
  if (!session) return parseServerActionResponse(UNAUTHORIZED);

  try {
    const story = await findStory(id);
    if (!story) {
      return parseServerActionResponse({
        error: "This post no longer exists.",
        status: "ERROR",
      });
    }

    // Sanity refuses to delete a document that something still points at, and
    // playlists ("More stories") hold references to stories. Take the story
    // out of those lists and delete it in one transaction, so it is never
    // left half-removed.
    const playlistIds = await writeClient.fetch<string[]>(
      `*[_type == "playlist" && references($id)]._id`,
      { id: story._id },
    );

    // A story edited in the Studio and not yet published has a second copy
    // stored as `drafts.<id>`. Left behind, it would sit in the Studio as an
    // orphan that can be published straight back into existence.
    const draftId = `drafts.${story._id}`;
    const hasDraft = await writeClient
      .withConfig({ perspective: "raw" })
      .fetch<boolean>(`defined(*[_id == $draftId][0]._id)`, { draftId });

    const transaction = writeClient.transaction();
    for (const playlistId of playlistIds) {
      transaction.patch(playlistId, (patch) =>
        patch.unset([`select[_ref=="${story._id}"]`]),
      );
    }
    if (hasDraft) transaction.delete(draftId);
    transaction.delete(story._id);
    await transaction.commit();

    // The cover image is no use to anything else once the story is gone.
    // Best effort: a failure here must not report the delete as failed.
    if (story.imageAssetId) {
      try {
        await writeClient.delete(story.imageAssetId);
      } catch (error) {
        console.error("[deleteNews] could not remove the image asset", error);
      }
    }

    revalidateStory(story);

    return parseServerActionResponse({ error: "", status: "SUCCESS" });
  } catch (error) {
    console.error("[deleteNews] failed", error);

    return parseServerActionResponse({
      error: "Could not delete this post. Please try again.",
      status: "ERROR",
    });
  }
};

export const createCategory = async (
  _prevState: ActionResponse,
  form: FormData,
): Promise<ActionResponse> => {
  const session = await requireAdmin();
  if (!session) return parseServerActionResponse(UNAUTHORIZED);

  let values;
  try {
    values = await categorySchema.parseAsync({
      title: (form.get("title") as string)?.trim(),
      description: (form.get("description") as string)?.trim() || undefined,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return parseServerActionResponse({
        error: firstZodMessage(error),
        status: "ERROR",
      });
    }
    throw error;
  }

  const slug = toSlug(values.title, "category");

  try {
    // Two categories with the same name share a slug, and the filter would
    // then show both under either chip. Refuse the duplicate instead.
    const existingId = await writeClient.fetch<string | null>(
      `*[_type == "category" && (slug.current == $slug || lower(title) == $title)][0]._id`,
      { slug, title: values.title.toLowerCase() },
    );
    if (existingId) {
      return parseServerActionResponse({
        error: "A category with this name already exists.",
        status: "ERROR",
      });
    }

    const result = await writeClient.create({
      _type: "category",
      title: values.title,
      description: values.description,
      slug: { _type: "slug", current: slug },
    });

    revalidatePath("/categories");
    revalidatePath("/posts/new");

    return parseServerActionResponse({
      ...result,
      error: "",
      status: "SUCCESS",
    });
  } catch (error) {
    console.error("[createCategory] failed", error);

    return parseServerActionResponse({
      error: "Could not create this category. Please try again.",
      status: "ERROR",
    });
  }
};

/** Categories appear in the home filters, both admin screens and story cards. */
const revalidateCategories = () => {
  // "layout" also refreshes every article page, which shows its category.
  revalidatePath("/", "layout");
};

const isDocumentId = (id: unknown): id is string =>
  typeof id === "string" && /^[A-Za-z0-9_-]+$/.test(id);

export const updateCategory = async (
  _prevState: ActionResponse,
  form: FormData,
  id: string,
): Promise<ActionResponse> => {
  const session = await requireAdmin();
  if (!session) return parseServerActionResponse(UNAUTHORIZED);

  let values;
  try {
    values = await categorySchema.parseAsync({
      title: (form.get("title") as string)?.trim(),
      description: (form.get("description") as string)?.trim() || undefined,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return parseServerActionResponse({
        error: firstZodMessage(error),
        status: "ERROR",
      });
    }
    throw error;
  }

  try {
    if (!isDocumentId(id)) throw new Error("invalid category id");

    const existing = await writeClient.fetch<{
      _id: string;
      slug: string | null;
    } | null>(
      `*[_type == "category" && _id == $id][0]{ _id, "slug": slug.current }`,
      { id },
    );
    if (!existing) {
      return parseServerActionResponse({
        error: "This category no longer exists.",
        status: "ERROR",
      });
    }

    const duplicateId = await writeClient.fetch<string | null>(
      `*[_type == "category" && _id != $id && lower(title) == $title][0]._id`,
      { id, title: values.title.toLowerCase() },
    );
    if (duplicateId) {
      return parseServerActionResponse({
        error: "Another category already has this name.",
        status: "ERROR",
      });
    }

    let patch = writeClient.patch(existing._id).set({ title: values.title });
    patch = values.description
      ? patch.set({ description: values.description })
      : patch.unset(["description"]);
    // The slug is the category's address (/?category=<slug>), so renaming
    // keeps it — shared and bookmarked links go on working. It is only
    // filled in for an older category that was saved without one.
    if (!existing.slug) {
      patch = patch.set({
        slug: { _type: "slug", current: toSlug(values.title, "category") },
      });
    }
    await patch.commit();

    revalidateCategories();

    return parseServerActionResponse({ _id: existing._id, error: "", status: "SUCCESS" });
  } catch (error) {
    console.error("[updateCategory] failed", error);

    return parseServerActionResponse({
      error: "Could not save this category. Please try again.",
      status: "ERROR",
    });
  }
};

/** Stories re-filed per transaction, to stay well inside Sanity's size limit. */
const MOVE_BATCH_SIZE = 100;

/**
 * Move every story in one category to another. This is how a category that is
 * still in use gets emptied so it can be deleted, without opening each story.
 */
export const moveCategoryStories = async (
  fromId: string,
  toId: string,
): Promise<ActionResponse & { moved?: number }> => {
  const session = await requireAdmin();
  if (!session) return parseServerActionResponse(UNAUTHORIZED);

  try {
    if (!isDocumentId(fromId) || !isDocumentId(toId) || fromId === toId) {
      return parseServerActionResponse({
        error: "Choose a different category to move the posts to.",
        status: "ERROR",
      });
    }

    // Both ends must be real categories — the target id comes from the client.
    const found = await writeClient.fetch<number>(
      `count(*[_type == "category" && _id in [$fromId, $toId]])`,
      { fromId, toId },
    );
    if (found !== 2) {
      return parseServerActionResponse({
        error: "One of these categories no longer exists.",
        status: "ERROR",
      });
    }

    const storyIds = await writeClient.fetch<string[]>(
      `*[_type == "news" && category._ref == $fromId]._id`,
      { fromId },
    );

    for (let index = 0; index < storyIds.length; index += MOVE_BATCH_SIZE) {
      const transaction = writeClient.transaction();
      for (const storyId of storyIds.slice(index, index + MOVE_BATCH_SIZE)) {
        transaction.patch(storyId, (patch) =>
          patch.set({ category: { _type: "reference", _ref: toId } }),
        );
      }
      await transaction.commit();
    }

    revalidateCategories();

    return parseServerActionResponse({
      error: "",
      status: "SUCCESS",
      moved: storyIds.length,
    });
  } catch (error) {
    console.error("[moveCategoryStories] failed", error);

    return parseServerActionResponse({
      error: "Could not move the posts. Some may have moved — check the counts and try again.",
      status: "ERROR",
    });
  }
};

export const deleteCategory = async (id: string): Promise<ActionResponse> => {
  const session = await requireAdmin();
  if (!session) return parseServerActionResponse(UNAUTHORIZED);

  try {
    if (!isDocumentId(id)) throw new Error("invalid category id");

    const category = await writeClient.fetch<{
      _id: string;
      storyCount: number;
    } | null>(
      `*[_type == "category" && _id == $id][0]{
        _id,
        "storyCount": count(*[_type == "news" && category._ref == ^._id])
      }`,
      { id },
    );
    if (!category) {
      return parseServerActionResponse({
        error: "This category no longer exists.",
        status: "ERROR",
      });
    }

    // Checked here as well as in the UI: every story must have a category,
    // so one that is still in use is never deleted out from under them.
    if (category.storyCount > 0) {
      return parseServerActionResponse({
        error: `${category.storyCount} ${category.storyCount === 1 ? "post still uses" : "posts still use"} this category. Move them to another category first.`,
        status: "ERROR",
      });
    }

    await writeClient.delete(category._id);
    revalidateCategories();

    return parseServerActionResponse({ error: "", status: "SUCCESS" });
  } catch (error) {
    console.error("[deleteCategory] failed", error);

    return parseServerActionResponse({
      error: "Could not delete this category. Please try again.",
      status: "ERROR",
    });
  }
};
