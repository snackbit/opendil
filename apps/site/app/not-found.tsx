import type { Metadata } from "next";
import Link from "next/link";
import {
  PageTransition,
  routeTransitionType,
} from "@/components/site/motion/page-transition";
import "@/components/site/not-found.css";

export const metadata: Metadata = { title: "Page not found" };

/** Unknown URLs: a static page inside the shared header and footer, with the three ways back in. */
export default function NotFound() {
  return (
    <PageTransition>
      <main className="od-container od-not-found">
        <p className="od-not-found-code">404</p>
        <h1>This page does not exist.</h1>
        <p>The address may be mistyped, or the page has moved.</p>
        <nav aria-label="Ways back">
          <Link
            href="/"
            className="od-not-found-primary"
            transitionTypes={[routeTransitionType]}
          >
            Home
          </Link>
          <Link href="/docs/" transitionTypes={[routeTransitionType]}>
            Docs
          </Link>
          <Link
            href="/demo/deployment/"
            transitionTypes={[routeTransitionType]}
          >
            Playground
          </Link>
        </nav>
      </main>
    </PageTransition>
  );
}
