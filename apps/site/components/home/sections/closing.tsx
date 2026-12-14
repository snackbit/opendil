import packageInfo from "@snackbit/opendil/package.json";
import Link from "next/link";
import { repository, repositoryStars } from "@/components/site/repository";
import { absoluteUrl } from "@/lib/source/site-url";
import { CopyButton } from "../copy-button";
import { InstallSample } from "../install-sample";
import { ClosingTabs } from "./closing-tabs";
import { PlayOnce } from "./play-once";
import "./sections.css";
import "./closing.css";

const installation =
  "npm install @snackbit/opendil react react-dom\nnpx opendil copy-assets --out public/opendil";

/** Below this the count reads as a weakness rather than proof, so it stays hidden. */
const starThreshold = 500;

/*
 * Absolute, so the prompt works wherever it is pasted; absoluteUrl adds the base path, which a
 * root-relative "/agent-spec.md" would miss.
 */
const agentPrompt = `Add OpenDIL (@snackbit/opendil) to this React app so model answers render as interactive documents. Put the agent spec from ${absoluteUrl("/agent-spec.md")} in the model's system prompt, and render each answer with DilRenderer as shown in ${absoluteUrl("/docs/getting-started/")}.`;

/** The closing call to action: install for people, a prompt for coding agents. */
export async function Closing() {
  const stars = await repositoryStars();
  return (
    <PlayOnce
      as="section"
      className="od-closing od-container od-lit"
      aria-labelledby="od-closing-title"
    >
      <div className="od-closing-card od-glass od-glass-edge">
        <div className="od-closing-intro">
          <div className="od-eyebrow">GET STARTED</div>
          <h2 id="od-closing-title">Add OpenDIL to your project</h2>
          <p>Open source. Open to what you build.</p>
          <div className="od-closing-actions">
            <Link href="/docs/getting-started/" data-primary="">
              Read the quickstart <span aria-hidden="true">→</span>
            </Link>
            <a href={repository}>
              View on GitHub <span aria-hidden="true">↗</span>
            </a>
          </div>
          <p className="od-closing-meta">
            <span>{packageInfo.license}</span>
            <span>v{packageInfo.version}</span>
            {stars !== null && stars >= starThreshold ? (
              <span>{stars.toLocaleString("en")} stars on GitHub</span>
            ) : null}
          </p>
        </div>
        <ClosingTabs
          install={
            <>
              <InstallSample code={installation} label="Terminal" />
              <p className="od-closing-note">
                <code>copy-assets</code> is only required for iframe isolation.
              </p>
            </>
          }
          agents={
            <div className="od-agent-prompt">
              <div className="od-agent-prompt-header">
                <span>Prompt for your coding agent</span>
                <CopyButton text={agentPrompt} label="Copy prompt" />
              </div>
              <p>{agentPrompt}</p>
              <Link className="od-text-link" href="/docs/agent-spec/">
                About the agent spec
              </Link>
            </div>
          }
        />
      </div>
    </PlayOnce>
  );
}
