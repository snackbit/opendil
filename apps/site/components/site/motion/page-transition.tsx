import { ViewTransition, type ReactNode } from "react";

/**
 * The transition type the header's section links put on their navigations (see PrimaryNav).
 * motion.css keys the route animation and the anchored header to it.
 */
export const routeTransitionType = "od-route";

/*
 * Only navigations that carry routeTransitionType animate. Everything else resolves to "none":
 * hard loads and hydration, Suspense reveals such as the landing demo's client-only chunk or
 * lazily mounted docs examples, links without the type, and browser back/forward, which never
 * carries a type. A reveal inside the page is an update of this boundary, and default="none"
 * keeps updates still as well.
 */
const routeClasses = { [routeTransitionType]: "od-route", default: "none" };

/**
 * Fades a page out and the next one in when a header section link navigates. It renders no
 * element of its own: React names the page's top-level elements for the duration of the
 * transition, so grids that select their direct children (the docs layout) keep working.
 * A boundary animates only when it is the outermost thing React inserts or removes. Place it
 * where a section begins: in the section's layout when it has one (the docs, whose layout enters
 * and exits when the section changes and persists between its pages), otherwise in the page.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition default="none" enter={routeClasses} exit={routeClasses}>
      {children}
    </ViewTransition>
  );
}
