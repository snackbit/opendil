"use client";
import { SkipForward, Undo2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { unpackOffsets } from "@/components/playback/replay-delivery";
import { DemoRenderer } from "@/components/playback/demo-renderer";
import { DemoSettings } from "@/components/playback/demo-settings";
import { PlaybackControls } from "@/components/playback/playback-controls";
import { useDemoOptions } from "@/components/playback/use-demo-options";
import { usePreviewFollow } from "@/components/playback/use-preview-follow";
import { useReplay } from "@/components/playback/use-replay";
import { useSiteTheme } from "@/components/site/site-theme";
import { ExamplePicker } from "@/components/workbench/example-picker";
import { StreamingWorkbench } from "@/components/workbench/streaming-workbench";
import {
  featuredExamples,
  type ExampleDefinition,
} from "@/lib/examples/catalog";
import type { HeroExample } from "./hero-examples";
import { HeroCaption } from "./hero-poster";
import { SourceView } from "./source/source-view";
import {
  publishStream,
  resetStream,
  type StreamTrigger,
} from "./stream-signal";
import { TouchUnlock } from "./touch-unlock";

// Phones show the playback buttons icon-only, so Finish and Reset get icons apart from Replay's.
const playbackIcons = {
  finish: <SkipForward size={14} />,
  reset: <Undo2 size={14} />,
};

/*
 * Slower than the playground's DEMO_TOKEN_RATE: the landing stream should still be running while
 * a visitor reads the headline and reaches for the slider (team-budget takes about 9s).
 */
const HERO_TOKEN_RATE = 60;

export interface HeroDemoProps {
  /** Source, token data and highlighting runs for every featured example, keyed by id. */
  examples: Readonly<Record<string, HeroExample>>;
  /** The example shown first, also by the poster. */
  initial: string;
}

/**
 * The landing preview: replays a featured example into a live renderer next to its source.
 * Loaded only through hero-preview.tsx, so the renderer stays out of the page chunk. The source
 * pane is a static highlighted view (source/), so the landing page never loads Monaco.
 */
export function HeroDemo({ examples, initial }: HeroDemoProps) {
  const [id, setId] = useState(initial);
  const [rate, setRate] = useState(HERO_TOKEN_RATE);
  // StreamingExample remounts per example, so the stream signal resets only when the demo leaves.
  useEffect(() => resetStream, []);
  const example =
    featuredExamples.find((item) => item.id === id) ?? featuredExamples[0];
  const entry = example && examples[example.id];
  if (!example || !entry) throw new Error("Missing hero example " + id);
  return (
    <StreamingExample
      key={example.id}
      example={example}
      source={entry.source}
      offsets={entry.offsets}
      runs={entry.runs}
      examples={examples}
      onExample={setId}
      initialRate={rate}
      onRate={setRate}
    />
  );
}

function StreamingExample({
  example,
  source,
  offsets,
  runs,
  examples,
  onExample,
  initialRate,
  onRate,
}: {
  example: ExampleDefinition;
  source: string;
  offsets: string;
  runs: readonly number[];
  examples: Readonly<Record<string, HeroExample>>;
  onExample: (id: string) => void;
  initialRate: number;
  onRate: (rate: number) => void;
}) {
  const known = useMemo(() => unpackOffsets(offsets), [offsets]);
  const replay = useReplay(source, example.id, initialRate, known);
  const options = useDemoOptions();
  const appearance = useSiteTheme();
  const detail = useCallback(
    (item: ExampleDefinition) => {
      const count = examples[item.id]?.tokens;
      if (count === undefined)
        throw new Error("Missing token count for " + item.id);
      return count.toLocaleString("en-US") + " tok";
    },
    [examples],
  );
  const {
    replay: beginReplay,
    reset: resetReplay,
    finish,
    pause,
    run,
    offset,
    running,
    preparing,
    tokensPerSecond,
    setTokensPerSecond,
  } = replay;
  const rateChange = useCallback(
    (value: number) => {
      setTokensPerSecond(value);
      onRate(value);
    },
    [setTokensPerSecond, onRate],
  );
  const [showAll, setShowAll] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const root = useRef<HTMLDivElement>(null),
    started = useRef(showAll),
    trigger = useRef<StreamTrigger | undefined>(undefined);
  const start = useCallback(
    (cause: StreamTrigger) => {
      started.current = true;
      trigger.current = cause;
      setShowAll(false);
      beginReplay();
    },
    [beginReplay],
  );
  const play = useCallback(() => start("replay"), [start]);
  const show = useCallback(() => {
    started.current = true;
    setShowAll(true);
    finish();
  }, [finish]);
  const reset = useCallback(() => {
    started.current = true;
    setShowAll(true);
    resetReplay(source.length);
  }, [resetReplay, source.length]);
  // Start the replay once the preview scrolls into view.
  useEffect(() => {
    const element = root.current;
    if (!element || started.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !started.current) {
          start("view");
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [start]);
  const received = showAll ? source.length : run > 0 ? offset : 0;
  const done = received === source.length;
  // The replay rate and the example picker count tokens. Character lengths
  // vary across tokens, especially around indentation and Unicode.
  const fraction = done
    ? 1
    : replay.benchmark
      ? received / source.length
      : known.indexOf(received) / (known.length - 1);
  useEffect(() => {
    publishStream({
      fraction,
      running: running && !done,
      run,
      exampleId: example.id,
      ...(run > 0 && trigger.current ? { trigger: trigger.current } : {}),
    });
  }, [fraction, running, done, run, example.id]);
  const output = useRef<HTMLDivElement>(null);
  usePreviewFollow(
    output,
    run,
    !done,
    options.autoScroll,
    options.scrollBehavior,
    options.scrollPadding,
    { restAtTop: true },
  );
  return (
    <StreamingWorkbench
      className="od-hero-workbench"
      rootRef={root}
      outputRef={output}
      scrollPadding={options.scrollPadding}
      fraction={fraction}
      run={run}
      selection={
        <>
          <ExamplePicker
            value={example.id}
            onChange={onExample}
            items={featuredExamples}
            label="Demo example"
            compact
            filename
            detail={detail}
          />
          <HeroCaption />
        </>
      }
      actions={
        <>
          <PlaybackControls
            rate={tokensPerSecond}
            onRate={rateChange}
            running={running}
            complete={done}
            canPause={run !== 0}
            preparing={preparing}
            onPause={pause}
            onReplay={play}
            onFinish={show}
            onReset={reset}
            icons={playbackIcons}
          />
          <DemoSettings
            {...options}
            tokensPerSecond={tokensPerSecond}
            onRate={rateChange}
            benchmark={replay.benchmark}
            stressSpeed={replay.stressSpeed}
            onStress={replay.setStressSpeed}
            customization={false}
          />
        </>
      }
      source={
        <TouchUnlock>
          <SourceView
            source={source}
            runs={runs}
            received={received}
            run={run}
            follow={options.autoScroll}
          />
        </TouchUnlock>
      }
      preview={
        <DemoRenderer
          appearance={appearance}
          primary={appearance === "dark" ? "#a79cff" : "#5e4cff"}
          key={`${run}:${options.mode}`}
          text={source.slice(0, received)}
          isStreaming={!done}
          mode={options.mode}
          progressiveReveal={options.reveal}
          updateInterval={options.updateInterval}
        />
      }
    />
  );
}
