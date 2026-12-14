"use client";
import Image, { type StaticImageData } from "next/image";
import {
  useSiteTheme,
  type SiteAppearance,
} from "@/components/site/site-theme";
import chartsDark from "../assets/charts-dark.png";
import charts from "../assets/charts.png";
import graphDark from "../assets/graph-dark.png";
import graph from "../assets/graph.png";
import pricingDark from "../assets/pricing-dark.png";
import pricing from "../assets/pricing.png";

export type CaptureId = "charts" | "pricing" | "graph";

interface Capture {
  image: StaticImageData;
  /** The appearance the capture was taken in; it picks the backing colour behind the image. */
  appearance: SiteAppearance;
}

/*
 * The output of /demo/{id}/: its first bordered box at 596 CSS px wide with a 1px margin, at
 * device scale 2, on the output canvas of its appearance. The light files keep their names:
 * charts.png is also the Open Graph image of the landing and demo pages.
 */
const lightCaptures: Record<CaptureId, Capture> = {
  charts: { image: charts, appearance: "light" },
  pricing: { image: pricing, appearance: "light" },
  graph: { image: graph, appearance: "light" },
};

const darkCaptures: Record<CaptureId, Capture> = {
  charts: { image: chartsDark, appearance: "dark" },
  pricing: { image: pricingDark, appearance: "dark" },
  graph: { image: graphDark, appearance: "dark" },
};

/**
 * One playground capture that follows the site theme; light in server markup. The images load
 * lazily below the fold, after hydration has picked the visitor's theme.
 */
export function ExampleCapture({ id }: { id: CaptureId }) {
  const theme = useSiteTheme();
  const { image, appearance } = (
    theme === "dark" ? darkCaptures : lightCaptures
  )[id];
  return (
    <Image
      src={image}
      alt=""
      data-capture={appearance}
      sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 360px"
    />
  );
}
