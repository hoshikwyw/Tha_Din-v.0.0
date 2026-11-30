"use client";

import Image, { ImageProps } from "next/image";
import { useState } from "react";
import { isAllowedImageSrc } from "@/lib/images";

const svg = (body: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48' fill='none' stroke='#8a8a8a' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'>${body}</svg>`,
  )}`;

/**
 * Placeholders are transparent line drawings in a mid grey, so whatever
 * surface sits behind them shows through. The old one was a solid light-grey
 * block with "Image unavailable" written on it, which glared on the dark
 * theme and was unreadable at card size.
 */
const FALLBACKS = {
  /** A picture frame, for story images. */
  image: svg(
    "<rect x='14' y='16' width='20' height='16' rx='2'/><circle cx='20' cy='22' r='1.6'/><path d='M14 29l5-5 4 4 3-3 8 7'/>",
  ),
  /** A person, for author avatars. */
  avatar: svg("<circle cx='24' cy='19' r='6'/><path d='M12 39c1.5-6 6-9 12-9s10.500 3 12 9'/>"),
};

type Props = Omit<ImageProps, "src" | "alt"> & {
  src?: string | null;
  alt?: string;
  /** Which placeholder to show when there is no usable image. */
  variant?: keyof typeof FALLBACKS;
  /** A second address to try if the first fails, before the placeholder. */
  fallbackSrc?: string | null;
};

const ImageWithFallback = ({
  src,
  alt,
  variant = "image",
  fallbackSrc,
  className,
  ...rest
}: Props) => {
  // How many addresses have failed so far: 0 = showing `src`, 1 = showing
  // `fallbackSrc`, 2 = showing the placeholder.
  const [failures, setFailures] = useState(0);

  // A src on a host missing from `remotePatterns` makes next/image throw during
  // render, so each candidate is screened here rather than left to the runtime
  // error.
  const candidates = [src, fallbackSrc].filter((candidate) => isAllowedImageSrc(candidate));
  const current = candidates[failures] ?? null;
  const usable = current !== null;

  return (
    <Image
      {...rest}
      src={usable ? (current as string) : FALLBACKS[variant]}
      alt={alt ?? ""}
      onError={() => setFailures((count) => count + 1)}
      unoptimized={!usable}
      // The placeholder is a small drawing: centre it rather than stretching
      // it to cover the box the way a photo would be.
      className={usable ? className : `${className ?? ""} bg-muted !object-contain`}
    />
  );
};

export default ImageWithFallback;
