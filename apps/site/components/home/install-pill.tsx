"use client";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";
import { CopyButton } from "./copy-button";

const install = "npm install @snackbit/opendil react react-dom";
const copyAssets = "npx opendil copy-assets --out public/opendil";

/**
 * The hero's install region. Its label and "Copy code" button are the landing page's install
 * entry point (tests/e2e/hero.spec.ts); the closing card uses InstallSample with its own label.
 * The second command opens from a native disclosure as an overlay, so it works without
 * JavaScript and never moves the demo frame; only copying needs JavaScript. With JavaScript it
 * also closes like a popover: on Escape, on a press outside the pill, and when focus leaves it.
 */
export function InstallPill() {
  const pill = useRef<HTMLElement>(null);
  const more = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const root = pill.current;
    const details = more.current;
    if (!root || !details) return;
    const outside = (target: EventTarget | null) =>
      !(target instanceof Node && root.contains(target));
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !details.open) return;
      details.open = false;
      details.querySelector("summary")?.focus();
    };
    const press = (event: PointerEvent) => {
      if (details.open && outside(event.target)) details.open = false;
    };
    // A press on the panel's text blurs to nothing; only focus moving elsewhere closes it.
    const blur = (event: FocusEvent) => {
      if (details.open && event.relatedTarget && outside(event.relatedTarget))
        details.open = false;
    };
    root.addEventListener("keydown", key);
    root.addEventListener("focusout", blur);
    document.addEventListener("pointerdown", press);
    return () => {
      root.removeEventListener("keydown", key);
      root.removeEventListener("focusout", blur);
      document.removeEventListener("pointerdown", press);
    };
  }, []);
  return (
    <section
      ref={pill}
      className="od-install-pill od-glass od-glass-edge"
      aria-label="Install OpenDIL"
    >
      <span className="od-install-prompt" aria-hidden="true">
        $
      </span>
      <code className="od-install-command">{install}</code>
      <details ref={more} className="od-install-more">
        <summary>
          <span className="od-install-more-label">2 commands</span>
          <ChevronDown size={12} aria-hidden="true" />
        </summary>
        <div className="od-install-more-panel od-glass-edge">
          <ol>
            <li>
              <code>{install}</code>
            </li>
            <li>
              <code>{copyAssets}</code>
            </li>
          </ol>
          <p>
            <code>copy-assets</code> is only required for iframe isolation.
          </p>
        </div>
      </details>
      <CopyButton text={install + "\n" + copyAssets} />
    </section>
  );
}
