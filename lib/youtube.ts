/**
 * YouTube links come in several shapes. This pulls the 11-character video id
 * out of any of them, or returns null for anything that is not a YouTube
 * video link:
 *
 *   https://www.youtube.com/watch?v=ID      https://youtu.be/ID
 *   https://www.youtube.com/shorts/ID       https://www.youtube.com/embed/ID
 *   https://www.youtube.com/live/ID         https://m.youtube.com/watch?v=ID
 */
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

export const youtubeId = (url?: string | null): string | null => {
  if (!url) return null;

  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^(www\.|m\.|music\.)/, "");
  let id: string | null = null;

  if (host === "youtu.be") {
    id = parsed.pathname.split("/")[1] ?? null;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (parsed.pathname === "/watch") {
      id = parsed.searchParams.get("v");
    } else {
      const [, kind, value] = parsed.pathname.split("/");
      if (["shorts", "embed", "live", "v"].includes(kind)) id = value ?? null;
    }
  }

  return id && VIDEO_ID.test(id) ? id : null;
};

/**
 * The video's own thumbnail, used as the cover when a vlog has no image of
 * its own. `hqdefault` exists for every video; the sharper `maxresdefault`
 * is missing for many, and a missing one cannot be detected in advance.
 */
export const youtubeThumbnail = (url?: string | null): string | null => {
  const id = youtubeId(url);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
};

/**
 * Thumbnails for showing a video as a picture on the site.
 *
 * `hqdefault` is 4:3 with black bars baked in above and below, which showed
 * on the cards. The widescreen `maxresdefault` has none but does not exist
 * for every video, so it is tried first with the small widescreen
 * `mqdefault` (which always exists) as the fallback.
 */
export const youtubeCover = (
  url?: string | null,
): { src: string; fallbackSrc: string } | null => {
  const id = youtubeId(url);
  return id
    ? {
        src: `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
        fallbackSrc: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
      }
    : null;
};
