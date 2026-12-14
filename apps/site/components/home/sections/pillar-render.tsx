"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

/*
 * The renderer chunk loads only after the placeholder is on screen. The landing page measures
 * the hero's runtime messages while its slider moves (tests/e2e/interaction-cost.spec.ts), so
 * this second renderer must not mount, or post to a worker, before the visitor scrolls here.
 */
const PillarRenderOutput = dynamic(() => import("./pillar-render-output"), {
  ssr: false,
  loading: () => <PillarRenderPlaceholder />,
});

function PillarRenderPlaceholder() {
  return <div className="od-pillar-render-placeholder" />;
}

/**
 * The pillar 02 live render: `source` mounted once its box really intersects the viewport. The
 * body reserves the render's full height (pillars.css), so mounting it moves nothing below.
 */
export function PillarRender({ source }: { source: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    // Zero root margin, and a positive ratio: an edge that only touches the viewport is not enough.
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.intersectionRatio > 0)) {
        setVisible(true);
        observer.disconnect();
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <figure className="od-snippet od-pillar-render">
      <figcaption>Live render</figcaption>
      <div className="od-pillar-render-body" ref={root}>
        {visible ? (
          <PillarRenderOutput source={source} />
        ) : (
          <PillarRenderPlaceholder />
        )}
      </div>
    </figure>
  );
}
