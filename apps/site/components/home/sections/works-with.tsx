import { repository } from "@/components/site/repository";
import { PlayOnce } from "./play-once";
import "./sections.css";
import "./backdrop.css";

/** The runnable chat apps in the repository's examples/ folder, described from their READMEs. */
const exampleApps = [
  {
    folder: "next-ai-sdk",
    name: "Next.js + AI SDK",
    detail: "Streaming chat on the App Router",
  },
  {
    folder: "vite-sse",
    name: "Vite + server-sent events",
    detail: "Streaming chat with fetch, no AI SDK",
  },
] as const;

/** A quiet row under the hero linking the shipped example apps on GitHub. */
export function WorksWith() {
  return (
    <PlayOnce
      as="section"
      className="od-works-with od-container"
      aria-label="Example apps"
    >
      <span className="od-works-with-label">Runnable examples</span>
      <ul>
        {exampleApps.map(({ folder, name, detail }) => (
          <li key={folder}>
            <a href={repository + "/tree/main/examples/" + folder}>
              <strong>{name}</strong>
              <span>{detail}</span>
              <span aria-hidden="true">↗</span>
            </a>
          </li>
        ))}
      </ul>
    </PlayOnce>
  );
}
