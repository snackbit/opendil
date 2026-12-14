/*
 * The landing page's static source view ships each example as its source text plus packed runs:
 * a flat list of [token, length] pairs produced at build time by pack-source.ts. Runs never cover
 * a line break, so the decoder below can rebuild lines without HTML or a tokenizer in the browser.
 */

/**
 * CSS class per token index, in packed-run order (source-view.css colours them like the Monaco
 * theme in components/workbench/editor/monaco-setup.ts). Index 0 is plain text.
 */
export const sourceTokenClasses = [
  "",
  "od-tk-keyword",
  "od-tk-string",
  "od-tk-number",
  "od-tk-comment",
  "od-tk-bold",
  "od-tk-delimiter",
  "od-tk-bracket-1",
  "od-tk-bracket-2",
  "od-tk-bracket-3",
] as const;

export interface SourceSegment {
  /** Index into sourceTokenClasses. */
  token: number;
  text: string;
}

/** One source line without its line break. */
export type SourceLine = readonly SourceSegment[];

/** Rebuilds the highlighted lines of `source` from its packed runs; throws when they disagree. */
export function sourceLines(
  source: string,
  runs: readonly number[],
): SourceLine[] {
  const lines: SourceSegment[][] = [[]];
  let at = 0;
  const skipBreaks = () => {
    while (source[at] === "\n") {
      lines.push([]);
      at++;
    }
  };
  for (let index = 0; index + 1 < runs.length; index += 2) {
    const token = runs[index] ?? 0;
    const length = runs[index + 1] ?? 0;
    skipBreaks();
    const text = source.slice(at, at + length);
    if (text.length !== length || text.includes("\n"))
      throw new Error("Packed source runs do not match the source text");
    lines[lines.length - 1]?.push({ token, text });
    at += length;
  }
  skipBreaks();
  if (at !== source.length || runs.length % 2 !== 0)
    throw new Error("Packed source runs do not cover the source text");
  return lines;
}

/** The text of a line, as in the source. */
export function lineText(line: SourceLine): string {
  return line.map((segment) => segment.text).join("");
}
