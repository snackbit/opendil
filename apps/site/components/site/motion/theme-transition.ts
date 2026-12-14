import { flushSync } from "react-dom";

/*
 * Marks <html> while the theme reveal runs, for the rules in motion.css. It is deliberately not
 * `class` or `data-theme`: useSiteTheme and the Monaco theme observer watch those, and a change
 * here must not re-theme anything.
 */
const revealAttribute = "data-od-theme-reveal";
const revealDuration = 380;
/*
 * Generated interfaces in iframes receive the theme by message after React commits, so the new
 * snapshot would briefly show them in the old theme. They give no acknowledgement, so the update
 * waits a fixed, short time, and only on pages that have a frame.
 */
const frameSettleDelay = 50;

let activeReveal: ViewTransition | null = null;

/** Radius of a circle centred at (x, y) that covers the whole width × height viewport. */
export function revealRadius(
  x: number,
  y: number,
  width: number,
  height: number,
) {
  return Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
}

/**
 * Applies a theme change (next-themes' setTheme) behind a circular reveal that grows from the
 * centre of `origin`, the toggle button. Without the View Transitions API, or under reduced
 * motion, the theme switches at once. React must not run its own view transition for this:
 * next-themes writes the <html> class in an effect, so flushSync commits it, effect included,
 * inside the browser's update callback, before the new snapshot is taken.
 */
export function switchTheme(apply: () => void, origin: Element) {
  if (
    typeof document.startViewTransition !== "function" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    apply();
    return;
  }
  const root = document.documentElement;
  const box = origin.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = revealRadius(x, y, window.innerWidth, window.innerHeight);
  root.setAttribute(revealAttribute, "");
  const transition = document.startViewTransition(async () => {
    flushSync(apply);
    if (document.querySelector("iframe"))
      await new Promise((resolve) => setTimeout(resolve, frameSettleDelay));
  });
  activeReveal = transition;
  transition.ready
    .then(() => {
      root.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: revealDuration,
          easing: "cubic-bezier(0.4, 0, 0.2, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    })
    // A navigation, or a click forwarded below, skips this transition; the theme still applies.
    .catch(() => {});
  document.addEventListener("click", forwardClick, true);
  const finish = () => {
    // A newer reveal may already own the attribute.
    if (activeReveal !== transition) return;
    activeReveal = null;
    document.removeEventListener("click", forwardClick, true);
    root.removeAttribute(revealAttribute);
  };
  transition.finished.then(finish, finish);
}

/*
 * While a view transition runs, the browser hit-tests its pseudo-element tree, so every click
 * lands on <html> and the live page never sees it. During the reveal, a click ends the
 * animation and is replayed on the control under the pointer once the live page is back.
 */
function forwardClick(event: MouseEvent) {
  const transition = activeReveal;
  if (
    !transition ||
    !event.isTrusted ||
    event.target !== document.documentElement
  )
    return;
  const { clientX: x, clientY: y } = event;
  transition.skipTransition();
  const replay = () =>
    requestAnimationFrame(() => {
      const target = document.elementFromPoint(x, y)?.closest("a, button");
      if (target instanceof HTMLElement) target.click();
    });
  transition.finished.then(replay, replay);
}

/**
 * Sets the browser's toolbar tint to the painted canvas. The root layout declares one
 * theme-color per OS colour scheme; once a visitor picks the other theme, both must show the
 * active one. --od-canvas in tokens.css is the source, so the colours live in one place.
 */
export function syncThemeColor() {
  const canvas = getComputedStyle(document.documentElement)
    .getPropertyValue("--od-canvas")
    .trim();
  if (!canvas) return;
  for (const meta of document.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]',
  ))
    meta.content = canvas;
}
