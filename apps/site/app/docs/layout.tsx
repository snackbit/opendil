import { DocsLayout } from "fumadocs-ui/layouts/docs";
import type { ReactNode } from "react";
import { DocsMenuButton, NoNavTitle } from "@/components/site/docs-menu";
import { PageTransition } from "@/components/site/motion/page-transition";
import { baseOptions } from "@/components/site/layout-options";
import { source } from "@/lib/source";

export default function Layout({ children }: { children: ReactNode }) {
  // The docs section enters and exits as a whole on header navigations; the layout persists
  // between docs pages, so moving within the docs stays instant.
  return (
    <PageTransition>
      <DocsLayout
        tree={source.getPageTree()}
        {...baseOptions()}
        nav={{ enabled: true }}
        // The site header carries the brand; the sidebar keeps only the page tree.
        slots={{ header: DocsMenuButton, navTitle: NoNavTitle }}
        sidebar={{ collapsible: false }}
        tabs={false}
      >
        {children}
      </DocsLayout>
    </PageTransition>
  );
}
