"use client";
import { DilRenderer } from "@snackbit/opendil";
import "@snackbit/opendil/styles.css";
import { useSiteTheme } from "@/components/site/site-theme";
import { primaryForeground } from "@/components/workbench/appearance";

/** The hero's primary per appearance, so both renderers on the page agree. */
const primaries = { light: "#5e4cff", dark: "#a79cff" } as const;

/**
 * A bare renderer for the pillar 02 snippet: complete text, no playback, Shadow DOM like the
 * hero demo, following the site theme. Loaded by pillar-render.tsx as its own chunk.
 */
export default function PillarRenderOutput({ source }: { source: string }) {
  const appearance = useSiteTheme();
  const primary = primaries[appearance];
  return (
    <DilRenderer
      text={source}
      mode="shadow"
      appearance={appearance}
      showStatus={false}
      tokens={{
        "--primary": primary,
        "--primary-foreground": primaryForeground(primary),
        "--radius": "12px",
      }}
    />
  );
}
