import { Activity, Network, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import type { ComponentType } from "react";
import { CardSpotlight } from "./card-spotlight";
import { ExampleCapture, type CaptureId } from "./example-capture";
import { PlayOnce } from "./play-once";
import "./sections.css";
import "./examples.css";

interface ExampleCard {
  id: CaptureId;
  title: string;
  category: string;
  description: string;
  Icon: ComponentType<{ size?: number }>;
}

const cards: readonly ExampleCard[] = [
  {
    id: "charts",
    title: "Reactive charts",
    category: "DATA",
    description: "Hover detail and multi-series selection from a document.",
    Icon: Activity,
  },
  {
    id: "pricing",
    title: "Pricing calculator",
    category: "FORMS",
    description: "A seat slider and billing toggle update a derived total.",
    Icon: SlidersHorizontal,
  },
  {
    id: "graph",
    title: "Dependency graph",
    category: "DIAGRAMS",
    description: "Nodes and edges describe topology; selection reveals detail.",
    Icon: Network,
  },
];

/** Screenshots of three playground examples, each linking to its live version. */
export function ExampleCards() {
  return (
    <PlayOnce
      as="section"
      className="od-section od-examples od-container od-lit"
      id="examples"
    >
      <div className="od-section-top">
        <div>
          <div className="od-eyebrow">EXAMPLE SURFACES</div>
          <h2>Interfaces that arrive ready to use.</h2>
          <p className="od-section-intro">
            Calculators, tables, charts, and diagrams, described in the same
            document language.
          </p>
        </div>
        <Link className="od-text-link" href="/demo/deployment/">
          Explore the examples <span aria-hidden="true">↗</span>
        </Link>
      </div>
      <CardSpotlight>
        {cards.map(({ id, title, category, description, Icon }) => (
          <Link
            key={id}
            className="od-example-card od-glass-edge"
            href={"/demo/" + id + "/"}
          >
            <div className="od-example-capture">
              <ExampleCapture id={id} />
            </div>
            <div className="od-example-card-body">
              <span className="od-category">
                <Icon size={14} />
                {category}
              </span>
              <h3>{title}</h3>
              <p>{description}</p>
              <span className="od-text-link">
                Open this example <span aria-hidden="true">↗</span>
              </span>
            </div>
          </Link>
        ))}
      </CardSpotlight>
    </PlayOnce>
  );
}
