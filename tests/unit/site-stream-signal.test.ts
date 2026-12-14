import { afterEach, expect, it, vi } from "vitest";
import {
  publishStream,
  readStream,
  resetStream,
  subscribeStream,
} from "../../apps/site/components/home/stream-signal";

afterEach(() => resetStream());

const streaming = {
  fraction: 0.25,
  running: true,
  run: 1,
  exampleId: "team-budget",
};

it("starts idle and stores each published state", () => {
  expect(readStream()).toEqual({
    fraction: 0,
    running: false,
    run: 0,
    exampleId: "",
  });
  publishStream(streaming);
  expect(readStream()).toEqual(streaming);
});

it("notifies listeners only when a field changes", () => {
  const listener = vi.fn();
  const unsubscribe = subscribeStream(listener);
  publishStream(streaming);
  publishStream({ ...streaming });
  expect(listener).toHaveBeenCalledTimes(1);
  publishStream({ ...streaming, fraction: 1, running: false });
  expect(listener).toHaveBeenCalledTimes(2);
  expect(listener).toHaveBeenLastCalledWith({
    ...streaming,
    fraction: 1,
    running: false,
  });
  unsubscribe();
  publishStream({ ...streaming, run: 2 });
  expect(listener).toHaveBeenCalledTimes(2);
});

it("notifies when only the run's trigger changes", () => {
  const listener = vi.fn();
  const unsubscribe = subscribeStream(listener);
  publishStream({ ...streaming, trigger: "view" });
  publishStream({ ...streaming, trigger: "replay" });
  unsubscribe();
  expect(listener).toHaveBeenCalledTimes(2);
  expect(readStream().trigger).toBe("replay");
});

it("keeps the stored state independent of the caller's object", () => {
  const state = { ...streaming };
  publishStream(state);
  state.fraction = 0.9;
  expect(readStream().fraction).toBe(0.25);
});

it("returns to idle and notifies on reset", () => {
  publishStream(streaming);
  const listener = vi.fn();
  const unsubscribe = subscribeStream(listener);
  resetStream();
  unsubscribe();
  expect(listener).toHaveBeenCalledWith(
    expect.objectContaining({ fraction: 0, running: false, exampleId: "" }),
  );
});
