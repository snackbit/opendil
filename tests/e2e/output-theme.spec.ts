import { expect, test, type Locator, type Page } from "@playwright/test";
import { closeSettings } from "./site-demo-page";

/*
 * Generated output follows the site theme until the visitor picks an output appearance: dark
 * output uses the package's light primary (#eeeeee), light output its near-black (#202020), and
 * the preview pane's canvas matches the output rather than the site.
 */

const primaryOf = (scope: Locator) =>
  scope.evaluate((element) =>
    getComputedStyle(element).getPropertyValue("--primary").trim(),
  );

async function expectOutput(root: Locator, appearance: "light" | "dark") {
  const scope = root.locator(".od-hero-output .dil-scope").first();
  await expect(scope).toHaveAttribute("data-theme", appearance);
  await expect
    .poll(() => primaryOf(scope))
    .toBe(appearance === "dark" ? "#eeeeee" : "#202020");
  await expect(root.locator(".od-hero-preview")).toHaveCSS(
    "background-color",
    appearance === "dark" ? "rgb(23, 23, 23)" : "rgb(255, 255, 255)",
  );
}

async function openOutputAppearance(page: Page) {
  await page
    .getByRole("button", { name: "Demo settings", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Output appearance", exact: true })
    .click();
}

test.describe("dark site", () => {
  test.use({ colorScheme: "dark" });

  test("the playground renders dark output until the visitor overrides it, and Reset follows again", async ({
    page,
  }) => {
    await page.goto("demo/deployment/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const workbench = page.locator(".od-demo-workspace");
    await expectOutput(workbench, "dark");

    // The settings show the effective values while they follow the site.
    await openOutputAppearance(page);
    await expect(
      page.getByRole("radio", { name: "Dark output", exact: true }),
    ).toHaveAttribute("data-state", "on");
    const color = page.getByLabel("Output primary color", { exact: true });
    await expect(color).toHaveValue("#eeeeee");

    await page
      .getByRole("radio", { name: "Light output", exact: true })
      .click();
    await expect(color).toHaveValue("#202020");
    await closeSettings(page);
    await expectOutput(workbench, "light");
    // The site itself stays dark.
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await expectOutput(workbench, "dark");
  });

  test("docs live examples render dark output", async ({ page }) => {
    await page.goto("docs/getting-started/");
    const example = page.locator(".od-live-example").first();
    await example.scrollIntoViewIfNeeded();
    await expectOutput(example, "dark");
  });
});

test.describe("light site", () => {
  test.use({ colorScheme: "light" });

  test("the playground and docs examples render light output", async ({
    page,
  }) => {
    await page.goto("demo/deployment/");
    await expectOutput(page.locator(".od-demo-workspace"), "light");
    await page.goto("docs/getting-started/");
    const example = page.locator(".od-live-example").first();
    await example.scrollIntoViewIfNeeded();
    await expectOutput(example, "light");
  });
});
