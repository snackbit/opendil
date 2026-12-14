import { sourceTokenClasses, type SourceLine } from "./source-runs";

/** The line box and the vertical padding of .od-source-view pre (source-view.css). */
const lineHeight = 21;
const padding = 16;
const upcoming = "od-code-upcoming";
const navigationKeys = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
]);

export interface SourceReveal {
  /** Shows the first `received` characters at full opacity and the rest as upcoming text. */
  update(received: number): void;
  /** Scrolls back to the top and follows the tail again, as after a replay. */
  resume(): void;
  /**
   * Turns tail following on or off ("Follow streaming content" in Demo settings). Turning it back
   * on mid-stream follows from the next update, unless the reader has scrolled since the replay.
   */
  setFollow(enabled: boolean): void;
  /** Restores the fully received markup and removes the listeners. */
  dispose(): void;
}

/**
 * Reveals a streamed source inside SourceLines markup without React updates. Each update touches
 * only the line at the stream position: lines before it are plain, lines after it carry the
 * upcoming class, and the current line is split into received and upcoming parts with a caret.
 * The scroller follows the tail by setting scrollTop from line numbers, never reading layout, and
 * yields for good as soon as the reader wheels, touches, clicks or scrolls with the keyboard.
 */
export function createSourceReveal(
  scroller: HTMLElement,
  code: HTMLElement,
  lines: readonly SourceLine[],
): SourceReveal {
  const count = lines.length;
  const elements = Array.from(code.children) as HTMLElement[];
  const starts: number[] = [];
  let length = -1;
  for (const line of lines) {
    starts.push(length + 1);
    length += 1 + line.reduce((sum, segment) => sum + segment.text.length, 0);
  }
  // `boundary` is the line holding the stream position, `count` once everything has arrived.
  let boundary = count;
  let received = length;
  let following = true;
  let enabled = true;
  let top = 0;
  let viewHeight = scroller.clientHeight;

  const lineAt = (offset: number) => {
    let low = 0;
    let high = count - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if ((starts[middle] ?? 0) <= offset) low = middle;
      else high = middle - 1;
    }
    return low;
  };
  const piece = (token: number, text: string, later: boolean) => {
    const className = [sourceTokenClasses[token], later ? upcoming : ""]
      .filter(Boolean)
      .join(" ");
    if (!className) return document.createTextNode(text);
    const span = document.createElement("span");
    span.className = className;
    span.textContent = text;
    return span;
  };
  /** Rebuilds a line, split at `local` characters, or whole when `local` is null. */
  const fill = (index: number, local: number | null) => {
    const element = elements[index];
    if (!element) return;
    const nodes: Node[] = [];
    let at = 0;
    let caret = local === null;
    const addCaret = () => {
      const node = document.createElement("span");
      node.className = "od-source-caret";
      node.setAttribute("aria-hidden", "true");
      nodes.push(node);
      caret = true;
    };
    for (const { token, text } of lines[index] ?? []) {
      const end = at + text.length;
      if (local === null || end <= local) nodes.push(piece(token, text, false));
      else {
        const cut = Math.max(0, local - at);
        if (cut > 0) nodes.push(piece(token, text.slice(0, cut), false));
        if (!caret) addCaret();
        nodes.push(piece(token, text.slice(cut), true));
      }
      at = end;
    }
    if (!caret) addCaret();
    // The line break stays plain text, so no upcoming element is ever empty.
    if (index < count - 1) nodes.push(document.createTextNode("\n"));
    element.replaceChildren(...nodes);
  };
  /** Scrolls the tail to `line`; past the end (`count`) it shows the last line. */
  const follow = (line: number) => {
    if (!following || !enabled) return;
    const margin = viewHeight > 200 ? 2 : 0;
    const target =
      padding +
      (Math.min(line, count - 1) + 1 + margin) * lineHeight -
      viewHeight;
    if (target <= top) return;
    top = target;
    scroller.scrollTop = target;
  };
  const update = (offset: number) => {
    const next = Math.max(0, Math.min(length, offset));
    if (next === received) return;
    received = next;
    const line = next >= length ? count : lineAt(next);
    if (line !== boundary) {
      const previous = elements[boundary];
      if (previous) {
        fill(boundary, null);
        previous.removeAttribute("data-current");
      }
      for (let index = line + 1; index <= boundary && index < count; index++)
        elements[index]?.classList.add(upcoming);
      for (let index = boundary + 1; index <= line && index < count; index++)
        elements[index]?.classList.remove(upcoming);
      boundary = line;
      elements[line]?.setAttribute("data-current", "");
    }
    if (line < count) fill(line, next - (starts[line] ?? 0));
    follow(line);
  };

  const stop = () => {
    following = false;
  };
  const key = (event: KeyboardEvent) => {
    if (navigationKeys.has(event.key)) stop();
  };
  const resize = new ResizeObserver(() => {
    viewHeight = scroller.clientHeight;
  });
  resize.observe(scroller);
  scroller.addEventListener("wheel", stop, { passive: true });
  scroller.addEventListener("touchstart", stop, { passive: true });
  scroller.addEventListener("pointerdown", stop);
  scroller.addEventListener("keydown", key);
  return {
    update,
    resume() {
      following = true;
      top = 0;
      scroller.scrollTop = 0;
    },
    setFollow(value) {
      enabled = value;
    },
    dispose() {
      resize.disconnect();
      scroller.removeEventListener("wheel", stop);
      scroller.removeEventListener("touchstart", stop);
      scroller.removeEventListener("pointerdown", stop);
      scroller.removeEventListener("keydown", key);
      update(length);
    },
  };
}
