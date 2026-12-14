/*
 * GLSL for the hero's light field: one full-screen triangle and one fragment pass. Coordinates are
 * CSS pixels in the slot, origin top left; the slot reaches up behind the sticky header.
 *
 * The frame's top edge is the light source. Light rises from it in rays projected from a virtual
 * point deep behind the frame, with a halo down its sides; the written share of the edge emits
 * fully. A dot lattice on the 16px grid takes the light: dots near it grow and take its colour.
 * While tokens arrive a spot follows the write head, ripples travel out from it, and lattice dots
 * just behind the head on the source half merge into token dashes. Behind the text blocks the
 * light is compressed under caps so the copy keeps its contrast.
 *
 * Hashes are integer (PCG), so the ray pattern is the same on every GPU.
 */

export const VERTEX_SHADER = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2. - 1., 0., 1.);
}`;

export const FRAGMENT_SHADER = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uRes;
uniform float uDpr;
uniform vec4 uFrame;   // frame box: x0, y0, x1, y1
uniform float uRad;
uniform vec4 uS;       // head x, energy, edge fill, haze time
uniform vec4 uTop;     // header height, lattice start, near and broad curtain heights
uniform vec3 uCanvas, uDot, uLit, uHot, uGlow, uCore;
uniform vec4 uK;       // resting dot alpha, dot alpha gain, volume gain, dot growth
uniform vec4 uK2;      // dot radius at rest and lit, headline light cap, dot protection
uniform vec4 uK3;      // ray structure at rest, resting-lattice protection, broad share, copy cap
uniform vec4 uK4;      // ripple gain, side halo, spot near and far gains
uniform vec4 uK5;      // header light, long rays, ray fringe, mode (0 dark, 1 light)
uniform vec2 uRay;     // light between the rays, ray sharpness
uniform vec2 uGrid;    // a lattice dot centre
uniform vec4 uProt[6]; // text blocks: x, y, w, h (0: whole text block, 1: paragraph)
uniform vec4 uRing[8]; // ripples: x, y, radius, amplitude
out vec4 o;

uint pcg(uint v) {
  uint s = v * 747796405u + 2891336453u;
  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}
float h1(float n) { return float(pcg(uint(int(n) + 1048576))) / 4294967295.; }
float h2(vec2 p) {
  uvec2 q = uvec2(ivec2(p) + 1048576);
  return float(pcg(q.x ^ pcg(q.y))) / 4294967295.;
}
float n1(float x) {
  float i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  return mix(h1(i), h1(i + 1.), f);
}
float n2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y);
}
float sdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
}
// Ray profile along the top edge: irregular, with a few strong beams.
float rayAt(float xe) { return pow(n1(xe / 30. + 3.1) * .7 + n1(xe / 15. + 17.) * .3, 2.2) * 1.9; }
// A long straight ray from o along dir, widening with distance.
float longRay(vec2 p, vec2 o, vec2 dir) {
  vec2 v = p - o;
  float a = dot(v, dir), w = abs(v.x * dir.y - v.y * dir.x), width = 16. + a * .06;
  return smoothstep(0., 90., a) * exp(-(w * w) / (width * width)) * exp(-a / 1500.);
}

void main() {
  vec2 res = uRes / uDpr;
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  float x0 = uFrame.x, y0 = uFrame.y, x1 = uFrame.z, y1 = uFrame.w;
  vec2 c = vec2(x0 + x1, y0 + y1) * .5, hb = vec2(x1 - x0, y1 - y0) * .5;
  float d = max(sdBox(p - c, hb, uRad), 0.);
  float headX = uS.x, E = uS.y, fill = uS.z, t = uS.w;
  bool light = uK5.w > .5;

  // Projection onto the top edge along rays from a virtual source deep behind the frame.
  float depth = 900.;
  float hgt = y0 - p.y, hr = max(hgt, 0.);
  float above = smoothstep(-40., 20., hgt);
  float xe = c.x + (p.x - c.x) * depth / max(y0 + depth - p.y, 1.);
  float inEdge = smoothstep(x0 - 20., x0 + 150., xe) * smoothstep(x1 + 20., x1 - 150., xe);
  float side = max(max(x0 - p.x, p.x - x1), 0.);
  float vb = clamp((p.y - y0) / (y1 - y0), 0., 1.);
  // The written part of the edge emits fully; the rest waits at a lower level.
  float written = max(fill, mix(.45, 1., smoothstep(headX + 110., headX - 110., xe)));

  // Rays soften into a calm halo at rest and sharpen while tokens arrive; haze rises with them.
  float ray = rayAt(xe);
  float haze = n2(vec2(xe / 110., (hgt + t * 52.) / 130.));
  float headRays = exp(-pow((xe - headX) / 150., 2.)) * E;
  float S = mix(1., (uRay.x + pow(ray, uRay.y) * (.55 + .85 * haze)) * (1. + headRays), inEdge * mix(uK3.x, 1., min(E, 1.)));

  // Volume: a near and a broad curtain over the top edge and a halo down the sides. The light
  // falls off toward the viewport's sides, so the outer columns stay canvas.
  float lightSide = 1. - smoothstep(.34, .50, abs(p.x - c.x) / res.x);
  float curtain = (exp(-hr / uTop.z) * (1. - uK3.z) * exp(-side / 90.)
                 + exp(-hr / uTop.w) * uK3.z * exp(-side / 320.)) * above * lightSide;
  float halo = (exp(-d / 22.) * .5 + exp(-d / 110.) * uK4.y) * mix(1., .22, vb) * (1. - above * .6) * lightSide;
  vec2 hp = vec2(headX, y0);
  float hl = length((p - hp) * vec2(1., 1.35));
  float spot = (exp(-hl / 80.) * uK4.z + exp(-hl / 240.) * uK4.w) * E;

  float ringL = 0.;
  for (int i = 0; i < 8; i++) {
    vec4 r = uRing[i];
    if (r.w <= 0.) continue;
    float k = (length(p - r.xy) - r.z) / 18.;
    ringL += exp(-k * k) * r.w;
  }
  ringL *= exp(-d / 340.) * smoothstep(0., 12., d);

  float longR = 0.;
  if (uK5.y > 0.) {
    float w = x1 - x0;
    longR = uK5.y * (longRay(p, vec2(x0 + w * .3, y0), vec2(-.6157, -.788))
                   + longRay(p, vec2(x0 + w * .7, y0), vec2(.788, -.6157)));
  }

  // Text keeps its contrast: light and dots recede behind the text blocks.
  float m = 0., mc = 0.;
  for (int i = 0; i < 6; i++) {
    vec4 r = uProt[i];
    if (r.z <= 0.) continue;
    float k = 1. - smoothstep(0., 80., sdBox(p - r.xy - r.zw * .5, r.zw * .5 + 4., 24.));
    m = max(m, k);
    if (i == 1) mc = k;
  }

  // Behind the text the light is compressed under a cap (softly, so beams dim rather than clip).
  float V = curtain * S * written + halo * .6 + spot + ringL * uK4.x + longR;
  V = mix(V, uK2.z * (1. - exp(-V / uK2.z)), m);
  V = mix(V, uK3.w * (1. - exp(-V / uK3.w)), mc);
  // Under the header glass the light is held to a share of its value, then rises over 96px.
  float H = uTop.x;
  V *= mix(uK5.x * smoothstep(0., H, p.y), 1., smoothstep(H, H + 96., p.y));

  // The bottom fades out; the page backdrop below the hero takes over there.
  float alpha = 1. - smoothstep(res.y - 150., res.y - 4., p.y);

  // Dots: a faint lattice far away; near the light they swell and take its colour.
  vec2 q = p - uGrid;
  vec2 id = floor(q / 16. + .5);
  vec2 cell = q - 16. * id;
  float dm = 1. - max(m * uK2.w, mc);
  float dl = clamp(V * .95 * mix(1., .45, min(E, 1.)), 0., 1.);
  float rg = clamp(ringL * 1.2, 0., 1.) * dm;
  float rr = uK2.x + (uK2.y - uK2.x) * clamp((sqrt(V * uK.w) * mix(1., .7, min(E, 1.)) + rg * .8) * dm, 0., 1.4);

  // Token dashes: just behind the write head, on the source half, runs of 2 to 4 dots merge.
  float len = 2. + floor(h1(id.y * 7. + 3.) * 3.);
  float off = floor(h1(id.y * 13. + 1.) * len);
  float gi = floor((id.x + off) / len);
  float g0 = gi * len - off;
  vec2 g = uGrid + vec2(g0 + (len - 1.) * .5, id.y) * 16.;
  float dx = headX - g.x, dy = y0 - g.y;
  float dash = (1. - smoothstep(56., 96., length(vec2(dx, dy)))) * smoothstep(4., 28., dx)
             * step(.4, h1(gi * 31. + id.y * 17. + 5.)) * step(10., dy)
             * step(g.x + (len - 1.) * 8., c.x) * E * dm;
  // Each dot stretches toward both ends of its run; fully merged, the run is one dash.
  float aL = (g0 - id.x) * 16. * dash, bR = (g0 + len - 1. - id.x) * 16. * dash;
  float ex = max(max(aL - cell.x, cell.x - bR), 0.);
  float sd = length(vec2(ex, cell.y)) - rr * mix(1., .9, dash);
  float cov = clamp(-sd * uDpr + .5, 0., 1.);
  dl = max(dl, dash * .85);

  float far = exp(-d / 560.);
  float aDot = cov * clamp(uK.x * (.6 + .4 * far) * (1. - max(m * uK3.y, mc * .8)) + (uK.y * dl + rg * .7) * dm, 0., 1.);
  aDot *= smoothstep(uTop.y, uTop.y + 40., p.y);
  vec3 dc = mix(uDot, uLit, smoothstep(.06, .5, dl + rg));
  dc = mix(dc, uHot, clamp(rg * .9 + smoothstep(.85, 1.3, V + spot * .5) * .6, 0., 1.));

  vec3 glow = uGlow;
  if (uK5.z > 0.) {
    // Light theme: a faint cyan and rose fringe on the two flanks of each ray.
    float slope = rayAt(xe + 5.) - rayAt(xe - 5.);
    vec3 fringe = slope > 0. ? vec3(.62, .80, 1.) : vec3(.95, .70, .93);
    glow = mix(glow, fringe, clamp(abs(slope) * 3., 0., 1.) * uK5.z * inEdge * above);
  }
  vec3 col;
  if (!light) {
    vec3 gc3 = mix(glow, uCore * .62, smoothstep(.55, 1.5, V));
    col = uCanvas + gc3 * V * uK.z;
  } else {
    col = mix(uCanvas, glow, clamp(V * uK.z, 0., 1.));
    col = mix(col, uCore, clamp(V * V * .4, 0., .75));
  }
  col = mix(col, dc, aDot);
  // Dark: nothing reaches white, so the write head never clips.
  if (!light) col = min(col, vec3(.94));
  // Interleaved-gradient dither, about one 8-bit step.
  float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  col += (ign - .5) / 255.;
  o = vec4(col * alpha, alpha);
}`;

/** Every uniform the renderer sets, in one list so the locations are looked up once. */
export const UNIFORMS = [
  "uRes",
  "uDpr",
  "uFrame",
  "uRad",
  "uS",
  "uTop",
  "uCanvas",
  "uDot",
  "uLit",
  "uHot",
  "uGlow",
  "uCore",
  "uK",
  "uK2",
  "uK3",
  "uK4",
  "uK5",
  "uRay",
  "uGrid",
  "uProt",
  "uRing",
] as const;

export type UniformName = (typeof UNIFORMS)[number];

/** Ripples the shader reads (uRing) and text blocks it protects (uProt). */
export const RING_SLOTS = 8;
export const PROTECT_SLOTS = 6;
