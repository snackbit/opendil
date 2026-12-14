/*
 * Raw WebGL2 for the light field: context, program, uniforms, size and one draw call per frame.
 * No React and no DOM reads beyond the canvas; hero-field.tsx measures the page and decides when
 * to draw. Output is premultiplied, so the canvas composites over the page without a halo.
 */
import type { FieldPreset, Rgb } from "./field-presets";
import {
  FRAGMENT_SHADER,
  PROTECT_SLOTS,
  RING_SLOTS,
  UNIFORMS,
  VERTEX_SHADER,
  type UniformName,
} from "./field-shader";

/** Layout in CSS pixels, in the slot's coordinates (origin at its top left). */
export interface FieldGeometry {
  readonly width: number;
  readonly height: number;
  /** The demo frame: left, top, right, bottom. */
  readonly frame: readonly [number, number, number, number];
  readonly radius: number;
  /** Centre of one lattice dot; the others sit every 16px from it. */
  readonly grid: readonly [number, number];
  /** Height of the header the slot reaches under. */
  readonly header: number;
  /** The lattice starts here (below the calls to action on phones). */
  readonly latticeTop: number;
  /** Text blocks as x, y, w, h: the whole text block first, the paragraph second. */
  readonly protect: Float32Array;
}

/** What changes per frame. */
export interface FieldFrame {
  /** Write head, in CSS pixels along the frame's top edge. */
  readonly head: number;
  readonly energy: number;
  /** 1 when the whole top edge is lit. */
  readonly fill: number;
  readonly haze: number;
  /** Ripples as x, y, radius, amplitude; RING_SLOTS entries. */
  readonly rings: Float32Array;
}

/** The device pixel ratio cap: 2 for canvases up to 4.2 million device pixels, else 1.5. */
export function capPixelRatio(
  devicePixelRatio: number,
  width: number,
  height: number,
  limit = 2,
): number {
  const wanted = Math.min(devicePixelRatio || 1, limit);
  if (wanted <= 1.5) return wanted;
  return width * height * wanted * wanted <= 4.2e6 ? wanted : 1.5;
}

const attributes: WebGLContextAttributes = {
  alpha: true,
  premultipliedAlpha: true,
  antialias: false,
  depth: false,
  stencil: false,
  powerPreference: "low-power",
  failIfMajorPerformanceCaveat: true,
};

const unit = (color: Rgb): [number, number, number] => [
  color[0] / 255,
  color[1] / 255,
  color[2] / 255,
];

type Locations = Record<UniformName, WebGLUniformLocation | null>;

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  console.error(gl.getShaderInfoLog(shader));
  return null;
}

function link(gl: WebGL2RenderingContext) {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  console.error(gl.getProgramInfoLog(program));
  return null;
}

export class FieldRenderer {
  private locations: Locations | null = null;
  private pixelRatio = 1;
  private geometry: FieldGeometry | null = null;
  private preset: FieldPreset | null = null;

  private constructor(
    readonly canvas: HTMLCanvasElement,
    private readonly gl: WebGL2RenderingContext,
  ) {}

  /** A renderer on `canvas`, or null where WebGL2 is missing, slow (software) or fails. */
  static create(canvas: HTMLCanvasElement): FieldRenderer | null {
    const gl = canvas.getContext("webgl2", attributes);
    if (!gl) return null;
    const renderer = new FieldRenderer(canvas, gl);
    if (!renderer.setup()) {
      renderer.dispose();
      return null;
    }
    return renderer;
  }

  /** Builds the program and restores state; also used after a restored context loss. */
  setup(): boolean {
    const { gl } = this;
    const program = link(gl);
    if (!program) return false;
    gl.useProgram(program);
    gl.bindVertexArray(gl.createVertexArray());
    const locations = {} as Locations;
    for (const name of UNIFORMS)
      locations[name] = gl.getUniformLocation(program, name);
    this.locations = locations;
    if (this.preset) this.setPreset(this.preset);
    if (this.geometry) this.setGeometry(this.geometry, this.pixelRatio);
    return true;
  }

  get lost(): boolean {
    return this.gl.isContextLost();
  }

  setPreset(preset: FieldPreset): void {
    this.preset = preset;
    const { gl, locations: u } = this;
    if (!u || gl.isContextLost()) return;
    const p = preset;
    gl.uniform3fv(u.uCanvas, unit(p.canvas));
    gl.uniform3fv(u.uDot, unit(p.dot));
    gl.uniform3fv(u.uLit, unit(p.lit));
    gl.uniform3fv(u.uHot, unit(p.hot));
    gl.uniform3fv(u.uGlow, unit(p.glow));
    gl.uniform3fv(u.uCore, unit(p.core));
    gl.uniform4f(u.uK, p.dotAlphaRest, p.dotAlphaGain, p.volume, p.dotGrowth);
    gl.uniform4f(
      u.uK2,
      p.dotRadiusRest,
      p.dotRadiusLit,
      p.headlineCap,
      p.dotProtect,
    );
    gl.uniform4f(
      u.uK3,
      p.rayRest,
      p.restProtect,
      p.curtainShare,
      p.paragraphCap,
    );
    gl.uniform4f(u.uK4, p.rippleGain, p.sideHalo, p.spotNear, p.spotFar);
    gl.uniform4f(
      u.uK5,
      p.headerLight,
      p.longRays,
      p.fringe,
      p.canvas[0] > 128 ? 1 : 0,
    );
    gl.uniform2f(u.uRay, p.rayFloor, p.raySharpness);
    if (this.geometry) this.setTop(this.geometry);
  }

  private setTop(g: FieldGeometry) {
    const { gl, locations: u, preset } = this;
    if (!u || !preset) return;
    gl.uniform4f(
      u.uTop,
      g.header,
      g.latticeTop,
      preset.curtainNear,
      preset.curtainBroad,
    );
  }

  /** Sizes the drawing buffer for `geometry` at `pixelRatio` and sets the layout uniforms. */
  setGeometry(geometry: FieldGeometry, pixelRatio: number): void {
    this.geometry = geometry;
    this.pixelRatio = pixelRatio;
    const { gl, canvas, locations: u } = this;
    const width = Math.max(1, Math.round(geometry.width * pixelRatio));
    const height = Math.max(1, Math.round(geometry.height * pixelRatio));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    if (!u || gl.isContextLost()) return;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(u.uRes, width, height);
    gl.uniform1f(u.uDpr, width / Math.max(1, geometry.width));
    gl.uniform4f(u.uFrame, ...geometry.frame);
    gl.uniform1f(u.uRad, geometry.radius);
    gl.uniform2f(u.uGrid, ...geometry.grid);
    gl.uniform4fv(u.uProt, geometry.protect, 0, PROTECT_SLOTS * 4);
    this.setTop(geometry);
  }

  draw(frame: FieldFrame): void {
    const { gl, locations: u } = this;
    if (!u || gl.isContextLost()) return;
    gl.uniform4f(u.uS, frame.head, frame.energy, frame.fill, frame.haze);
    gl.uniform4fv(u.uRing, frame.rings, 0, RING_SLOTS * 4);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Releases the GPU context at once instead of waiting for garbage collection. */
  dispose(): void {
    this.locations = null;
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
