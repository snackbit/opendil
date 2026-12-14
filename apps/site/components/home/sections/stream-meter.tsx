"use client";
import { useEffect, useRef } from "react";
import {
  readStream,
  subscribeStream,
  type StreamState,
} from "../stream-signal";

const tileCount = 16;
const tiles = Array.from({ length: tileCount }, (_, index) => index);

function describe(state: StreamState) {
  // Before the hero demo mounts there is nothing to report; show the finished state.
  if (!state.exampleId || state.fraction >= 1)
    return { percent: 100, status: "complete" };
  return {
    percent: Math.floor(state.fraction * 100),
    status: state.running ? "interactive" : "paused",
  };
}

/**
 * Mirrors the hero stream: how much of the example has arrived, and that it is usable meanwhile.
 * The server markup is the finished state, which stays without JavaScript. Updates also run under
 * reduced motion, where the hero streams on Replay; nothing here animates. They are DOM writes
 * from the stream signal's listener: no React commits and no animation frames, so nothing runs
 * while the hero is not streaming.
 */
export function StreamMeter() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const label = element.querySelector("[data-meter-label]");
    const cells = element.querySelectorAll<HTMLElement>("[data-meter-tile]");
    let shown = "";
    const paint = (state: StreamState) => {
      const { percent, status } = describe(state);
      const text = `${percent}% received · ${status}`;
      if (text === shown || !label) return;
      shown = text;
      label.textContent = text;
      element.dataset.status = status;
      const lit = Math.round((percent / 100) * tileCount);
      cells.forEach((cell, index) => {
        cell.toggleAttribute("data-on", index < lit);
      });
    };
    paint(readStream());
    return subscribeStream(paint);
  }, []);
  return (
    <div className="od-stream-meter" ref={root} data-status="complete">
      <div className="od-stream-meter-tiles" aria-hidden="true">
        {tiles.map((index) => (
          <i key={index} data-meter-tile="" data-on="" />
        ))}
      </div>
      <p>
        <span className="od-stream-meter-source">Hero stream</span>
        <span data-meter-label="">100% received · complete</span>
      </p>
    </div>
  );
}
