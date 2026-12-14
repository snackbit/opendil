import { createHighlighterCoreSync, type HighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import { dilLanguage } from "../../../lib/markdown/dil-grammar";

/*
 * Server-only: tokenizes DIL with the docs' TextMate grammar and packs the result for the landing
 * page's static source view (source-runs.ts decodes it). Imports are relative so unit tests can
 * load this module without the site's "@/" alias.
 */

// Only the scope names matter, so the theme assigns no colours.
const scopeTheme = {
  name: "opendil-scopes",
  type: "dark" as const,
  fg: "#000000",
  bg: "#ffffff",
  settings: [],
};
let highlighter: HighlighterCore | undefined;

/** Indexes into sourceTokenClasses; the three bracket colours follow Bracket. */
const Token = {
  Plain: 0,
  Keyword: 1,
  String: 2,
  Number: 3,
  Comment: 4,
  Bold: 5,
  Delimiter: 6,
  Bracket: 7,
} as const;

/**
 * Maps TextMate scopes to the token colours of the playground's Monaco tokenizer
 * (lib/markdown/dil-monarch.ts with the theme in monaco-setup.ts).
 */
function tokenOf(scopes: string, content: string): number {
  if (/\bcomment\./.test(scopes)) return Token.Comment;
  // Monarch colours a fence's delimiter lines as comments and its body as a string.
  if (/markup\.raw\.block/.test(scopes))
    return /^\s*```/.test(content) ? Token.Comment : Token.String;
  if (
    /string\.|attribute-name|markup\.inline\.raw|markup\.underline\.link/.test(
      scopes,
    )
  )
    return Token.String;
  if (/constant\.numeric/.test(scopes)) return Token.Number;
  if (/markup\.heading|entity\.name\.tag|keyword\.control/.test(scopes))
    return Token.Keyword;
  if (/markup\.bold/.test(scopes)) return Token.Bold;
  if (
    /punctuation\.definition\.tag|punctuation\.separator\.key-value/.test(
      scopes,
    )
  )
    return Token.Delimiter;
  return Token.Plain;
}

/**
 * Packs `source` as [token, length] pairs (see sourceTokenClasses). Brackets outside strings and
 * comments take Monaco's three bracket-pair colours by nesting depth, across lines.
 */
export function packSource(source: string): number[] {
  highlighter ??= createHighlighterCoreSync({
    themes: [scopeTheme],
    langs: [dilLanguage],
    engine: createJavaScriptRegexEngine(),
  });
  const { tokens } = highlighter.codeToTokens(source, {
    lang: "dil",
    theme: scopeTheme.name,
    includeExplanation: "scopeName",
  });
  const runs: number[] = [];
  let depth = 0;
  for (const line of tokens) {
    // Runs never cross a line break, so merging stops at the line's first run.
    const lineStart = runs.length;
    const push = (token: number, length: number) => {
      const last = runs.length - 1;
      if (runs.length > lineStart && runs[last - 1] === token)
        runs[last] = (runs[last] ?? 0) + length;
      else runs.push(token, length);
    };
    for (const token of line) {
      const pieces: { content: string; scopes: { scopeName: string }[] }[] =
        token.explanation ?? [{ content: token.content, scopes: [] }];
      for (const piece of pieces) {
        const scopes = piece.scopes.map((scope) => scope.scopeName).join(" ");
        const kind = tokenOf(scopes, piece.content);
        if (kind === Token.String || kind === Token.Comment) {
          push(kind, piece.content.length);
          continue;
        }
        for (const character of piece.content) {
          if ("{[(".includes(character)) push(Token.Bracket + (depth++ % 3), 1);
          else if ("}])".includes(character)) {
            depth = Math.max(0, depth - 1);
            push(Token.Bracket + (depth % 3), 1);
          } else push(kind, character.length);
        }
      }
    }
  }
  return runs;
}
