import { expect, test, type Page } from "@playwright/test";

/*
 * The landing hero's light field (components/home/field/): it animates only while the stream
 * runs or its light decays, on screen, in a visible document, and otherwise requests no
 * animation frames. The slot reports data-field-state ("poster", "running", "rest") and counts
 * the frames it requests in data-field-frames. Without WebGL2 or under forced colours the CSS
 * poster stays; under reduced motion the field draws one still frame.
 *
 * Test browsers render WebGL on the CPU, which the field refuses through
 * failIfMajorPerformanceCaveat. An init script drops that attribute, so no test switch ships;
 * where no WebGL2 context exists at all, the GL assertions are skipped.
 */

async function allowSoftwareGl(page: Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      configurable: true,
      value(this: HTMLCanvasElement, ...args: unknown[]) {
        const options = args[1];
        if (args[0] === "webgl2" && options && typeof options === "object")
          args[1] = { ...options, failIfMajorPerformanceCaveat: false };
        return Reflect.apply(original, this, args);
      },
    });
  });
}

async function skipWithoutWebGl2(page: Page) {
  const available = await page.evaluate(
    () => !!document.createElement("canvas").getContext("webgl2"),
  );
  test.skip(!available, "No WebGL2 context in this browser");
}

const field = (page: Page) => page.locator(".od-hero-field");
const stream = (page: Page, state: "running" | "rest") =>
  page.locator(`.od-hero-frame-light[data-stream="${state}"]`);

/** Animation frames the field requests during `ms`. */
async function framesDuring(page: Page, ms: number) {
  const count = async () =>
    Number((await field(page).getAttribute("data-field-frames")) ?? 0);
  const before = await count();
  await page.waitForTimeout(ms);
  return (await count()) - before;
}

test.describe("with WebGL2", () => {
  test.beforeEach(async ({ page }) => {
    await allowSoftwareGl(page);
    await page.goto("./");
    await skipWithoutWebGl2(page);
  });

  test("the field runs during the stream and requests no frames at rest", async ({
    page,
  }) => {
    await expect(field(page)).toHaveAttribute("data-field-state", "running", {
      timeout: 15000,
    });
    await expect(field(page).locator("canvas")).toHaveCount(1);
    await expect(stream(page, "rest")).toBeAttached({ timeout: 30000 });
    await expect(field(page)).toHaveAttribute("data-field-state", "rest", {
      timeout: 5000,
    });
    expect(await framesDuring(page, 2000)).toBe(0);
  });

  test("a paused stream settles and requests no frames", async ({ page }) => {
    await expect(field(page)).toHaveAttribute("data-field-state", "running", {
      timeout: 15000,
    });
    await page.getByRole("button", { name: "Pause", exact: true }).click();
    // The light decays for about a second, then the loop stops.
    await expect(field(page)).toHaveAttribute("data-field-state", "rest", {
      timeout: 3000,
    });
    expect(await framesDuring(page, 2000)).toBe(0);
    await page.getByRole("button", { name: "Resume", exact: true }).click();
    await expect(field(page)).toHaveAttribute("data-field-state", "running");
  });

  test("the field requests no frames while scrolled past the hero", async ({
    page,
  }) => {
    await expect(field(page)).toHaveAttribute("data-field-state", "running", {
      timeout: 15000,
    });
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(300);
    await expect(stream(page, "running")).toBeAttached();
    expect(await framesDuring(page, 2000)).toBe(0);
    await page.evaluate(() => scrollTo(0, 0));
    await expect.poll(() => framesDuring(page, 300)).toBeGreaterThan(0);
  });
});

test("without WebGL2 the poster stays and the page still streams", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      configurable: true,
      value(this: HTMLCanvasElement, ...args: unknown[]) {
        return args[0] === "webgl2"
          ? null
          : Reflect.apply(original, this, args);
      },
    });
  });
  await page.goto("./");
  await expect(stream(page, "running")).toBeAttached({ timeout: 15000 });
  // Past the idle callback's timeout, the field has had its chance to start.
  await page.waitForTimeout(2500);
  await expect(field(page)).toHaveAttribute("data-field-state", "poster");
  await expect(field(page).locator("canvas")).toHaveCount(0);
  expect(
    await field(page).evaluate(
      (slot) => getComputedStyle(slot, "::before").backgroundImage,
    ),
  ).toContain("radial-gradient");
  await expect(stream(page, "rest")).toBeAttached({ timeout: 30000 });
});

test("under reduced motion the field draws a still frame and never loops", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await allowSoftwareGl(page);
  await page.goto("./");
  await skipWithoutWebGl2(page);
  await expect(field(page)).toHaveAttribute("data-field-state", "rest", {
    timeout: 15000,
  });
  await page.getByRole("button", { name: "Replay", exact: true }).click();
  await expect(stream(page, "running")).toBeAttached();
  expect(await framesDuring(page, 2000)).toBe(0);
  await expect(field(page)).not.toHaveAttribute("data-field-frames");
});

test("under forced colours there is no canvas", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await allowSoftwareGl(page);
  await page.goto("./");
  await expect(stream(page, "running")).toBeAttached({ timeout: 15000 });
  await page.waitForTimeout(2500);
  await expect(field(page).locator("canvas")).toHaveCount(0);
  await expect(field(page)).toBeHidden();
});
