import { expect, test } from "@playwright/test";
import { SOCIAL } from "../src/config/business-nap";

const canonicalHref = (path: string) => `https://yesexperiencesportugal.com${path}`;

async function robotsContent(page: import("@playwright/test").Page) {
  return (await page.locator('meta[name="robots"]').getAttribute("content"))?.toLowerCase() ?? "";
}

test.describe("SEO conversion and index-quality guardrails", () => {
  test("10-day Travel Designer sample is substantive, indexable and self-canonical", async ({ page }) => {
    const path = "/itineraries/10-day-private-portugal-tour";
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonicalHref(path));
    expect(await robotsContent(page)).not.toContain("noindex");
    await expect(page.locator("h1")).toContainText("Portugal");
    await expect(page.getByText(/sample shape/i).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /work with a travel designer/i })).toBeVisible();
    await expect(page.getByText(/Is this a fixed 10-day package I can book as shown\?/i)).toBeVisible();
  });

  test("Azeitão commercial tour stays indexable and exposes canonical full-day truth", async ({ page }) => {
    const path = "/tours/azeitao-cheese";
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonicalHref(path));
    expect(await robotsContent(page)).not.toContain("noindex");
    await expect(page.locator("h1")).toContainText(/Azeitão|Cheese|Wine/i);
    await expect(page.getByText(/full private 8–9 hour day from Lisbon/i)).toBeVisible();
    await expect(page.getByText(/hands-on Azeitão cheese-making workshop/i).first()).toBeVisible();
  });

  test("Portuguese contact is indexable and self-canonical for reciprocal hreflang", async ({ page }) => {
    const path = "/pt/contact";
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonicalHref(path));
    expect(await robotsContent(page)).not.toContain("noindex");
    await expect(page.locator("h1")).toBeVisible();
  });

  for (const path of ["/privacy", "/pt/privacy", "/cookies", "/pt/cookies"]) {
    test(`${path} is a crawlable utility page outside the search index`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonicalHref(path));
      expect(await robotsContent(page)).toContain("noindex");
      expect(await robotsContent(page)).toContain("follow");
      await expect(page.locator("h1")).toBeVisible();
    });
  }

  for (const path of ["/reviews", "/pt/reviews"]) {
    test(`${path} remains a substantive indexable trust landing page`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonicalHref(path));
      expect(await robotsContent(page)).not.toContain("noindex");
      await expect(page.locator("h1")).toContainText("YES Experiences Portugal");
      await expect(page).toHaveTitle(/YES Experiences Portugal/);
      const sources = page.getByTestId("review-source-context");
      await expect(sources.getByRole("link", { name: "Tripadvisor", exact: true })).toHaveAttribute("href", SOCIAL.tripadvisor);
      await expect(sources.getByRole("link", { name: "Google", exact: true })).toHaveAttribute("href", SOCIAL.google);
      await expect(sources.getByRole("link", { name: "Trustindex" })).toHaveAttribute("href", "https://www.trustindex.io/reviews/yesexperiencesportugal.com");
      await expect(sources.getByRole("link", { name: "VisitPortugal" })).toHaveAttribute("href", "https://www.visitportugal.com/en/content/yesexperiences-portugal");
      await expect(sources.locator('a[href="' + (path.startsWith("/pt") ? "/pt/about" : "/about") + '"]')).toBeVisible();
    });
  }

  for (const [about, reviews] of [["/about", "/reviews"], ["/pt/about", "/pt/reviews"]] as const) {
    test(`${about} links to the official reviews page in the main content`, async ({ page }) => {
      await page.goto(about);
      await expect(page.locator('a[href="' + reviews + '"]').filter({ hasText: /YES Experiences Portugal/i }).first()).toBeVisible();
    });
  }

  for (const [path, title] of [
    ["/lisbon-wine-tours", /Lisbon Wine Tours \| Private Arrábida & Alentejo Days \| YES/],
    ["/regions-of-portugal", /7 Regions of Portugal/],
    ["/portugal-tours", /Private Tours in Portugal/],
    ["/portugal-travel-designer", /Custom Private Journeys/],
    ["/local-stories/portugal-tours-for-seniors", /Private Portugal Tours for Seniors/],
  ] as const) {
    test(`${path} retains a unique canonical and search-intent title`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonicalHref(path));
      expect(await robotsContent(page)).not.toContain("noindex");
      await expect(page).toHaveTitle(title);
      await expect(page.locator("h1")).toHaveCount(1);
    });
  }

  test("Wine and Portugal hubs retain accurate commercial links", async ({ page }) => {
    await page.goto("/portugal-tours");
    await expect(page.getByRole("link", { name: "private wine tours from Lisbon", exact: true }).first()).toHaveAttribute("href", "/lisbon-wine-tours");
    await page.goto("/lisbon-wine-tours");
    await expect(page.locator('a[href="/tours/roman-heritage-alentejo"]').first()).toBeVisible();
    await expect(page.getByText(/For traditional clay-amphora wines, choose the separate/)).toBeVisible();
    await page.goto("/local-stories/alentejo-wine-tour-from-lisbon");
    await expect(page.getByText(/lunch is at your own expense/i).first()).toBeVisible();
    await expect(page.locator('a[href="/tours/evora-alentejo"]').first()).toBeVisible();
  });

  test("Tailor pages keep their intentional noindex guard", async ({ page }) => {
    const response = await page.goto("/tours/arrabida-wine-allinclusive/tailor");
    expect(response?.status()).toBe(200);
    expect(await robotsContent(page)).toContain("noindex");
  });
});
