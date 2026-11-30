import { z } from "zod";

/** Field limits, exported so the forms can show live character counts. */
export const TITLE_MAX = 100;
export const DESCRIPTION_MAX = 500;
export const CATEGORY_TITLE_MAX = 40;
export const CATEGORY_DESCRIPTION_MAX = 200;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
// SVG is intentionally excluded: it is an executable document, and serving one
// from our own origin is a stored-XSS vector. News thumbnails are photos.
const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
];

/**
 * Every rule carries its own message. Zod's defaults ("String must contain at
 * least 3 character(s)", "Expected string, received null") were being shown to
 * users verbatim.
 */
const text = (label: string) =>
  // One message for both "missing" and "wrong type" (a null from FormData).
  z.string({ error: `${label} is required` });

export const newsFormSchema = z.object({
  title: text("Title")
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(TITLE_MAX, `Title must be ${TITLE_MAX} characters or fewer`),
  description: text("Summary")
    .trim()
    .min(20, "Summary must be at least 20 characters")
    .max(DESCRIPTION_MAX, `Summary must be ${DESCRIPTION_MAX} characters or fewer`),
  category: text("Category").min(1, "Please select a category"),
  image: z
    .instanceof(File, { message: "Please upload an image" })
    .refine((file) => file.size > 0, "Please upload an image")
    .refine((file) => file.size <= MAX_IMAGE_BYTES, "Image must be 5 MB or smaller")
    .refine(
      (file) => ACCEPTED_IMAGE_TYPES.includes(file.type),
      "Image must be a JPG, PNG, GIF or WebP",
    ),
  pitch: text("Story").trim().min(10, "The story must be at least 10 characters"),
});

/**
 * Editing a story: the same rules, except a new cover image is optional — the
 * story keeps the one it has unless another is chosen.
 */
export const newsEditSchema = newsFormSchema.extend({
  image: newsFormSchema.shape.image.optional(),
});

/**
 * A file input that was left empty still submits a zero-byte File. Treat that
 * as "nothing chosen" so the optional rule above can apply.
 */
export const pickedFile = (value: unknown): File | undefined =>
  value instanceof File && value.size > 0 ? value : undefined;

export const categorySchema = z.object({
  title: text("Title")
    .trim()
    .min(2, "Title must be at least 2 characters")
    .max(CATEGORY_TITLE_MAX, `Title must be ${CATEGORY_TITLE_MAX} characters or fewer`),
  description: z
    .string()
    .max(
      CATEGORY_DESCRIPTION_MAX,
      `Description must be ${CATEGORY_DESCRIPTION_MAX} characters or fewer`,
    )
    .optional(),
});

/**
 * One message per field. `flatten().fieldErrors` yields an array per field;
 * the forms were casting that to a string and rendering every message run
 * together with no separator.
 */
export const firstFieldErrors = (error: z.ZodError): Record<string, string> => {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "");
    // Issues arrive in rule order, so the first one per field wins.
    if (field && !(field in result)) result[field] = issue.message;
  }
  return result;
};
