"use client";

import { useEffect, useRef } from "react";

/**
 * A thin bar under the navbar that fills as the article is read. On a long
 * story it answers "how much is left?" without scrolling to find out.
 *
 * The width is written straight to the element rather than held in React
 * state: scrolling fires many times a second and none of it needs a re-render.
 */
const ReadingProgress = ({ targetId }: { targetId: string }) => {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const target = document.getElementById(targetId);
    const bar = barRef.current;
    if (!target || !bar) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const { top, height } = target.getBoundingClientRect();
      const distance = height - window.innerHeight;
      // An article shorter than the screen has nothing to track.
      const progress = distance > 0 ? Math.min(1, Math.max(0, -top / distance)) : 0;
      bar.style.transform = `scaleX(${progress})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [targetId]);

  return <div ref={barRef} className="reading-progress" aria-hidden="true" />;
};

export default ReadingProgress;
