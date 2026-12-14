import { createRelativeLink } from "fumadocs-ui/mdx";
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
} from "fumadocs-ui/layouts/docs/page";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageTransition } from "@/components/site/motion/page-transition";
import { getMDXComponents } from "@/mdx-components";
import { markdownUrl, source } from "@/lib/source";
import { PageActions } from "./page-actions";

export const dynamicParams = false;

const repository = "https://github.com/snackbit/opendil/blob/main/apps/site/";

export default async function Page(props: PageProps<"/docs/[[...slug]]">) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();
  const MDX = page.data.body;
  // Keyed by URL so a docs-to-docs navigation exits one article and enters the next. DocsPage
  // renders the article and outlines as direct children of the docs grid (docs.css selects them
  // with :has(> #nd-toc)); PageTransition adds no element, so they stay direct children. The
  // sidebar and header live in layouts and stay still.
  return (
    <PageTransition key={page.url}>
      <DocsPage toc={page.data.toc} full={page.data.full ?? false}>
        <DocsTitle>{page.data.title}</DocsTitle>
        <DocsDescription className="mb-0">
          {page.data.description}
        </DocsDescription>
        <PageActions
          markdownUrl={markdownUrl(page)}
          githubUrl={repository + "content/docs/" + page.path}
        />
        <DocsBody>
          <MDX
            components={getMDXComponents({
              a: createRelativeLink(source, page),
            })}
          />
        </DocsBody>
      </DocsPage>
    </PageTransition>
  );
}

export function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(
  props: PageProps<"/docs/[[...slug]]">,
): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();
  return { title: page.data.title, description: page.data.description ?? null };
}
