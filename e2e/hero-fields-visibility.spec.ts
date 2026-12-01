/**
 * Hero fields visibility — non-regression.
 *
 * Guards the bug where legacy mobile keyframe rules in src/styles.css
 * (`@media (max-width: 767px) [data-hero-field="headlineLine1"] { opacity: 0 }`
 * and the matching headlineLine2 rule) silently kept the cinematic H1
 * invisible after React flipped showLine1/showLine2 to true. Without
 * the .hero-cinematic-scoped `opacity: revert !important` override,
 * mobile users see only the eyebrow + final block — the headline is
 * blank between them.
 *
 * Contract: with `?hero=last` (every reveal forced to its end-state),
 * every rendered hero statement and action must report computed `opacity: 1`.
 * The service descriptor is intentionally screen-reader-only under the Dec 1 contract.
 */
import { test, expect } from "@playwright/test";

// Scoped to the hero section itself — dev-only debug overlays render
// their own copies of these markers outside the hero.
const FIELDS = [
  '[data-hero-cinematic] [data-hero-field="headlineLine1"]',
  '[data-hero-cinematic] [data-hero-field="headlineLine2"]',
  '[data-hero-cinematic] [data-hero-field="primaryCta"]',
  '[data-hero-cinematic] [data-hero-field="secondaryCta"]',
];

test.describe("Hero fields visibility — no opacity:0 regressions", () => {
  test("every hero copy field is fully opaque on the final beat", async ({ page }) => {
    await page.goto("/?hero=last", { waitUntil: "domcontentloaded" });
    await page.locator('[data-hero-cinematic="true"]').waitFor({ state: "visible" });
    await page.evaluate(async () => {
      type FF = { ready?: Promise<unknown> };
      const f = (document as unknown as { fonts?: FF }).fonts;
      if (f?.ready) await f.ready;
    });

    const descriptor = page.locator('[data-hero-cinematic] [data-hero-field="subheadline"]');
    await expect(descriptor).toHaveClass("sr-only");
    await expect(descriptor).toHaveCSS("position", "absolute");
    await expect(descriptor).toHaveCSS("overflow", "hidden");
    await expect(descriptor).toHaveCSS("width", "1px");
    await expect(descriptor).toHaveCSS("height", "1px");

    for (const sel of FIELDS) {
      await expect
        .poll(
          () =>
            page.evaluate((s) => {
              const el = document.querySelector(s) as HTMLElement | null;
              if (!el) throw new Error(`not found: ${s}`);
              return parseFloat(window.getComputedStyle(el).opacity || "0");
            }, sel),
          { timeout: 10_000 },
        )
        .toBe(1);
    }
  });
});
