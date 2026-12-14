import { getHighlighter, highlight } from "fumadocs-core/highlight";
import { dilLanguage } from "@/lib/markdown/dil-grammar";

/**
 * A read-only snippet highlighted at build time. DIL is not a bundled Shiki language, so its
 * grammar is loaded into Fumadocs' shared highlighter first.
 */
export async function CodeSnippet({
  code,
  lang,
  label,
}: {
  code: string;
  lang: "tsx" | "dil";
  label: string;
}) {
  if (lang === "dil") await getHighlighter("js", { langs: [dilLanguage] });
  // not-fumadocs-codeblock opts the snippet out of the Fumadocs per-line padding.
  return (
    <figure className="od-snippet not-fumadocs-codeblock">
      <figcaption>{label}</figcaption>
      {await highlight(code, { lang })}
    </figure>
  );
}
