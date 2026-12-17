import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { networks } from "../lib/model";
import { labels } from "../app/ui";
test.beforeEach(async ({ page }) => {
  await page.goto("/studio");
  await page.getByText("Welcome back!").waitFor();
  await page.waitForLoadState("networkidle");
  if (!(await page.locator(".quota").getByText("Demo mode").count())) {
    await page.locator("nav button").nth(5).click();
    await page.getByRole("switch", { name: "Demo", exact: true }).check();
    await page.locator("nav button").first().click();
  }
});
test("compose, switch platforms, edit, regenerate, refine, download, restore and delete", async ({
  page,
}) => {
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await press("Create Content");
  await page.getByRole("button", { name: /^Platforms / }).click();
  await page.getByRole("checkbox").nth(1).uncheck();
  await page.getByRole("checkbox").nth(1).check();
  await press("Done");
  await press("Generate Content");
  for (const p of networks) {
    await press(labels[p] + " preview");
    await expect(page.locator("article." + p)).toBeVisible();
  }
  await press("Instagram preview");
  await page
    .locator(".editbox textarea")
    .fill("A first sentence. One more sentence.");
  await expect(page.locator("article")).toContainText("One more");
  await press("Refine");
  await press("Shorten");
  await expect(page.locator(".editbox textarea")).toHaveValue(
    "A first sentence.",
  );
  await press("Regenerate");
  const saved = page.waitForEvent("download");
  await press("TXT");
  expect((await saved).suggestedFilename()).toContain(".txt");
  await page.reload();
  await press("Content History");
  await expect(page.locator(".row")).toHaveCount(3);
  await press("Favorite");
  await press("Favorites");
  await expect(page.locator(".row")).toHaveCount(1);
  await press("Delete");
  await page.getByRole("dialog").getByText("Delete", { exact: true }).click();
  await expect(page.locator(".empty")).toBeVisible();
});
test("image format, export, attach and upload", async ({ page }) => {
  await page.locator("nav button").nth(2).click();
  await page.getByText("16:9", { exact: false }).first().click();
  await page.getByText("Preview on samples").click();
  await expect(page.locator(".gallery img").first()).toHaveAttribute(
    "src",
    /^data:image\/jpeg/,
  );
  expect(
    await page
      .locator(".gallery img")
      .first()
      .evaluate((e) => (e as HTMLImageElement).naturalWidth),
  ).toBe(1280);
  await page.getByLabel("Use in post").first().click();
  await expect(page.locator(".post-img")).toHaveAttribute("src", /^data:/);
  await page.locator('input[type="file"]').setInputFiles("public/sola.jpg");
  await page.getByText("Generate Content").click();
  const file = page.waitForEvent("download");
  await page.getByText("JPG", { exact: true }).click();
  expect((await file).suggestedFilename()).toContain(".jpg");
});
test("model settings, language, brand and theme", async ({ page }) => {
  await page.locator("nav button").nth(3).click();
  await page.getByLabel("Brand name").fill("Nori");
  await page.getByText("Save on this device").click();
  await page.locator("nav button").nth(5).click();
  await page.getByLabel("Generation mode").click();
  await page.getByRole("option", { name: "Nexus Creative" }).click();
  await expect(page.locator("main")).toContainText("Qwen 3.8 27B");
  await page.getByLabel("Text model").click();
  await page.getByRole("option", { name: "GPT-OSS 20B" }).click();
  await page.getByLabel("Interface language").click();
  await page.getByRole("option", { name: "Română" }).click();
  await page.getByLabel("Schimbă tema").click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "ro");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.locator("nav button").nth(3).click();
  await expect(page.getByLabel("Nume")).toHaveValue("Nori");
});
test("all workspace routes fit mobile, tablet and desktop", async ({
  page,
}) => {
  for (const width of [360, 768, 1024, 1130, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    for (let i = 0; i < 6; i++) {
      if (width <= 1080) await page.getByLabel("Menu", { exact: true }).click();
      await page
        .locator(width <= 1080 ? ".drawer nav button" : ".sidebar nav button")
        .nth(i)
        .click();
      await page.waitForTimeout(210);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width + " page " + i,
      ).toBeLessThanOrEqual(width);
    }
  }
});
test("accessibility smoke", async ({ page }) => {
  for (const i of [0, 1, 2, 3, 4, 5]) {
    await page.locator("nav button").nth(i).click();
    await page.waitForTimeout(350);
    const a = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    for (const v of a.violations)
      console.log(i, v.id, v.nodes.map((n) => n.target).slice(0, 4));
    expect.soft(a.violations.map((v) => v.id)).toEqual([]);
  }
});
