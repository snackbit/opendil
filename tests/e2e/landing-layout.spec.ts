import { expect, test, type Page } from "@playwright/test";

/*
 * The landing hero's first-viewport layout and its small interactions: the demo frame fits the
 * first screen, the page does not shift while the demo arrives, the install disclosure works by
 * keyboard and without JavaScript, the output follows the stream and rests at its top, and the phone toolbar keeps its
 * accessible names. Selectors come from components/home (hero.tsx, install-pill.tsx,
 * hero-preview.tsx) and the shared workbench (streaming-workbench.tsx).
 */

/** Waits for the live demo, which replaces the prerendered poster. */
async function liveDemo(page: Page) {
  await expect(
    page.locator(".od-hero-workbench .od-source-view").first(),
  ).toBeVisible();
}

for (const [width, height] of [
  [1280, 900],
  [1440, 790],
  [1280, 720],
] as const)
  test(`the demo frame ends inside the first viewport at ${width}x${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("./");
    await liveDemo(page);
    const frame = await page.locator(".od-hero-frame").boundingBox();
    expect(frame).not.toBeNull();
    expect((frame?.y ?? 0) + (frame?.height ?? Infinity)).toBeLessThanOrEqual(
      height,
    );
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

for (const [width, height] of [
  [1280, 900],
  [390, 844],
] as const)
  test(`the landing page barely shifts while the demo arrives at ${width}x${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => {
      const scope = window as unknown as { landingShift: number };
      scope.landingShift = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as unknown as {
          value: number;
          hadRecentInput: boolean;
        }[])
          if (!entry.hadRecentInput) scope.landingShift += entry.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto("./");
    await liveDemo(page);
    // Let the stream run for a while: received text must not move the page either.
    await expect(
      page.locator('.od-hero-frame-light[data-stream="running"]'),
    ).toBeAttached();
    await page.waitForTimeout(1500);
    const shift = await page.evaluate(
      () => (window as unknown as { landingShift: number }).landingShift,
    );
    expect(shift).toBeLessThanOrEqual(0.05);
  });

test("the install disclosure opens and closes by keyboard without moving the demo", async ({
  page,
}) => {
  await page.goto("./");
  const pill = page.getByRole("region", { name: "Install OpenDIL" });
  // Escape needs the hydrated pill; the copy button is enabled from then on.
  await expect(pill.getByRole("button", { name: "Copy code" })).toBeEnabled();
  await liveDemo(page);
  const frame = page.locator(".od-hero-frame");
  const before = await frame.boundingBox();
  const summary = pill.locator("summary");
  const details = pill.locator("details");
  const second = pill.getByText("npx opendil copy-assets --out public/opendil");
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(details).toHaveAttribute("open", "");
  await expect(second).toBeVisible();
  expect(await frame.boundingBox()).toEqual(before);
  await page.keyboard.press("Escape");
  await expect(details).not.toHaveAttribute("open");
  await expect(summary).toBeFocused();
  await page.keyboard.press("Space");
  await expect(second).toBeVisible();
  await page.keyboard.press("Space");
  await expect(second).toBeHidden();
  // A press outside closes it too, so it never stays over the demo toolbar.
  await page.keyboard.press("Enter");
  await expect(second).toBeVisible();
  await page.getByRole("heading", { level: 1 }).click();
  await expect(second).toBeHidden();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the install disclosure still shows both commands", async ({ page }) => {
    await page.goto("./");
    const pill = page.getByRole("region", { name: "Install OpenDIL" });
    const second = pill.getByText(
      "npx opendil copy-assets --out public/opendil",
    );
    await expect(second).toBeHidden();
    await pill.locator("summary").click();
    await expect(second).toBeVisible();
  });
});

test("the landing output follows the first stream and rests at its top", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // Slow scripts, as on a real connection: the renderer mounts its output only after the first
  // replay has started, and the pane must still follow it.
  await page.route(/\.js(\?|$)/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    await route.continue();
  });
  await page.goto("./");
  await liveDemo(page);
  // The default example outgrows the pane about halfway through its stream.
  const output = page.getByLabel("Streaming preview", { exact: true });
  await expect
    .poll(() =>
      output.evaluate((element) => element.scrollHeight - element.clientHeight),
    )
    .toBeGreaterThan(0);
  await expect
    .poll(() => output.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(0);
  await expect(
    page.locator('.od-hero-frame-light[data-stream="running"]'),
  ).toBeAttached();
  await expect(
    page.locator('.od-hero-frame-light[data-stream="rest"]'),
  ).toBeAttached({ timeout: 30000 });
  await expect
    .poll(() => output.evaluate((element) => element.scrollTop))
    .toBe(0);
});

test("the landing output returns to its top when the stream rests", async ({
  page,
}) => {
  await page.goto("./");
  await liveDemo(page);
  // service-console is long enough for the output to follow its tail. At about 200 tok/s (ten
  // steps per PageUp from 60) it outgrows the pane after a few seconds and streams for about ten.
  const rate = page.getByRole("slider", {
    name: "Animation speed",
    exact: true,
  });
  for (let step = 0; step < 17; step++) await rate.press("PageUp");
  await page
    .getByRole("combobox", { name: "Demo example", exact: true })
    .click();
  await page.getByRole("option", { name: /service-console\.dil/ }).click();
  const output = page.getByLabel("Streaming preview", { exact: true });
  await expect
    .poll(() => output.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(0);
  // Finish the rest quickly at the fastest rate, so the stream comes to rest by itself.
  await rate.press("End");
  await expect(
    page.getByRole("button", { name: "Reset", exact: true }),
  ).toBeVisible({ timeout: 30000 });
  await expect
    .poll(() => output.evaluate((element) => element.scrollTop))
    .toBe(0);
});

test("the landing page never loads the Monaco editor", async ({ page }) => {
  await page.goto("./");
  await liveDemo(page);
  await expect(page.locator(".od-code-upcoming").first()).toBeAttached();
  await expect(page.locator(".monaco-editor")).toHaveCount(0);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test("the icon-only toolbar buttons keep their accessible names", async ({
    page,
  }) => {
    await page.goto("./");
    await liveDemo(page);
    const toolbar = page.locator(".od-hero-workbench .od-demo-actions");
    for (const name of [
      /^(Pause|Resume)$/,
      /^Replay$/,
      /^(Finish|Reset)$/,
      /^Demo settings$/,
    ]) {
      const button = toolbar.getByRole("button", { name });
      await expect(button).toBeVisible();
      const box = await button.boundingBox();
      expect(box?.width).toBeLessThanOrEqual(32);
      expect(box?.height).toBeLessThanOrEqual(32);
    }
    // The visible labels are clipped, not removed, so they remain the names.
    for (const label of await toolbar.locator(".od-playback-label").all())
      expect((await label.boundingBox())?.width ?? 0).toBeLessThanOrEqual(1);
  });
});
