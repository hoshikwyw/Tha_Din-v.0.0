"use client";

import { Play } from "lucide-react";
import { useState } from "react";

import ImageWithFallback from "@/components/shared/ImageWithFallback";

/**
 * A YouTube video that costs nothing until it is played.
 *
 * YouTube's real player is roughly half a megabyte of script, loaded whether
 * or not anyone presses play. This shows the thumbnail and a play button
 * instead, and only swaps in the player on the click. It also uses YouTube's
 * no-cookie domain, so nothing is set for readers who never watch.
 */
const YouTubePlayer = ({
  videoId,
  title,
  poster,
}: {
  videoId: string;
  title: string;
  /** The post's own cover image; the video's thumbnail is used otherwise. */
  poster?: string | null;
}) => {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <iframe
        className="absolute inset-0 h-full w-full"
        src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
      />
    );
  }

  return (
    <button
      type="button"
      className="youtube-player_poster group"
      onClick={() => setPlaying(true)}
      aria-label={`Play video: ${title}`}
    >
      <ImageWithFallback
        src={poster ?? `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`}
        // Not every video has the large thumbnail; this one always exists.
        fallbackSrc={`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`}
        alt=""
        fill
        sizes="(max-width: 704px) 100vw, 704px"
        className="object-cover"
        priority
      />
      <span className="youtube-player_button" aria-hidden="true">
        <Play className="size-7 translate-x-[2px]" fill="currentColor" strokeWidth={0} />
      </span>
    </button>
  );
};

export default YouTubePlayer;
