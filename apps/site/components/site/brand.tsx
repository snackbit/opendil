"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { routeTransitionType } from "./motion/page-transition";

/**
 * The OpenDIL wordmark with its violet terminal dot (DESIGN.md section 2). It leads home with the
 * route transition, like the header's section links; on the home page it carries no type, so a
 * click there does not fade a page that stays put.
 */
export function Brand() {
  const home = usePathname() === "/";
  return (
    <Link
      className="od-brand"
      href="/"
      aria-label="OpenDIL home"
      {...(home ? {} : { transitionTypes: [routeTransitionType] })}
    >
      <span>OpenDIL</span>
      <span className="od-brand-dot" aria-hidden="true">
        .
      </span>
    </Link>
  );
}
