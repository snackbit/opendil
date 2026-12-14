import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { InstallPill } from "./install-pill";
import "./hero.css";

/** The landing headline, calls to action, and install command. */
export function Hero() {
  return (
    <section className="od-hero od-container">
      <div className="od-hero-head">
        <h1>
          Generative interfaces
          <br />
          <span>For your agents</span>
        </h1>
        <p className="od-hero-pill od-glass-edge">
          Open source · Apache 2.0 · React 19
        </p>
      </div>
      <p className="od-hero-copy">
        Render DIL (Dynamic Interface Language) in your React app: Markdown,
        charts, and live controls in one streaming document, usable before it
        finishes.
      </p>
      <div className="od-hero-actions">
        <Link
          className="od-hero-cta"
          data-variant="primary"
          href="/demo/deployment/"
        >
          Open playground
          <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
        <Link className="od-hero-cta od-glass-edge" href="/docs/">
          Read the docs
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
      <InstallPill />
    </section>
  );
}
