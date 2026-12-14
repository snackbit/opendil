import { defineConfig, defineDocs } from "fumadocs-mdx/config";
import { rehypeCodeDefaultOptions } from "fumadocs-core/mdx-plugins";
import { metaSchema, pageSchema } from "fumadocs-core/source/schema";
import type { ThemeRegistrationRaw } from "shiki";
import githubDark from "shiki/themes/github-dark-default.mjs";
import githubLight from "shiki/themes/github-light-default.mjs";
import { dilLanguage } from "./lib/markdown/dil-grammar";
import { remarkDocs } from "./lib/markdown/remark-docs";

export const docs = defineDocs({
  dir: "content/docs",
  docs: {
    schema: pageSchema,
    // Keeps the processed Markdown for the .md routes and llms-full.txt.
    postprocess: { includeProcessedMarkdown: true },
  },
  meta: { schema: metaSchema },
});

/**
 * GitHub's default themes keep every token >= 4.5:1 on the code-block surfaces (white in light,
 * --od-surface-subtle in dark; see docs.css). DIL takes the Monaco editor's palette
 * (components/workbench/editor/monaco-setup.ts) so docs and the playground colour it alike.
 */
function codeTheme(
  base: ThemeRegistrationRaw,
  dark: boolean,
): ThemeRegistrationRaw {
  // Full scope names, so they outrank the base theme's broader rules for the same tokens.
  const dil = (scopes: string[], foreground: string) => ({
    scope: scopes.map((scope) => `${scope}.dil`),
    settings: { foreground },
  });
  return {
    ...base,
    name: `opendil-${dark ? "dark" : "light"}`,
    tokenColors: [
      ...(base.tokenColors ?? []),
      dil(
        [
          "punctuation.definition.tag.begin",
          "punctuation.definition.tag.end",
          "punctuation.separator.key-value",
          "punctuation.section.embedded.begin",
          "punctuation.section.embedded.end",
          "variable.other",
          "entity.name.function",
          "keyword.operator",
        ],
        dark ? "#F2F3F7" : "#252838",
      ),
      dil(
        ["markup.heading", "entity.name.tag", "keyword.control"],
        dark ? "#C5A7FF" : "#4935D0",
      ),
      dil(
        [
          "entity.other.attribute-name",
          "string.quoted",
          "markup.inline.raw",
          "markup.underline.link",
          "markup.raw.block",
        ],
        dark ? "#91D7AF" : "#16794B",
      ),
      dil(["constant.numeric"], dark ? "#F2B685" : "#9A5B00"),
      dil(
        ["comment.block", "comment.line.double-slash"],
        dark ? "#8B92A5" : "#626A7C",
      ),
    ],
  };
}

export default defineConfig({
  mdxOptions: {
    // First, so generated spec headings reach remark-heading, search and the TOC.
    remarkPlugins: (plugins) => [remarkDocs, ...plugins],
    rehypeCodeOptions: {
      ...rehypeCodeDefaultOptions,
      themes: {
        light: codeTheme(githubLight, false),
        dark: codeTheme(githubDark, true),
      },
      langs: [dilLanguage],
    },
    // Search indexes prose only: MDX components contribute their text, never their props.
    remarkStructureOptions: { filterElement: () => false },
  },
});
