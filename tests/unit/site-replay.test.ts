import { expect, it } from "vitest";
import { ReplayClock } from "../../apps/site/components/playback/replay-delivery";
import { retimeClock } from "../../apps/site/components/playback/use-replay";

// 10 tokens per second, started at 0 and paused at 1000ms with 10 tokens received.
function pausedClock() {
  const clock = new ReplayClock(0, 10);
  expect(clock.advance(1000)).toBe(10);
  retimeClock(clock, 1000, 10, true);
  return clock;
}

it("resumes where it paused instead of crediting the pause", () => {
  const clock = pausedClock();
  retimeClock(clock, 2500, 10, false);
  expect(clock.advance(2500)).toBe(10);
  expect(clock.advance(2600)).toBe(11);
});

it("resumes at a rate changed while paused", () => {
  const clock = pausedClock();
  retimeClock(clock, 1500, 100, false);
  retimeClock(clock, 4000, 100, false);
  expect(clock.advance(4100)).toBe(20);
});

it("credits the time before a pause or rate change at the old rate", () => {
  const clock = new ReplayClock(0, 10);
  retimeClock(clock, 500, 100, true);
  expect(clock.advance(600)).toBe(15);
  retimeClock(clock, 700, 100, true);
  expect(clock.tokens).toBe(25);
});

it("ignores a rate change in a hidden tab", () => {
  const clock = new ReplayClock(0, 10);
  // The visibility handler rebases when the tab hides at 1000ms and shows again at 9000ms.
  clock.advance(1000);
  clock.rebase(1000);
  retimeClock(clock, 5000, 20, false);
  clock.rebase(9000);
  expect(clock.advance(9100)).toBe(12);
});
