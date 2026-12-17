import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("indexable pages have canonical URLs and no horizontal overflow", async ({
  page,
  request,
}) => {
  const r = await request.get("/sitemap.xml");
  const xml = await r.text();
  expect(xml).not.toContain("/api/");
  expect(xml).not.toContain("/studio");
  for (const path of [
    "/",
    "/about",
    "/privacy",
    "/terms",
    "/models",
    "/limits",
  ]) {
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    const canonical = await page
      .locator('link[rel="canonical"]')
      .getAttribute("href");
    expect(new URL(canonical!).pathname).toBe(path);
    expect(xml).toContain("<loc>" + canonical + "</loc>");
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      /share.jpg$/,
    );
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 820 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        path + " at " + width,
      ).toBeLessThanOrEqual(width);
    }
  }
  expect((await request.get("/share.jpg")).headers()["content-type"]).toMatch(
    /image\/jpeg/,
  );
  expect(await (await request.get("/robots.txt")).text()).toContain(
    "Disallow: /api/",
  );
});
test("landing: accessible dark and light, structured data and navigation", async ({
  page,
}) => {
  await page.goto("/");
  for (const theme of ["dark", "light"]) {
    await page.evaluate((t) => localStorage.setItem("theme", t), theme);
    await page.reload();
    await page.waitForLoadState("networkidle");
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    for (const v of result.violations)
      console.log(
        theme,
        v.id,
        v.nodes.map((n) => n.target),
      );
    expect.soft(result.violations.map((v) => v.id)).toEqual([]);
  }
  const json = JSON.parse(
    await page.locator('script[type="application/ld+json"]').innerText(),
  );
  expect(json["@type"]).toBe("WebApplication");
  await page.getByText("Create a campaign").click();
  await expect(page).toHaveURL(/\/studio$/);
});
test("API rejects invalid requests without disclosing secrets", async ({
  request,
}) => {
  const status = await request.get("/api/campaign");
  expect(await status.text()).not.toMatch(/gsk_|hf_|token|bearer/i);
  const bad = await request.post("/api/campaign", { data: { topic: " " } });
  expect(bad.status()).toBe(400);
  const foreign = await request.post("/api/campaign", {
    data: {},
    headers: { Origin: "https://other.invalid" },
  });
  expect(foreign.status()).toBe(400);
});
