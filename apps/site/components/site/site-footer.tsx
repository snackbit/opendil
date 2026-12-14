"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brand } from "./brand";
import "./footer.css";
import { repository } from "./repository";

/** Footer for the landing page and playground; docs pages end with their own navigation. */
export function SiteFooter() {
  if (usePathname().startsWith("/docs")) return null;
  return (
    <footer className="od-footer od-colophon od-container">
      <div className="od-colophon-lead">
        <Brand />
        <p>Open source. Built for your application.</p>
      </div>
      <nav aria-label="Footer">
        <ul>
          <li>
            <Link href="/docs/">Documentation</Link>
          </li>
          <li>
            <a href={repository}>GitHub</a>
          </li>
          <li>
            <a href={repository + "/blob/main/LICENSE"}>Apache 2.0</a>
          </li>
          <li>
            <a href={repository + "/releases"}>Releases</a>
          </li>
        </ul>
      </nav>
      <p className="od-footer-credit">
        Made by <a href="https://turtledev.net">Felix Faust</a>.
      </p>
    </footer>
  );
}
