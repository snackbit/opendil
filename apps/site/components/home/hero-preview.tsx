"use client";
import "@/components/site/frame.css";
import "./hero-frame.css";
import dynamic from "next/dynamic";
import { createContext, useContext, useEffect, useRef } from "react";
import type { HeroDemoProps } from "./hero-demo";
import type { HeroExample } from "./hero-examples";
import { HeroPoster } from "./hero-poster";
import { readStream, subscribeStream, type StreamState } from "./stream-signal";

interface PosterProps {
  id: string;
  example: HeroExample;
}
const Poster = createContext<PosterProps | null>(null);

/** Shown in the prerendered HTML and until the renderer chunk has loaded. */
function HeroFallback() {
  const poster = useContext(Poster);
  return poster && <HeroPoster {...poster} />;
}

/*
 * OpenDIL and the playback controls load only on the client and outside the route chunk, so
 * prefetching the landing page from another route does not fetch them.
 */
const HeroDemo = dynamic(
  () => import("./hero-demo").then((module) => module.HeroDemo),
  { ssr: false, loading: HeroFallback },
);

/**
 * The frame's light: a leaf overlay over the bezel's border. Its top edge shows the received
 * share of the stream (the landing replacement for the 3px progress bar, which stays for
 * assistive technology), and fine pointers light the border near them. The custom properties
 * live on this element only, so stream and pointer updates restyle nothing else.
 */
function FrameLight() {
  const light = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = light.current;
    if (!element) return;
    const show = ({ fraction, running }: StreamState) => {
      element.style.setProperty("--od-stream", String(fraction));
      element.dataset.stream = running ? "running" : "rest";
    };
    show(readStream());
    return subscribeStream(show);
  }, []);
  useEffect(() => {
    const element = light.current;
    const frame = element?.parentElement;
    if (
      !element ||
      !frame ||
      !matchMedia("(pointer: fine)").matches ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    let x = 0,
      y = 0,
      pending = 0;
    const paint = () => {
      pending = 0;
      const box = frame.getBoundingClientRect();
      element.style.setProperty("--od-spot-x", x - box.left + "px");
      element.style.setProperty("--od-spot-y", y - box.top + "px");
      element.dataset.spot = "";
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      x = event.clientX;
      y = event.clientY;
      pending ||= requestAnimationFrame(paint);
    };
    const leave = () => {
      cancelAnimationFrame(pending);
      pending = 0;
      delete element.dataset.spot;
    };
    frame.addEventListener("pointermove", move, { passive: true });
    frame.addEventListener("pointerleave", leave);
    return () => {
      leave();
      frame.removeEventListener("pointermove", move);
      frame.removeEventListener("pointerleave", leave);
    };
  }, []);
  return (
    <span ref={light} className="od-hero-frame-light" aria-hidden="true">
      <span className="od-hero-frame-stream" />
    </span>
  );
}

/** The framed landing demo; the poster and the live demo both start on `initial`. */
export function HeroPreview({ examples, initial }: HeroDemoProps) {
  const example = examples[initial];
  if (!example) throw new Error("Missing hero example " + initial);
  return (
    <div className="od-frame od-hero-frame">
      <Poster value={{ id: initial, example }}>
        <HeroDemo examples={examples} initial={initial} />
      </Poster>
      <FrameLight />
    </div>
  );
}
