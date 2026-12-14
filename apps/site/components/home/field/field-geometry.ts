/*
 * Reads the hero's layout into the field's coordinates (CSS pixels from the slot's top left): the
 * demo frame, the header the slot reaches under, the text blocks the light recedes behind, and
 * the lattice's phase. The lattice phase matches the CSS poster and the page backdrop
 * (field.css, sections/backdrop.css): centred, with dots 8.5px above the slot's bottom edge.
 */
import type { FieldGeometry } from "./field-renderer";
import { PROTECT_SLOTS } from "./field-shader";

/** Width from which the hero runs the field's loop and the lattice covers the whole band. */
export const WIDE_QUERY = "(min-width: 768px)";
/** On phones the lattice starts this far below the last call to action. */
const PHONE_LATTICE_GAP = 24;

type Box = [number, number, number, number];

function relative(rect: DOMRect, origin: DOMRect): Box | null {
  return rect.width > 0
    ? [rect.left - origin.left, rect.top - origin.top, rect.width, rect.height]
    : null;
}

/** The box of an element's text (tighter than the element where lines are short). */
function textBox(node: Element | null, origin: DOMRect): Box | null {
  if (!node) return null;
  const range = document.createRange();
  range.selectNodeContents(node);
  return relative(range.getBoundingClientRect(), origin);
}

function elementBox(node: Element | null, origin: DOMRect): Box | null {
  return node ? relative(node.getBoundingClientRect(), origin) : null;
}

function union(boxes: readonly (Box | null)[]): Box | null {
  const present = boxes.filter((box): box is Box => box !== null);
  if (!present.length) return null;
  const left = Math.min(...present.map((b) => b[0]));
  const top = Math.min(...present.map((b) => b[1]));
  const right = Math.max(...present.map((b) => b[0] + b[2]));
  const bottom = Math.max(...present.map((b) => b[1] + b[3]));
  return [left, top, right - left, bottom - top];
}

/** Measures the hero around `slot` (.od-hero-field inside .od-hero-stage). */
export function measureField(slot: HTMLElement, wide: boolean): FieldGeometry {
  const origin = slot.getBoundingClientRect();
  const stage = slot.parentElement;
  const width = Math.max(1, origin.width);
  const height = Math.max(1, origin.height);
  const header = stage
    ? Math.max(0, stage.getBoundingClientRect().top - origin.top)
    : 0;
  const scope = stage ?? document;
  const frameBox = elementBox(scope.querySelector(".od-hero-frame"), origin);
  const frame: [number, number, number, number] = frameBox
    ? [
        frameBox[0],
        frameBox[1],
        frameBox[0] + frameBox[2],
        frameBox[1] + frameBox[3],
      ]
    : [width * 0.08, height * 0.4, width * 0.92, height - 32];
  const headline = textBox(scope.querySelector(".od-hero h1"), origin);
  const copy = textBox(scope.querySelector(".od-hero-copy"), origin);
  const actions = elementBox(scope.querySelector(".od-hero-actions"), origin);
  // One box over the whole text block, so the light recedes smoothly there instead of leaving
  // stripes between the columns; the paragraph has its own, lower cap.
  const boxes = [
    union([headline, copy, actions]),
    copy,
    elementBox(scope.querySelector(".od-install-pill"), origin),
    elementBox(scope.querySelector(".od-hero-pill"), origin),
  ];
  const protect = new Float32Array(PROTECT_SLOTS * 4);
  boxes.forEach((box, index) => {
    if (box) protect.set(box, index * 4);
  });
  const latticeTop =
    !wide && actions ? actions[1] + actions[3] + PHONE_LATTICE_GAP : header;
  const radius = frameBox
    ? parseFloat(
        getComputedStyle(scope.querySelector(".od-hero-frame") ?? slot)
          .borderTopLeftRadius,
      ) || 20
    : 20;
  return {
    width,
    height,
    frame,
    radius,
    grid: [width / 2, height - 8.5],
    header,
    latticeTop,
    protect,
  };
}
