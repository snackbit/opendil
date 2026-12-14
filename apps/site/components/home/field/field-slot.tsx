"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { FIELD_INTENSITY } from "./field-presets";
import "./field.css";

/* The canvas, shader and loop load as their own chunk, after the page is idle. */
const HeroField = dynamic(
  () => import("./hero-field").then((module) => module.HeroField),
  { ssr: false },
);

/** Where the field never runs: the CSS poster stays. */
function posterOnly(): boolean {
  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean } }
  ).connection;
  return (
    typeof WebGL2RenderingContext === "undefined" ||
    connection?.saveData === true ||
    matchMedia("(forced-colors: active), print").matches
  );
}

/**
 * The hero's background slot. The server HTML carries the CSS poster (field.css); after idle the
 * light field draws over it and fades in. data-intensity selects the field's setting for the page
 * backdrop below the hero too (sections/backdrop.css).
 */
export function FieldSlot() {
  const slot = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (posterOnly()) return;
    const start = () => setReady(true);
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(start, { timeout: 2000 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(start, 1200);
    return () => clearTimeout(id);
  }, []);
  return (
    <div
      ref={slot}
      className="od-hero-field"
      aria-hidden="true"
      data-field-state="poster"
      data-intensity={FIELD_INTENSITY}
    >
      {ready && <HeroField slot={slot} />}
    </div>
  );
}
