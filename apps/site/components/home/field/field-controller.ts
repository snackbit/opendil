/*
 * Runs the light field on a canvas in the hero's slot: follows the stream signal, measures the
 * hero, and schedules frames only while something moves, the canvas is on screen and the
 * document is visible. The slot reports what it shows as data-field-state ("poster" until the
 * first frame, then "running" while the field moves and "rest" once it has settled) and counts
 * the animation frames it requests in data-field-frames, so tests can observe both.
 */
import { readStream, subscribeStream } from "../stream-signal";
import {
  advance,
  FRAME_SAMPLE,
  initialLoop,
  isSettled,
  nextCostLevel,
  receive,
  RIPPLE_SPEED,
  rippleAmplitude,
  shouldLoop,
  type CostLevel,
  type FieldLoopState,
} from "./field-loop";
import { measureField, WIDE_QUERY } from "./field-geometry";
import { fieldPreset, type FieldTheme } from "./field-presets";
import {
  capPixelRatio,
  FieldRenderer,
  type FieldFrame,
  type FieldGeometry,
} from "./field-renderer";
import { RING_SLOTS } from "./field-shader";

export type FieldStatus = "poster" | "running" | "rest";

export interface FieldController {
  /** Switches the palette and redraws at once, so a theme change never shows a stale frame. */
  setTheme(theme: FieldTheme): void;
  dispose(): void;
}

/** Ignored when sampling frame cost: a gap this long is a scheduling pause, not a slow frame. */
const GAP_MS = 100;

/**
 * Starts the field on `canvas` (already in `slot`), or returns null when no WebGL2 context is
 * available; the slot then keeps its CSS poster.
 */
export function startField(
  slot: HTMLElement,
  canvas: HTMLCanvasElement,
  theme: FieldTheme,
): FieldController | null {
  const created = FieldRenderer.create(canvas);
  if (!created) return null;
  const renderer: FieldRenderer = created;
  const wide = matchMedia(WIDE_QUERY);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const rings = new Float32Array(RING_SLOTS * 4);
  let geometry: FieldGeometry = measureField(slot, wide.matches);
  let state: FieldLoopState = initialLoop(readStream());
  let level: CostLevel = "full";
  let costSettled = false;
  let samples: number[] = [];
  let raf = 0;
  let frames = 0;
  let last = 0;
  let intersecting = true;
  let visible = !document.hidden;
  let restored = false;
  let stopped = false;
  let currentTheme = theme;

  const still = () => reduced.matches || !wide.matches || level === "still";
  const setStatus = (status: FieldStatus) => {
    if (slot.dataset.fieldState !== status) slot.dataset.fieldState = status;
  };
  const along = (fraction: number) => {
    const [x0, , x1] = geometry.frame;
    return x0 + 16 + fraction * (x1 - x0 - 32);
  };

  function frameOf(now: number): FieldFrame {
    rings.fill(0);
    if (still()) return { head: along(1), energy: 0, fill: 1, haze: 0, rings };
    state.rings.slice(-RING_SLOTS).forEach((ring, index) => {
      const age = now - ring.born;
      rings.set(
        [
          along(ring.at),
          geometry.frame[1],
          (age / 1000) * RIPPLE_SPEED,
          rippleAmplitude(age, state.energy, state.gain),
        ],
        index * 4,
      );
    });
    return {
      head: along(state.head),
      energy: state.energy,
      fill: state.fill,
      haze: state.haze,
      rings,
    };
  }

  function layout() {
    geometry = measureField(slot, wide.matches);
    const ratio =
      level === "full"
        ? capPixelRatio(devicePixelRatio, geometry.width, geometry.height)
        : 1;
    renderer.setGeometry(geometry, ratio);
  }

  function draw(now = performance.now()) {
    if (stopped || renderer.lost) return;
    renderer.draw(frameOf(now));
  }

  /** Frame cost over the first stream: past budget, drop the pixel ratio, then animation. */
  function sampleCost(interval: number) {
    if (costSettled || !state.running || interval > GAP_MS) return;
    samples.push(interval);
    if (samples.length < FRAME_SAMPLE) return;
    const average =
      samples.reduce((sum, value) => sum + value, 0) / samples.length;
    samples = [];
    const next = nextCostLevel(level, average);
    if (next === level || next === "still") costSettled = true;
    level = next;
    if (next === "reduced") layout();
  }

  function tick(now: number) {
    raf = 0;
    if (last) sampleCost(now - last);
    // The integrators are exact for any step, so a slow device keeps real time and still settles
    // in about a second; the cap only bounds a single main-thread stall.
    const dt = last ? Math.min(0.5, (now - last) / 1000) : 1 / 60;
    last = now;
    state = advance(state, dt, now);
    draw(now);
    schedule();
  }

  function schedule() {
    if (stopped || renderer.lost) return;
    const settled = isSettled(state);
    setStatus(settled || still() ? "rest" : "running");
    if (shouldLoop({ settled, intersecting, visible, still: still() })) {
      if (raf) return;
      raf = requestAnimationFrame(tick);
      slot.dataset.fieldFrames = String(++frames);
      return;
    }
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  }

  /** Re-measures and redraws in the same task, so a resize never shows a stretched frame. */
  const relayout = () => {
    layout();
    draw();
    schedule();
  };

  const unsubscribe = subscribeStream((stream) => {
    state = still() ? initialLoop(stream) : receive(state, stream);
    if (still()) draw();
    schedule();
  });
  const resize = new ResizeObserver(relayout);
  resize.observe(slot);
  const frameElement = slot.parentElement?.querySelector(".od-hero-frame");
  if (frameElement) resize.observe(frameElement);
  const band = slot.parentElement?.querySelector(".od-hero");
  if (band) resize.observe(band);
  const view = new IntersectionObserver((entries) => {
    intersecting = entries.some((entry) => entry.isIntersecting);
    schedule();
  });
  view.observe(slot);
  const visibility = () => {
    visible = !document.hidden;
    schedule();
  };
  document.addEventListener("visibilitychange", visibility);
  wide.addEventListener("change", relayout);
  reduced.addEventListener("change", relayout);
  void document.fonts?.ready.then(() => {
    if (!stopped) relayout();
  });

  // Context loss shows the poster; the field asks for one restore and then gives up.
  const lost = (event: Event) => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
    setStatus("poster");
    if (restored) return;
    restored = true;
    event.preventDefault();
  };
  const restore = () => {
    if (stopped || !renderer.setup()) return;
    renderer.setPreset(fieldPreset(currentTheme));
    relayout();
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restore);

  renderer.setPreset(fieldPreset(theme));
  layout();
  draw();
  schedule();

  return {
    setTheme(next) {
      currentTheme = next;
      renderer.setPreset(fieldPreset(next));
      draw();
    },
    dispose() {
      stopped = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      unsubscribe();
      resize.disconnect();
      view.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      wide.removeEventListener("change", relayout);
      reduced.removeEventListener("change", relayout);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restore);
      renderer.dispose();
      setStatus("poster");
    },
  };
}
