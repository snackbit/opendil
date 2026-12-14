// @vitest-environment happy-dom
import { expect, it } from "vitest";
import { packSource } from "../../apps/site/components/home/source/pack-source";
import { createSourceReveal } from "../../apps/site/components/home/source/source-reveal";
import {
  lineText,
  sourceLines,
  sourceTokenClasses,
} from "../../apps/site/components/home/source/source-runs";
import { featuredExamples } from "../../apps/site/lib/examples/catalog";
import { exampleSource } from "../../apps/site/lib/examples/sources";

it.each(featuredExamples.map((example) => example.id))(
  "packed runs of %s rebuild the exact source, line by line",
  (id) => {
    const source = exampleSource(id);
    const runs = packSource(source);
    const lines = sourceLines(source, runs);
    expect(lines.map(lineText)).toEqual(source.split("\n"));
    for (let index = 0; index < runs.length; index += 2) {
      expect(sourceTokenClasses[runs[index] ?? -1]).toBeDefined();
      expect(runs[index + 1]).toBeGreaterThan(0);
    }
  },
);

it("colours DIL like the playground editor", () => {
  const source =
    '<title size="xl">Budget</title>\n{@body const seats = DIL.useState(8)}\n<!-- note -->';
  const [tag, body, comment] = sourceLines(source, packSource(source)).map(
    (line) => line.map(({ token, text }) => [sourceTokenClasses[token], text]),
  );
  expect(tag).toEqual([
    ["od-tk-delimiter", "<"],
    ["od-tk-keyword", "title"],
    ["", " "],
    ["od-tk-string", "size"],
    ["od-tk-delimiter", "="],
    ["od-tk-string", '"xl"'],
    ["od-tk-delimiter", ">"],
    ["", "Budget"],
    ["od-tk-delimiter", "</"],
    ["od-tk-keyword", "title"],
    ["od-tk-delimiter", ">"],
  ]);
  expect(body?.slice(0, 4)).toEqual([
    ["od-tk-bracket-1", "{"],
    ["od-tk-keyword", "@body"],
    ["", " "],
    ["od-tk-keyword", "const"],
  ]);
  expect(body?.slice(-4)).toEqual([
    ["od-tk-bracket-2", "("],
    ["od-tk-number", "8"],
    ["od-tk-bracket-2", ")"],
    ["od-tk-bracket-1", "}"],
  ]);
  expect(comment).toEqual([["od-tk-comment", "<!-- note -->"]]);
});

it("rejects runs that do not match the source", () => {
  expect(() => sourceLines("ab\ncd", [0, 2, 0, 3])).toThrow();
  expect(() => sourceLines("ab\ncd", [0, 2])).toThrow();
});

it("follows the stream to the last line when the rest arrives at once", () => {
  const source = Array.from({ length: 40 }, (_, line) => "line " + line).join(
    "\n",
  );
  const lines = sourceLines(source, packSource(source));
  const scroller = document.createElement("div");
  const code = document.createElement("code");
  for (const line of lines) {
    const element = document.createElement("span");
    element.textContent = line.map(({ text }) => text).join("");
    code.append(element);
  }
  scroller.append(code);
  document.body.append(scroller);
  // happy-dom has no layout, so the pane is 0px tall: scrollTop is the bottom of the tail line,
  // 16px padding plus 21px per line (source-view.css).
  Object.defineProperty(scroller, "scrollTop", { value: 0, writable: true });
  const reveal = createSourceReveal(scroller, code, lines);
  reveal.update(source.indexOf("line 3"));
  expect(scroller.scrollTop).toBe(16 + 4 * 21);
  reveal.update(source.length);
  expect(scroller.scrollTop).toBe(16 + 40 * 21);
  reveal.dispose();
  scroller.remove();
});
