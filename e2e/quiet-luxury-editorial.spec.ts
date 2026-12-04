import { test, expect } from "@playwright/test";

test.describe("quiet luxury editorial refinement", () => {
  test("hero remains quiet, with two accessible actions and the original film", async ({ page }) => {
    await page.goto("/?hero=last", { waitUntil: "domcontentloaded" });
    const hero = page.locator('[data-hero-cinematic="true"]');
    await expect(hero).toBeVisible();
    await expect(hero.locator("video[data-hero-film]")).toHaveCount(1);
    await expect(hero.locator(".hero-cta-pair a")).toHaveCount(2);
    await expect(hero.locator('[data-hero-field="headlineLine1"]')).toHaveCSS("font-style", "normal");
    await expect(hero.locator('[data-hero-field="headlineLine2"]')).toHaveCSS("font-style", "italic");
    await expect(page.locator("html")).toHaveAttribute("data-floating-quiet", "");
    await expect(page.getByTestId("whatsapp-support-button")).toBeHidden();
    for (const action of await hero.locator(".hero-cta-pair a").all()) {
      await expect(action).toBeVisible();
      const bounds = await action.boundingBox();
      expect(bounds?.height).toBeGreaterThanOrEqual(48);
    }
  });

  test("homepage photographs have the same editorial proportions as the catalogue", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const cover = page.locator("#signatures article .he-image-cinema").first();
    await cover.scrollIntoViewIfNeeded();
    await expect(cover).toBeVisible();
    const rect = await cover.boundingBox();
    expect(rect!.width / rect!.height).toBeCloseTo(1.5, 1);
    await expect(cover.locator("img")).toHaveCount(1);
    await expect(cover.getByText(/out of 5/)).toHaveCount(0);
    const button = page.locator("#signatures article a.premium-cta--primary").first();
    await expect(button).toHaveCSS("background-image", "none");
    await expect(button).toHaveCSS("box-shadow", "none");
    await expect(button.locator(".premium-cta__sheen")).toBeHidden();
  });
});
