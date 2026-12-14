import { expect, test, type Page } from "@playwright/test";

/*
 * The landing hero's first-viewport layout and its small interactions: the demo frame fits the
 * first screen, the page does not shift while the demo arrives, the install disclosure works by
 * keyboard and without JavaScript, both panes follow the stream only while following is on, the
 * output rests at its top, a resumed stream continues where it paused, and the phone toolbar keeps
 * its accessible names. Selectors come from components/home (hero.tsx, install-pill.tsx,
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

test("both landing panes follow the stream only while following is on, and the output rests at its top", async ({
  page,
}) => {
  await page.goto("./");
  await liveDemo(page);
  // Demo settings belong to one example, so switch first and hold the stream at 1 tok/s while
  // following is switched off.
  const rate = page.getByRole("slider", {
    name: "Animation speed",
    exact: true,
  });
  await rate.press("Home");
  await page
    .getByRole("combobox", { name: "Demo example", exact: true })
    .click();
  await page.getByRole("option", { name: /service-console\.dil/ }).click();
  const settings = page.getByRole("button", {
    name: "Demo settings",
    exact: true,
  });
  const followSetting = page.getByRole("checkbox", {
    name: "Follow streaming content",
  });
  await settings.click();
  await followSetting.uncheck();
  // service-console streams for about ten seconds at 200 tok/s and outgrows both panes early.
  const tokens = page.getByRole("spinbutton", { name: "Tokens per second" });
  await tokens.fill("200");
  await tokens.press("Tab");
  await page.keyboard.press("Escape");
  const output = page.getByLabel("Streaming preview", { exact: true });
  const source = page.locator(".od-hero-workbench .od-source-view");
  const scrollTop = (pane: typeof output) =>
    pane.evaluate((element) => element.scrollTop);
  const overflow = (pane: typeof output) =>
    pane.evaluate((element) => element.scrollHeight - element.clientHeight);
  // Without following, neither pane moves while the stream outgrows them.
  await expect.poll(() => overflow(output)).toBeGreaterThan(0);
  expect(await overflow(source)).toBeGreaterThan(0);
  expect(await scrollTop(source)).toBe(0);
  expect(await scrollTop(output)).toBe(0);
  // Switched back on mid-stream, both follow again.
  await settings.click();
  await followSetting.check();
  await page.keyboard.press("Escape");
  await expect.poll(() => scrollTop(source)).toBeGreaterThan(0);
  await expect.poll(() => scrollTop(output)).toBeGreaterThan(0);
  // Finish the rest quickly at the fastest rate, so the stream comes to rest by itself.
  await rate.press("End");
  await expect(
    page.getByRole("button", { name: "Reset", exact: true }),
  ).toBeVisible({ timeout: 30000 });
  await expect.poll(() => scrollTop(output)).toBe(0);
});

test("a resumed landing stream continues where it paused, and both end states match", async ({
  page,
}) => {
  await page.goto("./");
  await liveDemo(page);
  const progress = page.getByRole("progressbar", {
    name: "Demo source received",
  });
  const received = async () =>
    Number(await progress.getAttribute("aria-valuenow"));
  // The picker's options carry each example's token count.
  await page
    .getByRole("combobox", { name: "Demo example", exact: true })
    .click();
  const option = await page
    .getByRole("option", { selected: true })
    .textContent();
  await page.keyboard.press("Escape");
  const tokens = Number(
    /([\d,]+) tok/.exec(option ?? "")?.[1]?.replace(/,/g, ""),
  );
  const pause = page.getByRole("button", { name: "Pause", exact: true });
  const resume = page.getByRole("button", { name: "Resume", exact: true });
  await expect.poll(received).toBeGreaterThanOrEqual(10);
  await pause.click();
  const paused = await received();
  await page.waitForTimeout(1500);
  expect(await received()).toBe(paused);
  const resumedAt = Date.now();
  await resume.click();
  // Give the stream a few frames, then allow only the share 60 tok/s delivers since Resume (plus
  // rounding); crediting the pause would add 1.5s worth at once.
  await page.waitForTimeout(250);
  const resumed = await received();
  const allowed = ((((Date.now() - resumedAt) / 1000) * 60) / tokens) * 100 + 1;
  expect(resumed).toBeGreaterThan(paused);
  expect(resumed - paused).toBeLessThanOrEqual(allowed);
  // Finished by Finish or by itself, the stream shows the same disabled Pause.
  await page.getByRole("button", { name: "Finish", exact: true }).click();
  await expect(pause).toBeDisabled();
  await expect(resume).toHaveCount(0);
  await page
    .getByRole("slider", { name: "Animation speed", exact: true })
    .press("End");
  await page.getByRole("button", { name: "Replay", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Reset", exact: true }),
  ).toBeVisible();
  expect(await received()).toBe(100);
  await expect(pause).toBeDisabled();
  await expect(resume).toHaveCount(0);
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
