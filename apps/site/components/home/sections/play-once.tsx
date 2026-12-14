"use client";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * A figure whose CSS entrance plays once, the first time it enters the viewport. Hydration sets
 * data-motion="armed" (the hidden start state) and the observer switches it to "play"; the CSS
 * applies both only without a reduced-motion preference. The server markup has no attribute, so
 * the figure shows its final state without JavaScript.
 */
export function PlayOnce({
  className,
  label,
  children,
}: {
  className: string;
  label: string;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element || element.dataset.motion === "play") return;
    // Already on screen at hydration (a reload with restored scroll, a slow load): keep the
    // final state rather than blanking it and replaying.
    if (element.getBoundingClientRect().top < window.innerHeight) return;
    element.dataset.motion = "armed";
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        element.dataset.motion = "play";
        observer.disconnect();
      },
      { threshold: 0.4 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div className={className} ref={root} role="figure" aria-label={label}>
      {children}
    </div>
  );
}
