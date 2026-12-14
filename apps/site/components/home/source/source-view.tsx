"use client";
import { useEffect, useMemo, useRef } from "react";
import { SourceScroller } from "./source-lines";
import { createSourceReveal, type SourceReveal } from "./source-reveal";
import { sourceLines } from "./source-runs";

export interface SourceViewProps {
  source: string;
  /** packSource(source), computed at build time in hero-examples.ts. */
  runs: readonly number[];
  /** Characters of `source` received so far. */
  received: number;
  /** The replay counter: a new run scrolls back to the top and follows the tail again. */
  run: number;
  /** Follows the stream's tail ("Follow streaming content" in Demo settings). */
  follow: boolean;
}

/**
 * The landing demo's read-only source: a static highlighted view in a native scroller, revealed
 * by stream offset. It replaces Monaco on the landing page; the playground and docs keep it.
 */
export function SourceView({
  source,
  runs,
  received,
  run,
  follow,
}: SourceViewProps) {
  const lines = useMemo(() => sourceLines(source, runs), [source, runs]);
  const scroller = useRef<HTMLDivElement>(null);
  const code = useRef<HTMLElement>(null);
  const reveal = useRef<SourceReveal | null>(null);
  useEffect(() => {
    if (!scroller.current || !code.current) return;
    const controller = createSourceReveal(
      scroller.current,
      code.current,
      lines,
    );
    reveal.current = controller;
    return () => {
      reveal.current = null;
      controller.dispose();
    };
  }, [lines]);
  useEffect(() => {
    reveal.current?.setFollow(follow);
  }, [follow, lines]);
  useEffect(() => {
    reveal.current?.resume();
  }, [run, lines]);
  useEffect(() => {
    reveal.current?.update(received);
  }, [received, lines]);
  return (
    <SourceScroller
      lines={lines}
      label="Incoming DIL source"
      scrollerRef={scroller}
      codeRef={code}
    />
  );
}
