import { ChevronDown } from "lucide-react";
import type { HeroExample } from "./hero-examples";
import { SourceScroller } from "./source/source-lines";
import { sourceLines } from "./source/source-runs";

/** The toolbar caption of the landing demo and its poster; hero.css shows it where it fits. */
export function HeroCaption() {
  return (
    <span className="od-hero-caption">
      Not a recording. Drag the slider while it streams.
    </span>
  );
}

/**
 * The landing demo's poster: prerendered, shown without JavaScript and until the renderer chunk
 * has loaded. Without JavaScript it is the final state (hero-frame.css). It repeats the toolbar chrome, shows the example's highlighted source from the same
 * packed runs as the live view, and sketches the output. hero.css gives it the live demo's box, so
 * the swap does not move the page.
 */
export function HeroPoster({
  id,
  example,
}: {
  id: string;
  example: HeroExample;
}) {
  return (
    <div className="od-hero-demo-fallback">
      <div className="od-hero-poster-bar">
        <div className="od-hero-poster-caption">
          <i aria-hidden="true" />
          <i aria-hidden="true" />
          <i aria-hidden="true" />
          <span className="od-hero-poster-file">
            {id}.dil
            <ChevronDown size={16} aria-hidden="true" />
          </span>
          <HeroCaption />
        </div>
      </div>
      <div className="od-hero-poster-panes">
        <div className="od-hero-poster-source">
          <SourceScroller
            lines={sourceLines(example.source, example.runs)}
            label="Example DIL source"
          />
        </div>
        <div className="od-hero-poster-output">
          <div className="od-hero-poster-sketch" aria-hidden="true">
            <i data-part="title" />
            <i data-part="line" />
            <i data-part="track" />
            <i data-part="line" />
            <i data-part="figure" />
            <span data-part="bars">
              <i />
              <i />
              <i />
            </span>
          </div>
          {/* hero-frame.css shows one of the notes, by whether scripts run. */}
          <p className="od-hero-poster-note" data-js="">
            Loading the live renderer…
          </p>
          <p className="od-hero-poster-note" data-no-js="">
            Enable JavaScript to run the live demo.
          </p>
        </div>
      </div>
    </div>
  );
}
