"use client";
import type { PointerEvent, ReactNode } from "react";

/**
 * The example grid. A mouse pointer over a card moves the light on its border: the handler only
 * writes the pointer position to the card's --od-spot-x/--od-spot-y, and sections.css draws the
 * light for fine pointers outside reduced motion. Touch and pen input leave the border plain.
 */
export function CardSpotlight({ children }: { children: ReactNode }) {
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || !(event.target instanceof Element))
      return;
    const card = event.target.closest<HTMLElement>(".od-example-card");
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty("--od-spot-x", `${event.clientX - box.left}px`);
    card.style.setProperty("--od-spot-y", `${event.clientY - box.top}px`);
  };
  return (
    <div className="od-example-grid" onPointerMove={follow}>
      {children}
    </div>
  );
}
