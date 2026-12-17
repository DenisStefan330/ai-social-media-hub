import { test, expect } from "@playwright/test";
import { cfModels, displayNames } from "../lib/vision";
import { readFileSync } from "node:fs";
const status = {
  live: true,
  flux: true,
  cloudflare: true,
  hf: false,
  imageRemaining: 3,
  remaining: 0,
  neuronsLeft: 200,
};
test("vision presets, independent quota and model attribution after selection changes", async ({
  page,
}) => {
  let submitted = "";
  await page.route("**/api/campaign", async (r) => {
    if (r.request().method() === "GET") return r.fulfill({ json: status });
    submitted = r.request().postDataJSON().visual.vision;
    return r.fulfill({
      json: {
        photo:
          "data:image/jpeg;base64," +
          readFileSync("public/coffee1.jpg").toString("base64"),
        imageModel: submitted,
        imageRemaining: 2,
        neuronsLeft: 95,
      },
    });
  });
  await page.goto("/studio");
  await page.getByText("0 text requests left today").waitFor();
  await page.locator("nav button").nth(2).click();
  await page.getByRole("button", { name: "Quality", exact: true }).click();
  await page.getByText("Generate Image", { exact: true }).click();
  await expect(page.locator(".gallery img")).toHaveCount(1);
  expect(submitted).toBe(cfModels[1]);
  await expect(
    page.getByText("Generate Image", { exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Fast", exact: true }).click();
  await expect(
    page.getByText("Powered by " + displayNames[cfModels[1]], { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Generate Image", { exact: true })).toBeEnabled();
  const download = page.waitForEvent("download");
  await page.getByLabel("Download JPG").click();
  expect((await download).suggestedFilename()).toMatch(/jpg$/);
});
test("image provider failure leaves examples labeled and creates no history entry", async ({
  page,
}) => {
  await page.route("**/api/campaign", (r) =>
    r.request().method() === "GET"
      ? r.fulfill({ json: status })
      : r.fulfill({
          status: 502,
          json: { error: "photo", imageRemaining: 2, neuronsLeft: 142 },
        }),
  );
  await page.goto("/studio");
  await page.getByText("0 text requests left today").waitFor();
  await page.locator("nav button").nth(2).click();
  await page.getByText("Generate Image", { exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Image generation failed" }),
  ).toBeVisible();
  await expect(page.getByText("Sample Images", { exact: false })).toBeVisible();
  await page.locator("nav button").nth(4).click();
  await expect(page.locator(".empty")).toBeVisible();
});
