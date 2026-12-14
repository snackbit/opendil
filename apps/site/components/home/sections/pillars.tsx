import { CodeSnippet } from "./code-snippet";
import { PillarRender } from "./pillar-render";
import { PlayOnce } from "./play-once";
import { StreamMeter } from "./stream-meter";
import "./sections.css";
import "./pillars.css";

/** The streaming component from the Quickstart (content/docs/getting-started.mdx), trimmed. */
const reactIntegration = `import { DilRenderer } from "@snackbit/opendil";
import "@snackbit/opendil/styles.css";

<DilRenderer
  key={run}
  text={pricing.slice(0, length)}
  isStreaming={streaming}
/>`;

/*
 * Rendered live beside its source. Keep it free of a Markdown "#" heading, a "Team members"
 * control and euro amounts: landing tests address the hero demo by those. Keep lines at or
 * under 55 characters so the pane shows them without scrolling from 1280px wide.
 */
const scaleSource = `{@body const [replicas, setReplicas] = DIL.useState(3)}
<title size="lg">Scale the API</title>
<slider
  aria-label="Replicas"
  min={1}
  max={9}
  value={replicas}
  onChange={setReplicas}
/>
<text tabularNums>
  {replicas} replicas · {replicas * 2} vCPU
</text>
<Chart
  content={{
    chartType: "bar",
    xKey: "zone",
    series: [{ dataKey: "pods", label: "Pods" }],
    data: ["a", "b", "c"].map((zone, i) => ({
      zone: "Zone " + zone,
      pods: replicas * (3 - i),
    })),
  }}
/>
<badge color={replicas > 6 ? "warning" : "success"}>
  {replicas > 6 ? "Over budget" : "Within budget"}
</badge>`;

const modeLine = `<DilRenderer text={answer} mode="shadow" />`;

/**
 * The three product promises, as ruled rows with the code behind each. Pillars 01 and 02 are lit
 * (pillars.css); 03 stays unlit.
 */
export function Pillars() {
  return (
    <section className="od-section od-pillars od-container">
      <PlayOnce as="article" className="od-pillar od-lit">
        <div className="od-pillar-text">
          <h2>Useful before it’s finished.</h2>
          <p>
            Readers use what has arrived while the rest streams. Pass the
            growing text and <code>isStreaming</code>; OpenDIL keeps what is
            already on screen and renders the rest as it lands.
          </p>
        </div>
        <div className="od-pillar-visual od-glow">
          <CodeSnippet code={reactIntegration} lang="tsx" label="answer.tsx" />
          <StreamMeter />
        </div>
      </PlayOnce>
      <PlayOnce as="article" className="od-pillar od-lit">
        <div className="od-pillar-text">
          <h2>More than a text response.</h2>
          <p>
            Mix Markdown, charts, tables, diagrams, and form controls. Reactive
            state and expressions let the document respond to its reader. This
            document renders live beside its source.
          </p>
        </div>
        <div className="od-pillar-visual od-pillar-pair od-glow">
          <CodeSnippet code={scaleSource} lang="dil" label="scale.dil" />
          <PillarRender source={scaleSource} />
        </div>
      </PlayOnce>
      <PlayOnce as="article" className="od-pillar">
        <div className="od-pillar-text">
          <h2>A boundary you can inspect.</h2>
          <p>
            The <code>mode</code> prop decides where an answer renders. The
            package default is a sandboxed iframe with no origin; the demos on
            this page run in Shadow DOM mode. In every mode, expressions run in
            a bounded QuickJS worker, never as JavaScript in your page.
          </p>
        </div>
        <div className="od-pillar-visual">
          <CodeSnippet code={modeLine} lang="tsx" label="Shadow DOM mode" />
        </div>
      </PlayOnce>
    </section>
  );
}
