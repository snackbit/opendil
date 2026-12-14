import { expect, test, type Page } from "@playwright/test";
import { basePathOf, scrollThrough, settle } from "./site-helpers";

/*
 * View transitions (components/site/motion): only links that change section run the route
 * fade; loads, scrolling, other links and back/forward stay instant, and reduced motion
 * animates nothing. An init script records every document.startViewTransition call and, once
 * the transition is ready, the animations running on its pseudo-elements.
 */

interface Recorded {
  types: string[];
  animations: { pseudo: string; name: string; duration: number }[];
  ready: boolean;
  finished: boolean;
}

declare global {
  interface Window {
    viewTransitions?: Recorded[];
  }
}

async function recordViewTransitions(page: Page) {
  await page.addInitScript(() => {
    const calls: Recorded[] = [];
    window.viewTransitions = calls;
    const start = Document.prototype.startViewTransition;
    if (typeof start !== "function") return;
    Document.prototype.startViewTransition = function (
      this: Document,
      ...args: Parameters<Document["startViewTransition"]>
    ) {
      const transition = start.apply(this, args);
      const entry: Recorded = {
        types: [],
        animations: [],
        ready: false,
        finished: false,
      };
      calls.push(entry);
      transition.ready.then(
        () => {
          transition.types.forEach((type) => entry.types.push(type));
          entry.animations = document.getAnimations().flatMap((animation) => {
            const effect = animation.effect;
            const pseudo =
              effect instanceof KeyframeEffect ? effect.pseudoElement : null;
            if (!pseudo?.startsWith("::view-transition")) return [];
            const duration = Number(effect?.getComputedTiming().duration ?? 0);
            const name =
              animation instanceof CSSAnimation
                ? animation.animationName
                : "script";
            return [{ pseudo, name, duration }];
          });
          entry.ready = true;
        },
        () => {
          entry.ready = true;
        },
      );
      const done = () => {
        entry.finished = true;
      };
      transition.finished.then(done, done);
      return transition;
    };
  });
}

const recorded = (page: Page) =>
  page.evaluate(() => window.viewTransitions ?? []);

async function clearRecorded(page: Page) {
  await page.evaluate(() => window.viewTransitions?.splice(0));
}

/** Waits until a transition has started and every recorded one has finished. */
async function startedTransitions(page: Page) {
  await expect
    .poll(async () => (await recorded(page)).length)
    .toBeGreaterThan(0);
  return settledTransitions(page);
}

/** Waits until every recorded transition (possibly none) has finished, then returns them. */
async function settledTransitions(page: Page) {
  await expect
    .poll(async () => (await recorded(page)).every((entry) => entry.finished))
    .toBe(true);
  return recorded(page);
}

const animated = (entries: Recorded[]) =>
  entries.flatMap((entry) =>
    entry.animations.filter((animation) => animation.duration > 0),
  );

const mainNav = (page: Page) =>
  page.getByRole("navigation", { name: "Main navigation" });

/** The absolute URL of a site path ("/docs/") under the configured base path. */
const at = (baseURL: string | undefined, path: string) =>
  new URL(basePathOf(baseURL) + path, baseURL).href;

async function open(page: Page, path: string) {
  await page.goto(path);
  await settle(page);
}

test.beforeEach(async ({ page }) => {
  await recordViewTransitions(page);
});

test("cold loads and scrolling a docs page with live examples start no view transition", async ({
  page,
}) => {
  for (const path of ["./", "docs/getting-started/", "demo/deployment/"]) {
    await open(page, path);
    await page.waitForTimeout(500);
    expect(await recorded(page), path).toEqual([]);
  }
  await open(page, "docs/getting-started/");
  await scrollThrough(page);
  await expect(
    page.locator(".od-live-example .od-stream-demo").first(),
  ).toBeAttached();
  await settle(page);
  expect(await recorded(page), "scrolling the docs").toEqual([]);
});

test("each header section link runs one route transition with an exit and an enter", async ({
  page,
  baseURL,
}) => {
  await open(page, "./");
  const journey: [string, string][] = [
    ["Docs", "/docs/"],
    ["Playground", "/demo/deployment/"],
    ["Docs", "/docs/"],
    ["Home", "/"],
    ["Playground", "/demo/deployment/"],
    ["Home", "/"],
  ];
  for (const [label, path] of journey) {
    await clearRecorded(page);
    await mainNav(page).getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(at(baseURL, path));
    const entries = await startedTransitions(page);
    expect(entries, `to ${label}`).toHaveLength(1);
    const [entry] = entries;
    expect(entry?.types).toContain("od-route");
    const names = (entry?.animations ?? []).map(
      (animation) => `${animation.name} ${animation.duration}`,
    );
    expect(names, `to ${label}`).toEqual(
      expect.arrayContaining(["od-route-exit 120", "od-route-enter 220"]),
    );
  }
});

test("the brand mark runs the route transition home, and none on the home page", async ({
  page,
  baseURL,
}) => {
  const brand = page
    .locator(".od-site-header")
    .getByRole("link", { name: "OpenDIL home" });
  await open(page, "docs/getting-started/");
  await clearRecorded(page);
  await brand.click();
  await expect(page).toHaveURL(at(baseURL, "/"));
  const entries = await startedTransitions(page);
  expect(entries).toHaveLength(1);
  expect(entries[0]?.types).toContain("od-route");

  await settle(page);
  await clearRecorded(page);
  await brand.click();
  await page.waitForTimeout(500);
  expect(await recorded(page), "brand on the home page").toEqual([]);
});

test("links without the route type and back/forward navigate without animating", async ({
  page,
  baseURL,
}) => {
  await open(page, "docs/getting-started/");
  await clearRecorded(page);
  await page
    .locator("#nd-sidebar")
    .getByRole("link", { name: "Theming", exact: true })
    .click();
  await expect(page).toHaveURL(at(baseURL, "/docs/theming/"));
  expect(animated(await settledTransitions(page)), "sidebar link").toEqual([]);

  await clearRecorded(page);
  await page.goBack();
  await expect(page).toHaveURL(at(baseURL, "/docs/getting-started/"));
  expect(animated(await settledTransitions(page)), "back").toEqual([]);
});

test("the theme toggle flips the theme and leaves the page interactive", async ({
  page,
  baseURL,
}) => {
  await open(page, "docs/getting-started/");
  const isDark = () =>
    page.evaluate(() => document.documentElement.classList.contains("dark"));
  const before = await isDark();
  await page
    .getByRole("button", { name: /^Switch to (dark|light) theme$/ })
    .click();
  await expect.poll(isDark).toBe(!before);
  await settledTransitions(page);
  await expect(page.locator("html")).not.toHaveAttribute(
    "data-od-theme-reveal",
  );

  // A click during the reveal is not lost: the reveal ends and the click reaches the link.
  const home = mainNav(page).getByRole("link", { name: "Home", exact: true });
  const box = (await home.boundingBox())!;
  await page
    .getByRole("button", { name: /^Switch to (dark|light) theme$/ })
    .click();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page).toHaveURL(at(baseURL, "/"));
  await expect.poll(isDark).toBe(before);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
});

test.describe("reduced motion", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
  });

  test("route changes and the theme switch animate nothing", async ({
    page,
  }) => {
    await open(page, "./");
    for (const label of ["Docs", "Playground", "Home"]) {
      await clearRecorded(page);
      await mainNav(page)
        .getByRole("link", { name: label, exact: true })
        .click();
      await expect(
        mainNav(page).getByRole("link", { name: label, exact: true }),
      ).toHaveAttribute("aria-current", "page");
      expect(animated(await settledTransitions(page)), label).toEqual([]);
    }
    await clearRecorded(page);
    const dark = await page.evaluate(() =>
      document.documentElement.classList.contains("dark"),
    );
    await page
      .getByRole("button", { name: /^Switch to (dark|light) theme$/ })
      .click();
    await expect
      .poll(() =>
        page.evaluate(() =>
          document.documentElement.classList.contains("dark"),
        ),
      )
      .toBe(!dark);
    expect(await recorded(page), "theme switch").toEqual([]);
  });
});

test("the 404 page renders inside the shell and its links change section with the fade", async ({
  page,
  baseURL,
}) => {
  const response = await page.goto("this-page-does-not-exist/");
  expect(response?.status()).toBe(404);
  await settle(page);
  await expect(page.locator(".od-site-header")).toBeVisible();
  await expect(mainNav(page)).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: "This page does not exist." }),
  ).toBeVisible();
  await expect(page.locator(".od-footer")).toBeVisible();
  const ways = page.getByRole("navigation", { name: "Ways back" });
  await expect(ways.getByRole("link")).toHaveText([
    "Home",
    "Docs",
    "Playground",
  ]);
  await clearRecorded(page);
  await ways.getByRole("link", { name: "Docs", exact: true }).click();
  await expect(page).toHaveURL(at(baseURL, "/docs/"));
  const entries = await startedTransitions(page);
  expect(entries).toHaveLength(1);
  expect(entries[0]?.types).toContain("od-route");
});
