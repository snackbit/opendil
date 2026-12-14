import { useEffect, useRef, type RefObject } from "react";

export interface PreviewFollowOptions {
  /**
   * When a followed stream comes to rest, scroll back to the top instead of staying at the end,
   * unless the reader has scrolled. The landing demo uses it so its controls and first results
   * are what a visitor sees.
   */
  restAtTop?: boolean;
}

/** Follow the landing preview's own scroll pane, retaining a manual pause until replay. */
export function usePreviewFollow(
  root: RefObject<HTMLElement | null>,
  run: number,
  streaming: boolean,
  enabled = true,
  behavior: "instant" | "smooth" = "instant",
  padding = 0,
  { restAtTop = false }: PreviewFollowOptions = {},
) {
  const paused = useRef(false);
  const started = useRef(false);
  useEffect(() => {
    paused.current = false;
    started.current = false;
  }, [run]);
  useEffect(() => {
    const element = root.current;
    if (!element || !enabled) return;
    if (streaming) started.current = true;
    else if (restAtTop && started.current && !paused.current) {
      // Following ends here, so later growth (progressive reveal) leaves the pane at the top.
      // A focused control inside the pane (also in the renderer's shadow root) keeps its place.
      started.current = false;
      if (!element.matches(":focus-within"))
        element.scrollTo({
          top: 0,
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
        });
    }
    let frame = 0;
    const update = () => {
      if (frame || paused.current || !started.current) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        element.scrollTo({ top: element.scrollHeight + padding, behavior });
      });
    };
    const pause = () => {
      paused.current = true;
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const pointer = (event: PointerEvent) => {
      if (
        event.target === element &&
        event.clientX >= element.getBoundingClientRect().right - 16
      )
        pause();
    };
    const key = (event: KeyboardEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest(
          'input, textarea, button, [role="slider"], [role="radio"]',
        )
      )
        return;
      if (
        [
          "PageUp",
          "PageDown",
          "Home",
          "End",
          "ArrowUp",
          "ArrowDown",
          " ",
        ].includes(event.key)
      )
        pause();
    };
    const observer = new ResizeObserver(update);
    observer.observe(element);
    // The renderer can mount its host after this effect (a suspended lazy chunk on the first
    // replay), and a resize of the pane itself never reports growing content, so every child
    // is observed as it arrives.
    const observeContent = () => {
      for (const child of element.children) observer.observe(child);
    };
    const children = new MutationObserver(observeContent);
    children.observe(element, { childList: true });
    observeContent();
    element.addEventListener("wheel", pause, { passive: true });
    element.addEventListener("touchmove", pause, { passive: true });
    element.addEventListener("pointerdown", pointer);
    element.addEventListener("keydown", key);
    update();
    return () => {
      observer.disconnect();
      children.disconnect();
      cancelAnimationFrame(frame);
      element.removeEventListener("wheel", pause);
      element.removeEventListener("touchmove", pause);
      element.removeEventListener("pointerdown", pointer);
      element.removeEventListener("keydown", key);
    };
  }, [root, run, streaming, enabled, behavior, padding, restAtTop]);
}
