"use client";

import { useEffect, useRef } from "react";

// The explainer (public/wtc-explainer.mp4), rendered from the HyperFrames
// project in video/ (source, BRIEF.md, SPEC.md, REVIEW.md; video/deliver.sh
// writes the mp4, without its first 12 s, and the poster). It autoplays muted and loops; with reduced
// motion it stays paused on the poster.

export function DemoVideo() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      v.pause();
      v.removeAttribute("autoplay");
    }
  }, []);

  return (
    <video
      ref={ref}
      autoPlay
      muted
      loop
      playsInline
      controls
      preload="metadata"
      poster="/wtc-explainer-poster.jpg"
      width={1920}
      height={1080}
      aria-label="Explainer: four AI agents each get a worktree with its own Docker Compose stack and ports, run side by side, the winner is promoted into main, and clean-up removes the other worktrees but keeps the one with uncommitted changes"
      data-reveal
      style={{ ["--i" as string]: 2 }}
    >
      <source src="/wtc-explainer.mp4" type="video/mp4" />
      Your browser cannot play this video. <a href="/wtc-explainer.mp4">Download the explainer (MP4, 4 MB)</a>.
    </video>
  );
}
