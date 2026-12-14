/*
 * The light field's motion as pure functions: how the stream signal and elapsed time move the
 * field's state, and when the render loop may run. No timers and no DOM, so the unit tests drive
 * it with plain numbers (tests/unit/site-field-loop.test.ts).
 */
import type { StreamState } from "../stream-signal";

/** One ripple per twelfth of the stream. */
export const RIPPLE_STEPS = 12;
export const RIPPLE_LIMIT = 8;
/** Ripple speed (px/s) and how far one travels before it has faded. */
export const RIPPLE_SPEED = 360;
export const RIPPLE_REACH = 520;
const RIPPLE_LIFE_MS = (RIPPLE_REACH / RIPPLE_SPEED) * 1000;
const RIPPLE_GAP_MS = 220;
/** Energy of a restart that happens because the demo came back into view. */
export const CALM_GAIN = 0.5;

export interface Ripple {
  /** Stream fraction at which it left the write head. */
  readonly at: number;
  /** performance.now() at its birth. */
  readonly born: number;
}

export interface FieldLoopState {
  /** The latest stream signal. */
  readonly fraction: number;
  readonly running: boolean;
  readonly run: number;
  readonly exampleId: string;
  /** The example of the last run that started, or "" before any. */
  readonly streamed: string;
  /** Energy the current run aims for (1, or CALM_GAIN), and whether it sends ripples. */
  readonly gain: number;
  readonly ripples: boolean;
  /** Current energy: rises while tokens arrive and decays after. */
  readonly energy: number;
  /** The write head: the fraction followed with critical damping, and its velocity. */
  readonly head: number;
  readonly headVelocity: number;
  /** 1 once the stream is complete and the whole top edge emits. */
  readonly fill: number;
  /** Time in the haze's drift, which advances only with energy. */
  readonly haze: number;
  readonly rings: readonly Ripple[];
  readonly step: number;
  readonly lastRippleAt: number;
}

/**
 * Critically damped spring toward `target` (no overshoot, so steps in the fraction never pop).
 * `omega` is the stiffness in 1/s; returns the new value and velocity after `dt` seconds.
 */
export function damp(
  value: number,
  velocity: number,
  target: number,
  omega: number,
  dt: number,
): [number, number] {
  const decay = Math.exp(-omega * dt);
  const offset = value - target;
  const push = (velocity + omega * offset) * dt;
  return [target + (offset + push) * decay, (velocity - omega * push) * decay];
}

const approach = (value: number, target: number, tau: number, dt: number) =>
  value + (target - value) * (1 - Math.exp(-dt / tau));

const complete = (state: { running: boolean; fraction: number }) =>
  !state.running && state.fraction >= 0.999;

/** The state of a field that joins `stream` where it is: no energy yet, head at the fraction. */
export function initialLoop(stream: StreamState): FieldLoopState {
  return {
    fraction: stream.fraction,
    running: stream.running,
    run: stream.run,
    exampleId: stream.exampleId,
    streamed: stream.run > 0 ? stream.exampleId : "",
    gain: 1,
    ripples: true,
    energy: 0,
    head: stream.fraction,
    headVelocity: 0,
    fill: complete(stream) ? 1 : 0,
    haze: 0,
    rings: [],
    step: Math.floor(stream.fraction * RIPPLE_STEPS),
    lastRippleAt: -Infinity,
  };
}

/**
 * Applies a stream signal. A new run or another example restarts the sequence. The first stream
 * and a visitor's Replay run at full energy; a restart because the demo came back into view runs
 * calmer, without ripples.
 */
export function receive(
  state: FieldLoopState,
  stream: StreamState,
): FieldLoopState {
  const next = {
    ...state,
    fraction: stream.fraction,
    running: stream.running,
    run: stream.run,
    exampleId: stream.exampleId,
  };
  const restart =
    stream.running &&
    (stream.run !== state.run || stream.exampleId !== state.exampleId);
  if (!restart) return next;
  const calm = stream.trigger === "view" && stream.exampleId === state.streamed;
  return {
    ...next,
    streamed: stream.exampleId,
    gain: calm ? CALM_GAIN : 1,
    ripples: !calm,
    fill: 0,
    rings: [],
    step: -1,
  };
}

/** Moves the state on by `dt` seconds; `now` is the clock ripples are born on. */
export function advance(
  state: FieldLoopState,
  dt: number,
  now: number,
): FieldLoopState {
  const target = state.running ? state.gain : 0;
  let energy = approach(state.energy, target, state.running ? 0.35 : 0.3, dt);
  // The last 2% is invisible; snapping to zero lets the loop stop.
  if (!state.running && energy < 0.02) energy = 0;
  // The light retreats quickly on a restart and follows the stream closely otherwise.
  const omega = state.fraction < state.head - 0.05 ? 16 : 10;
  let [head, headVelocity] = damp(
    state.head,
    state.headVelocity,
    state.fraction,
    omega,
    dt,
  );
  if (Math.abs(head - state.fraction) < 5e-4 && Math.abs(headVelocity) < 5e-3) {
    head = state.fraction;
    headVelocity = 0;
  }
  const done = complete(state) ? 1 : 0;
  let fill = approach(state.fill, done, done ? 0.3 : 0.15, dt);
  if (Math.abs(fill - done) < 0.01) fill = done;
  let rings = state.rings.filter((ring) => now - ring.born < RIPPLE_LIFE_MS);
  let { step, lastRippleAt } = state;
  if (state.running && state.ripples) {
    const current = Math.floor(state.fraction * RIPPLE_STEPS);
    if (current > step && now - lastRippleAt > RIPPLE_GAP_MS) {
      step = current;
      lastRippleAt = now;
      rings = [...rings, { at: state.fraction, born: now }].slice(
        -RIPPLE_LIMIT,
      );
    }
  }
  return {
    ...state,
    energy,
    head,
    headVelocity,
    fill,
    haze: state.haze + dt * energy,
    rings,
    step,
    lastRippleAt,
  };
}

/**
 * True when nothing would change on screen: no stream, no energy, the head and the edge at rest.
 * Ripples fade with the energy, so they do not keep the loop alive on their own.
 */
export function isSettled(state: FieldLoopState): boolean {
  return (
    !state.running &&
    state.energy === 0 &&
    state.head === state.fraction &&
    state.headVelocity === 0 &&
    state.fill === (complete(state) ? 1 : 0)
  );
}

/** Ripple amplitude after `age` ms: grows over the first 40px, then fades with distance. */
export function rippleAmplitude(age: number, energy: number, gain: number) {
  const radius = (age / 1000) * RIPPLE_SPEED;
  const life = 1 - radius / RIPPLE_REACH;
  if (life <= 0 || age < 0) return 0;
  return (
    Math.pow(life, 1.5) *
    Math.min(1, radius / 40) *
    Math.min(1, (energy / Math.max(gain, 1e-3)) * 2)
  );
}

export interface LoopConditions {
  readonly settled: boolean;
  /** The canvas intersects the viewport. */
  readonly intersecting: boolean;
  /** The document is visible. */
  readonly visible: boolean;
  /** One still frame only (reduced motion, phones, or a device too slow to animate). */
  readonly still: boolean;
}

/** The render loop runs only while something moves, on screen, in a visible document. */
export function shouldLoop(conditions: LoopConditions): boolean {
  return (
    !conditions.settled &&
    !conditions.still &&
    conditions.intersecting &&
    conditions.visible
  );
}

/** Frame-interval budget: past it, first the pixel ratio drops to 1, then to the still frame. */
export const FRAME_BUDGET_MS = 20;
export const FRAME_SAMPLE = 40;

export type CostLevel = "full" | "reduced" | "still";

/**
 * The next cost level after averaging FRAME_SAMPLE frame intervals: unchanged within budget,
 * otherwise one step down.
 */
export function nextCostLevel(level: CostLevel, average: number): CostLevel {
  if (average <= FRAME_BUDGET_MS) return level;
  return level === "full" ? "reduced" : "still";
}
