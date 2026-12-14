/*
 * The light field's three intensity settings per site theme. FIELD_INTENSITY selects one; the
 * slot carries it as data-intensity, so the page backdrop below the hero (sections/backdrop.css)
 * follows the same setting. After changing it, rerun the contrast check: the grey headline line
 * needs 4.5:1 and the hero paragraph 7:1 across a whole stream.
 */

export type FieldTheme = "dark" | "light";
export type FieldIntensity = "quiet" | "present" | "bold";
export type Rgb = readonly [number, number, number];

export interface FieldPreset {
  /** Page canvas, resting dots, lit dots, the hottest dots, the light's volume and its core. */
  readonly canvas: Rgb;
  readonly dot: Rgb;
  readonly lit: Rgb;
  readonly hot: Rgb;
  readonly glow: Rgb;
  readonly core: Rgb;
  /** Gain of the light's volume. */
  readonly volume: number;
  /** Share of the broad curtain against the near one. */
  readonly curtainShare: number;
  /** Heights (px) over which the near and broad curtains fall off above the top edge. */
  readonly curtainNear: number;
  readonly curtainBroad: number;
  /** Light between the rays, and how sharply the rays stand out of it. */
  readonly rayFloor: number;
  readonly raySharpness: number;
  /** How much ray structure remains at rest (1 keeps the rays, 0 is a plain halo). */
  readonly rayRest: number;
  /** Dot radius (px) at rest and fully lit, and how fast it grows with the light. */
  readonly dotRadiusRest: number;
  readonly dotRadiusLit: number;
  readonly dotGrowth: number;
  /** Alpha of a resting dot and the alpha the light adds. */
  readonly dotAlphaRest: number;
  readonly dotAlphaGain: number;
  /** How far lit dots and the resting lattice recede behind text (0 to 1). */
  readonly dotProtect: number;
  readonly restProtect: number;
  readonly rippleGain: number;
  /** Gains of the write-head spot's core and its wide falloff. */
  readonly spotNear: number;
  readonly spotFar: number;
  /** Gain of the wide halo down the frame's sides. */
  readonly sideHalo: number;
  /** Light caps behind the headline block and behind the paragraph. */
  readonly headlineCap: number;
  readonly paragraphCap: number;
  /** Share of its light the field keeps under the header glass. */
  readonly headerLight: number;
  /** Gain of the two long rays that reach the page edges (0: none). */
  readonly longRays: number;
  /** Cyan and rose fringe on the rays' flanks (light theme). */
  readonly fringe: number;
}

const dark: FieldPreset = {
  canvas: [7, 8, 11],
  dot: [150, 156, 182],
  lit: [167, 156, 255],
  hot: [214, 206, 255],
  glow: [64, 46, 184],
  core: [160, 146, 255],
  volume: 0.95,
  curtainShare: 0.42,
  curtainNear: 64,
  curtainBroad: 210,
  rayFloor: 0.03,
  raySharpness: 1.9,
  rayRest: 0.85,
  dotRadiusRest: 0.62,
  dotRadiusLit: 1.4,
  dotGrowth: 0.6,
  dotAlphaRest: 0.16,
  dotAlphaGain: 0.9,
  dotProtect: 0.9,
  restProtect: 0,
  rippleGain: 0.22,
  spotNear: 0.65,
  spotFar: 0.28,
  sideHalo: 0.5,
  headlineCap: 0.7,
  paragraphCap: 0.36,
  headerLight: 0.8,
  longRays: 0,
  fringe: 0,
};

const light: FieldPreset = {
  canvas: [250, 250, 251],
  dot: [37, 40, 56],
  lit: [94, 76, 255],
  hot: [61, 40, 214],
  glow: [192, 178, 255],
  core: [166, 148, 255],
  volume: 1,
  curtainShare: 0.5,
  curtainNear: 64,
  curtainBroad: 210,
  rayFloor: 0.2,
  raySharpness: 1.3,
  rayRest: 0.95,
  dotRadiusRest: 0.8,
  dotRadiusLit: 2.6,
  dotGrowth: 0.95,
  dotAlphaRest: 0.15,
  dotAlphaGain: 0.9,
  dotProtect: 0.95,
  restProtect: 0.55,
  rippleGain: 0.22,
  spotNear: 0.65,
  spotFar: 0.28,
  sideHalo: 0.7,
  headlineCap: 0.3,
  paragraphCap: 0.2,
  headerLight: 0.8,
  longRays: 0,
  fringe: 0.35,
};

export const FIELD_PRESETS: Readonly<
  Record<FieldIntensity, Readonly<Record<FieldTheme, FieldPreset>>>
> = {
  // Light stays within about 140px of the frame's top edge; the headline sits on near-black.
  quiet: {
    dark: {
      ...dark,
      volume: 0.6,
      curtainShare: 0.35,
      curtainNear: 56,
      curtainBroad: 160,
      dotRadiusLit: 1.1,
      dotAlphaRest: 0.12,
      rippleGain: 0.14,
      spotNear: 0.45,
      spotFar: 0.2,
      headerLight: 0.4,
    },
    light: {
      ...light,
      volume: 0.6,
      curtainShare: 0.42,
      curtainNear: 56,
      curtainBroad: 160,
      dotRadiusLit: 1.9,
      dotAlphaRest: 0.12,
      rippleGain: 0.14,
      spotNear: 0.45,
      spotFar: 0.2,
      headerLight: 0.4,
    },
  },
  // Rays reach the headline's baseline; the outer 48px of the viewport stay canvas.
  present: { dark, light },
  // Light reaches the header and both page edges; tighter caps hold the text contrast.
  bold: {
    dark: {
      ...dark,
      volume: 1.25,
      curtainShare: 0.5,
      curtainNear: 80,
      curtainBroad: 280,
      rayRest: 1,
      dotRadiusLit: 1.8,
      rippleGain: 0.3,
      spotNear: 0.8,
      spotFar: 0.32,
      headlineCap: 0.52,
      paragraphCap: 0.28,
      headerLight: 1,
      longRays: 0.35,
    },
    light: {
      ...light,
      volume: 1.15,
      curtainShare: 0.5,
      curtainNear: 80,
      curtainBroad: 280,
      rayRest: 1,
      dotRadiusLit: 3,
      rippleGain: 0.3,
      spotNear: 0.8,
      spotFar: 0.32,
      headlineCap: 0.26,
      paragraphCap: 0.15,
      headerLight: 1,
      longRays: 0.35,
    },
  },
};

/** The setting the landing page ships with: "quiet", "present" or "bold". */
export const FIELD_INTENSITY: FieldIntensity = "present";

export function fieldPreset(
  theme: FieldTheme,
  intensity: FieldIntensity = FIELD_INTENSITY,
): FieldPreset {
  return FIELD_PRESETS[intensity][theme];
}
