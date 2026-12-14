import { expect, test, type Page } from "@playwright/test";

/*
 * landing-sections.spec.ts: the landing page below the hero (components/home/sections). The
 * pillar 02 render waits for the visitor, the runtime diagram respects reduced motion, the
 * closing card's tabs work from the keyboard, and scrolling never duplicates the page's parts.
 */

const pillarRender = ".od-pillar-render-body";
const renderedOutput = `${pillarRender} [data-dil-mode="shadow"]`;

async function openLanding(page: Page) {
  await page.goto("./");
  // The hero demo mounts on its own; the pillar render must not follow it.
  await expect(
    page.locator('.od-hero-output [data-dil-mode="shadow"]'),
  ).toBeAttached();
}

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test.describe(`at ${viewport.width}px`, () => {
    test.use({ viewport });
    test("the pillar render mounts only once scrolled to, in its reserved height", async ({
      page,
    }) => {
      await openLanding(page);
      const body = page.locator(pillarRender);
      await expect(body).toBeAttached();
      await expect(page.locator(renderedOutput)).toHaveCount(0);
      const reserved = await body.evaluate(
        (element) => element.getBoundingClientRect().height,
      );
      await body.scrollIntoViewIfNeeded();
      const output = page.locator(renderedOutput);
      await expect(output).toBeAttached();
      await expect(output.getByText("Within budget")).toBeVisible();
      await expect(output.getByText("3 replicas · 6 vCPU")).toBeVisible();
      const rendered = await body.evaluate(
        (element) => element.getBoundingClientRect().height,
      );
      expect(rendered).toBe(reserved);
    });
  });
}

test.describe("under reduced motion", () => {
  test("the runtime diagram shows its final state", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openLanding(page);
    const diagram = page.getByRole("figure", {
      name: /A cached source prefix and a new chunk/,
    });
    await diagram.scrollIntoViewIfNeeded();
    // Long enough for the whole entrance to have played, were it to play.
    await page.waitForTimeout(2200);
    const state = await diagram.evaluate((element) => {
      const style = (selector: string) => {
        const target = element.querySelector(selector);
        return target ? getComputedStyle(target) : null;
      };
      return {
        cached: style(".od-prefix-cached")?.clipPath,
        chunk: style(".od-prefix-new")?.opacity,
        connectors: Array.from(
          element.querySelectorAll(".od-runtime-connector"),
          (connector) => getComputedStyle(connector).transform,
        ),
      };
    });
    expect(state).toEqual({
      cached: "none",
      chunk: "1",
      connectors: ["none", "none", "none"],
    });
  });
});

test("the closing card's agent prompt is reachable and copyable from the keyboard", async ({
  page,
}) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await openLanding(page);
  const closing = page.getByRole("region", {
    name: "Add OpenDIL to your project",
  });
  await closing.scrollIntoViewIfNeeded();
  const install = closing.getByRole("tab", { name: "Install", exact: true });
  const agents = closing.getByRole("tab", { name: "For agents", exact: true });
  await expect(install).toHaveAttribute("aria-selected", "true");
  await install.focus();
  await page.keyboard.press("ArrowRight");
  await expect(agents).toBeFocused();
  await expect(agents).toHaveAttribute("aria-selected", "true");
  await expect(closing.getByRole("tabpanel")).toHaveCount(1);
  await expect(closing.getByRole("tabpanel")).toContainText(
    "Prompt for your coding agent",
  );
  await page.keyboard.press("Tab");
  const copy = closing.getByRole("button", { name: "Copy prompt" });
  await expect(copy).toBeFocused();
  await page.keyboard.press("Enter");
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("/agent-spec.md");
  // Home and End wrap the roving focus back to each end of the tablist.
  await agents.focus();
  await page.keyboard.press("Home");
  await expect(install).toBeFocused();
  await expect(install).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("End");
  await expect(agents).toBeFocused();
});

test("scrolling the landing page top to bottom leaves one demo, one h1 and one install region", async ({
  page,
}) => {
  await openLanding(page);
  const height = await page.evaluate(
    () => document.documentElement.scrollHeight,
  );
  for (let y = 0; y <= height; y += 600) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(100);
  }
  await page.locator(".od-footer").scrollIntoViewIfNeeded();
  await expect(page.locator(renderedOutput)).toBeAttached();
  await expect(page.locator(".od-stream-demo")).toHaveCount(1);
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(
    page.getByRole("region", { name: "Install OpenDIL", exact: true }),
  ).toHaveCount(1);
});
