import "./source-view.css";
import { memo, type Ref } from "react";
import { sourceTokenClasses, type SourceLine } from "./source-runs";

/**
 * The highlighted lines of the static source view, one block per line with its line break inside,
 * so the text content equals the source and stream offsets map 1:1 to text positions.
 *
 * Memoized and rendered once per source: source-reveal.ts edits these nodes directly while the
 * stream runs, so React must not reconcile them again.
 */
const SourceLines = memo(function SourceLines({
  lines,
}: {
  lines: readonly SourceLine[];
}) {
  return lines.map((line, index) => (
    <span className="od-source-line" key={index}>
      {line.map(({ token, text }, segment) => {
        const className = sourceTokenClasses[token];
        return className ? (
          <span className={className} key={segment}>
            {text}
          </span>
        ) : (
          text
        );
      })}
      {index < lines.length - 1 ? "\n" : null}
    </span>
  ));
});

/**
 * A keyboard-scrollable region with numbered, highlighted lines. Rendered on the server for the
 * landing demo's poster (hero-preview.tsx) and on the client by SourceView.
 */
export function SourceScroller({
  lines,
  label,
  scrollerRef,
  codeRef,
}: {
  lines: readonly SourceLine[];
  label: string;
  scrollerRef?: Ref<HTMLDivElement> | undefined;
  codeRef?: Ref<HTMLElement> | undefined;
}) {
  return (
    <div
      ref={scrollerRef}
      className="od-source-view"
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      <pre>
        <code ref={codeRef}>
          <SourceLines lines={lines} />
        </code>
      </pre>
    </div>
  );
}
