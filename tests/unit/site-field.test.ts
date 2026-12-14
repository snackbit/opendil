import { describe, expect, it } from "vitest";
import {
  advance,
  CALM_GAIN,
  damp,
  initialLoop,
  isSettled,
  nextCostLevel,
  receive,
  rippleAmplitude,
  shouldLoop,
  type FieldLoopState,
} from "../../apps/site/components/home/field/field-loop";
import {
  FIELD_INTENSITY,
  FIELD_PRESETS,
  fieldPreset,
} from "../../apps/site/components/home/field/field-presets";
import { capPixelRatio } from "../../apps/site/components/home/field/field-renderer";
import type { StreamState } from "../../apps/site/components/home/stream-signal";

const idle: StreamState = {
  fraction: 0,
  running: false,
  run: 0,
  exampleId: "",
};
const frame = 1 / 60;

/** Runs the loop at 60fps for `seconds`, starting at `now` ms. */
function run(state: FieldLoopState, seconds: number, now = 0) {
  let next = state;
  for (let t = 0; t < seconds; t += frame)
    next = advance(next, frame, now + t * 1000);
  return next;
}

describe("field presets", () => {
  it("defines every intensity for both themes with the same fields", () => {
    const keys = Object.keys(FIELD_PRESETS.present.dark).sort();
    for (const intensity of ["quiet", "present", "bold"] as const)
      for (const theme of ["dark", "light"] as const) {
        const preset = FIELD_PRESETS[intensity][theme];
        expect(Object.keys(preset).sort()).toEqual(keys);
        for (const color of [preset.canvas, preset.glow, preset.hot])
          for (const channel of color)
            expect(channel).toBeGreaterThanOrEqual(0);
      }
  });

  it("ships the present setting", () => {
    expect(FIELD_INTENSITY).toBe("present");
    expect(fieldPreset("dark")).toBe(FIELD_PRESETS.present.dark);
  });

  it("keeps the long rays and the strongest header light for bold", () => {
    for (const theme of ["dark", "light"] as const) {
      expect(FIELD_PRESETS.quiet[theme].longRays).toBe(0);
      expect(FIELD_PRESETS.present[theme].longRays).toBe(0);
      expect(FIELD_PRESETS.bold[theme].longRays).toBeGreaterThan(0);
      expect(FIELD_PRESETS.bold[theme].headerLight).toBeGreaterThan(
        FIELD_PRESETS.present[theme].headerLight,
      );
      // Bold tightens the text caps to hold contrast with the stronger light.
      expect(FIELD_PRESETS.bold[theme].headlineCap).toBeLessThan(
        FIELD_PRESETS.present[theme].headlineCap,
      );
    }
  });
});

describe("damp", () => {
  it("reaches the target without overshooting", () => {
    let value = 0,
      velocity = 0,
      highest = 0;
    for (let i = 0; i < 120; i++) {
      [value, velocity] = damp(value, velocity, 1, 10, frame);
      highest = Math.max(highest, value);
    }
    expect(highest).toBeLessThanOrEqual(1);
    expect(value).toBeCloseTo(1, 3);
  });

  it("moves a step gradually instead of jumping", () => {
    const [value] = damp(0, 0, 1, 10, frame);
    expect(value).toBeGreaterThan(0);
    expect(value).toBeLessThan(0.05);
  });
});

describe("field loop", () => {
  const streaming: StreamState = {
    fraction: 0.2,
    running: true,
    run: 1,
    exampleId: "team-budget",
    trigger: "view",
  };

  it("joins a stream where it is, without energy", () => {
    const state = initialLoop(streaming);
    expect(state.head).toBe(0.2);
    expect(state.energy).toBe(0);
    expect(isSettled(state)).toBe(false);
  });

  it("gains energy while streaming and settles after the stream", () => {
    let state = receive(initialLoop(idle), streaming);
    expect(state.gain).toBe(1);
    state = run(state, 0.2);
    expect(state.rings).toHaveLength(1);
    state = run(state, 1.3, 200);
    expect(state.energy).toBeGreaterThan(0.9);
    state = receive(state, { ...streaming, fraction: 1, running: false });
    state = run(state, 2, 1500);
    expect(state.energy).toBe(0);
    expect(state.fill).toBe(1);
    expect(isSettled(state)).toBe(true);
  });

  it("settles within about a second and a half after a pause", () => {
    let state = run(receive(initialLoop(idle), streaming), 2);
    state = receive(state, { ...streaming, fraction: 0.4, running: false });
    state = run(state, 1.5, 2000);
    expect(isSettled(state)).toBe(true);
    // A paused stream leaves the unwritten part of the edge waiting.
    expect(state.fill).toBe(0);
  });

  it("sends one ripple per twelfth of the stream", () => {
    let state = receive(initialLoop(idle), { ...streaming, fraction: 0 });
    let now = 0;
    for (let step = 0; step <= 12; step++) {
      state = receive(state, { ...streaming, fraction: step / 12 });
      state = advance(state, frame, (now += 300));
    }
    expect(state.step).toBe(12);
    expect(state.rings.length).toBeLessThanOrEqual(8);
  });

  it("restarts calmer when the demo comes back into view", () => {
    let state = run(receive(initialLoop(idle), streaming), 1);
    state = receive(state, { ...streaming, fraction: 1, running: false });
    state = receive(state, { ...streaming, fraction: 0, run: 2 });
    expect(state.gain).toBe(CALM_GAIN);
    expect(state.ripples).toBe(false);
    expect(state.rings).toEqual([]);
    expect(run(state, 1).rings).toEqual([]);
  });

  it("runs Replay and another example at full energy", () => {
    let state = run(receive(initialLoop(idle), streaming), 1);
    state = receive(state, {
      ...streaming,
      fraction: 0,
      run: 2,
      trigger: "replay",
    });
    expect(state.gain).toBe(1);
    state = receive(state, {
      ...streaming,
      fraction: 0,
      run: 1,
      exampleId: "deployment",
    });
    expect(state.gain).toBe(1);
    expect(state.ripples).toBe(true);
  });

  it("pulls the head back quickly on a restart", () => {
    let state = run(receive(initialLoop(idle), streaming), 0.5);
    state = receive(state, { ...streaming, fraction: 0.9 });
    state = run(state, 1, 500);
    state = receive(state, {
      ...streaming,
      fraction: 0,
      run: 2,
      trigger: "replay",
    });
    expect(run(state, 0.5, 1500).head).toBeLessThan(0.01);
  });

  it("fades ripples with distance and with the energy", () => {
    expect(rippleAmplitude(0, 1, 1)).toBe(0);
    expect(rippleAmplitude(300, 1, 1)).toBeGreaterThan(0.5);
    expect(rippleAmplitude(300, 0, 1)).toBe(0);
    expect(rippleAmplitude(5000, 1, 1)).toBe(0);
  });
});

describe("loop conditions", () => {
  const moving = {
    settled: false,
    intersecting: true,
    visible: true,
    still: false,
  };
  it("runs only while something moves on screen in a visible document", () => {
    expect(shouldLoop(moving)).toBe(true);
    expect(shouldLoop({ ...moving, settled: true })).toBe(false);
    expect(shouldLoop({ ...moving, intersecting: false })).toBe(false);
    expect(shouldLoop({ ...moving, visible: false })).toBe(false);
    expect(shouldLoop({ ...moving, still: true })).toBe(false);
  });

  it("steps down from full to a lower pixel ratio to a still frame", () => {
    expect(nextCostLevel("full", 16.7)).toBe("full");
    expect(nextCostLevel("full", 24)).toBe("reduced");
    expect(nextCostLevel("reduced", 24)).toBe("still");
  });

  it("caps the pixel ratio at 2 up to 4.2 million pixels, else 1.5", () => {
    expect(capPixelRatio(1, 1440, 900)).toBe(1);
    expect(capPixelRatio(3, 1000, 1000)).toBe(2);
    expect(capPixelRatio(2, 1425, 900)).toBe(1.5);
    expect(capPixelRatio(1.25, 2560, 1440)).toBe(1.25);
  });
});
