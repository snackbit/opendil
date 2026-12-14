import type { Metadata } from "next";
// Shared landing rules load before the hero and section stylesheets their components import.
import "@/components/home/home.css";
import { FieldSlot } from "@/components/home/field/field-slot";
import { Hero } from "@/components/home/hero";
import { heroExamples } from "@/components/home/hero-examples";
import { HeroPreview } from "@/components/home/hero-preview";
import { Closing } from "@/components/home/sections/closing";
import { ExampleCards } from "@/components/home/sections/example-cards";
import { Pillars } from "@/components/home/sections/pillars";
import { RuntimeOverview } from "@/components/home/sections/runtime-overview";
import { WorksWith } from "@/components/home/sections/works-with";
import ogHome from "@/components/home/assets/og-home.png";
import { PageTransition } from "@/components/site/motion/page-transition";

const title = "OpenDIL — Generative interfaces for your agents";
const description =
  "A React renderer for streaming, interactive interfaces. Compose Markdown, controls, charts, and state in one declarative document.";
// Canonical URLs name the production domain, also on preview deployments (as in the Astro site).
const vercelProduction = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const siteUrl =
  process.env.SITE_URL ??
  (vercelProduction ? `https://${vercelProduction}` : "https://opendil.com");
const pageUrl = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { absolute: title },
  description,
  alternates: { canonical: pageUrl },
  // A page-level openGraph replaces the inherited one, so it lists the image itself.
  openGraph: {
    title,
    description,
    type: "website",
    url: pageUrl,
    images: [
      {
        url: ogHome.src,
        width: ogHome.width,
        height: ogHome.height,
        alt: "The OpenDIL landing page: DIL source streaming beside the interface it renders",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
};

export default function HomePage() {
  const examples = heroExamples();
  // The demo loads client-only. Its arrival is a Suspense reveal inside PageTransition, which
  // keeps updates still, so it never starts a view transition (see page-transition.tsx).
  return (
    <PageTransition>
      <main className="od-home">
        {/* The stage spans the viewport; the field slot sits behind the hero and the demo. */}
        <div className="od-hero-stage">
          <FieldSlot />
          <Hero />
          <section className="od-container" aria-label="Source to interface">
            <div className="od-preview-frame">
              <HeroPreview examples={examples} initial="team-budget" />
            </div>
          </section>
        </div>
        <WorksWith />
        <Pillars />
        <RuntimeOverview />
        <ExampleCards />
        <Closing />
      </main>
    </PageTransition>
  );
}
