"use client";
import { useCallback, type HTMLAttributes, type ReactNode } from "react";

/**
 * A block whose CSS entrance plays once, the first time it enters the viewport: the landing
 * sections' reveal and lights (backdrop.css) and the runtime diagram's fill (sections.css). The
 * ref marks the page with html.js and sets data-motion="armed" (the hidden start state); the
 * observer switches it to "play". The CSS applies both only under html.js, on screen and without
 * a reduced-motion preference. The server markup has neither, so the block shows its final state
 * without JavaScript. No React state changes, so nothing re-renders.
 */
export function PlayOnce({
  as: Tag = "div",
  threshold = 0,
  rootMargin = "0px 0px -12% 0px",
  children,
  ...props
}: HTMLAttributes<HTMLElement> & {
  as?: "article" | "div" | "section";
  /** Share of the block that must be visible before it plays. */
  threshold?: number;
  /** The default plays a section once its top is 12% of the viewport above the bottom edge. */
  rootMargin?: string;
  children: ReactNode;
}) {
  const arm = useCallback(
    (element: HTMLElement | null) => {
      if (!element || element.dataset.motion === "play") return;
      document.documentElement.classList.add("js");
      if (!element.dataset.motion) {
        // Already on screen at hydration (a reload with restored scroll, a slow load): keep the
        // final state rather than blanking it and replaying.
        if (element.getBoundingClientRect().top < window.innerHeight) return;
        element.dataset.motion = "armed";
      }
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          element.dataset.motion = "play";
          observer.disconnect();
        },
        { threshold, rootMargin },
      );
      observer.observe(element);
      return () => observer.disconnect();
    },
    [threshold, rootMargin],
  );
  return (
    <Tag ref={arm} {...props}>
      {children}
    </Tag>
  );
}
