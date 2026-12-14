"use client";
import { useSearchContext } from "fumadocs-ui/contexts/search";
import { Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { routeTransitionType } from "./motion/page-transition";

const sections = [
  { label: "Home", href: "/", active: (path: string) => path === "/" },
  {
    label: "Playground",
    href: "/demo/deployment/",
    active: (path: string) => path.startsWith("/demo/"),
  },
  {
    label: "Docs",
    href: "/docs/",
    active: (path: string) => path.startsWith("/docs"),
  },
];

/**
 * Primary navigation; the current section is marked for assistive technology and with a rule.
 * Links that change section from the shell carry the route transition type (these, the brand
 * mark, and the 404 page's ways back), so moving between sections fades the page while the
 * header stays put.
 * Every other link navigates without a fade on purpose: calls to action and example cards,
 * the docs sidebar and in-article links (reading should not wait on an animation), the
 * playground's example picker, and browser back/forward.
 */
export function PrimaryNav() {
  const path = usePathname();
  return (
    <nav className="od-primary-nav" aria-label="Main navigation">
      {sections.map((section) => (
        <Link
          key={section.href}
          href={section.href}
          transitionTypes={[routeTransitionType]}
          aria-current={section.active(path) ? "page" : undefined}
        >
          {section.label}
        </Link>
      ))}
    </nav>
  );
}

/** Docs search: a labelled field on wide screens and an icon button on narrow ones. */
export function HeaderSearch() {
  const path = usePathname();
  const { enabled, hotKey, setOpenSearch } = useSearchContext();
  if (!enabled || !path.startsWith("/docs")) return null;
  const open = () => setOpenSearch(true);
  return (
    <>
      <button type="button" className="od-search" onClick={open}>
        <Search size={16} aria-hidden="true" />
        Search
        <kbd>
          {hotKey.map((key, index) => (
            <span key={index}>{key.display}</span>
          ))}
        </kbd>
      </button>
      <button
        type="button"
        className="od-icon-button od-search-icon"
        aria-label="Search the docs"
        onClick={open}
      >
        <Search size={18} aria-hidden="true" />
      </button>
    </>
  );
}

/** SiteHeader renders this empty element; docs pages fill it with their menu button. */
export const docsMenuSlotId = "od-docs-menu-slot";

/** Where docs pages place their sidebar menu button on narrow screens (see DocsMenuButton). */
export function DocsMenuSlot() {
  return <span id={docsMenuSlotId} className="od-docs-menu-slot" />;
}
