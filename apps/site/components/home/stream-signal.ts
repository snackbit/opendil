/**
 * The hero stream's progress, readable outside the demo's React tree (the hero field, the pillar
 * meter) without React commits. hero-demo.tsx is the only writer. Listeners run synchronously on
 * each change; there is no polling or timer.
 */
export interface StreamState {
  /** Received share of the example source, from 0 to 1. */
  fraction: number;
  /** True while the replay is delivering and not yet complete. */
  running: boolean;
  /** Increments with every replay; 0 before the first one. */
  run: number;
  /** The id of the example being streamed; empty when no demo is mounted. */
  exampleId: string;
  /**
   * What started the current run: the demo coming into view, or a visitor's Replay. Absent
   * before the first run.
   */
  trigger?: StreamTrigger;
}

export type StreamTrigger = "view" | "replay";

type Listener = (state: StreamState) => void;

const idle: StreamState = Object.freeze({
  fraction: 0,
  running: false,
  run: 0,
  exampleId: "",
});
let current: StreamState = idle;
const listeners = new Set<Listener>();

/** Stores `state` and notifies listeners, unless every field equals the current state. */
export function publishStream(state: StreamState): void {
  if (
    state.fraction === current.fraction &&
    state.running === current.running &&
    state.run === current.run &&
    state.exampleId === current.exampleId &&
    state.trigger === current.trigger
  )
    return;
  current = Object.freeze({ ...state });
  for (const listener of [...listeners]) listener(current);
}

/** The latest published state; the idle state before the demo mounts and after it unmounts. */
export function readStream(): StreamState {
  return current;
}

/** Calls `listener` on every change; the returned function unsubscribes. */
export function subscribeStream(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Back to the idle state, notifying listeners if it changed. Used when the demo unmounts. */
export function resetStream(): void {
  publishStream(idle);
}
