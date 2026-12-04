import { expect, test } from "@playwright/test";

// The three service headers follow the same editorial stack as Experiences.
for (const [route, label] of [["/portugal-travel-designer", "Travel Designer"], ["/corporate", "Corporate & Groups"], ["/proposal-in-portugal", "Moments & Celebrations"]]) {
  test("canonical editorial label before the H1: " + route, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(route, { waitUntil: "domcontentloaded" });
    const header = page.locator(".public-page-header").first();
    const eyebrow = header.locator(".he-eyebrow-bar").first();
    const title = header.locator("h1");
    await expect(eyebrow).toBeVisible();
    await expect(eyebrow).toHaveText(label);
    await expect(title).toBeVisible();
    const a = await eyebrow.boundingBox(), b = await title.boundingBox();
    expect(a && b).toBeTruthy();
    expect(b!.y - (a!.y + a!.height)).toBeGreaterThanOrEqual(12);
  });
}
