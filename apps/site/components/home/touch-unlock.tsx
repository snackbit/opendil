"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** How long the hint stays after a swipe over the locked source. */
const hintDuration = 1600;

/**
 * On narrow touch screens (hero-frame.css), the wrapped source scroller lets swipes through to
 * the page until it is tapped. The tap unlocks it for scrolling; a touch anywhere else locks it again.
 * A swipe over the locked source, the moment it scrolls the page instead of the code, briefly
 * shows a hint. Keyboard and mouse users are unaffected.
 */
export function TouchUnlock({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [unlocked, setUnlocked] = useState(false);
  useEffect(() => {
    const element = root.current;
    if (unlocked || !element) return;
    let timer = 0;
    const hint = () => {
      element.dataset.hint = "";
      clearTimeout(timer);
      timer = window.setTimeout(
        () => delete element.dataset.hint,
        hintDuration,
      );
    };
    element.addEventListener("touchmove", hint, { passive: true });
    return () => {
      element.removeEventListener("touchmove", hint);
      clearTimeout(timer);
      delete element.dataset.hint;
    };
  }, [unlocked]);
  useEffect(() => {
    if (!unlocked) return;
    const lock = (event: PointerEvent) => {
      if (
        !(event.target instanceof Node) ||
        !root.current?.contains(event.target)
      )
        setUnlocked(false);
    };
    document.addEventListener("pointerdown", lock, true);
    return () => document.removeEventListener("pointerdown", lock, true);
  }, [unlocked]);
  return (
    // Only touch input needs the tap; the scroller inside stays keyboard reachable.
    <div
      ref={root}
      className="od-touch-unlock"
      data-unlocked={unlocked || undefined}
      onClick={() => setUnlocked(true)}
    >
      {children}
      <span className="od-touch-unlock-hint" aria-hidden="true">
        Tap to scroll code
      </span>
    </div>
  );
}
