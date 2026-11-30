import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url'

import { dataset, projectId } from '../env'
import { isAllowedImageSrc } from '@/lib/images'

const builder = createImageUrlBuilder({ projectId, dataset })

export const urlFor = (source: SanityImageSource) => {
  return builder.image(source)
}

/**
 * Safely resolve a news image to a URL string, regardless of whether it is a
 * Sanity image asset (new schema) or a plain URL string (legacy schema).
 * Returns null when nothing usable is present.
 */
export const resolveImageUrl = (
  source: unknown,
  opts?: { width?: number; height?: number },
): string | null => {
  if (!source) return null;
  // Legacy documents store a bare URL string pointing at an arbitrary host.
  // Anything outside the optimiser allowlist is dropped so the caller renders a
  // fallback instead of crashing the page.
  if (typeof source === "string") {
    return isAllowedImageSrc(source) ? source : null;
  }
  if (typeof source === "object") {
    try {
      let b = builder.image(source as SanityImageSource);
      if (opts?.width) b = b.width(opts.width);
      if (opts?.height) b = b.height(opts.height);
      // Let Sanity pick the format (WebP/AVIF where the browser supports it).
      // Story covers are often multi-megabyte PNG screenshots; served as PNG
      // they were slow enough to time out the image optimiser on first load.
      return b.auto("format").url();
    } catch {
      return null;
    }
  }
  return null;
};
