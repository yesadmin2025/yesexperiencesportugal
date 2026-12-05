/**
 * Layout stability + image-loading contract.
 *
 * Guards the lazy-loading optimizations: adding `loading="lazy"` /
 * `decoding="async"` must never change visual spacing. Two guarantees per
 * public route:
 *
 *  1. CLS stays under budget while the page loads AND while the user scrolls
 *     the whole page (lazy images decode late — that is exactly when a
 *     missing size reservation shows up as a shift).
 *  2. Every lazy image reserves its box before it decodes: it must have
 *     intrinsic width/height attributes, an explicit CSS aspect-ratio, a
 *     fixed height, or sit in an absolutely-positioned/inset fill container.
 *
 * The spec runs at the mobile baseline (393px) because that is the primary
 * viewport for this project.
 */
import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const ROUTES = [
  { name: "home", path: "/" },
  { name: "experiences", path: "/experiences" },
  { name: "tour", path: "/tours/lisbon-arrabida-sanctuary" },
  { name: "designer", path: "/portugal-travel-designer" },
  { name: "partners", path: "/partners" },
] as const;

const CLS_BUDGET = 0.1;

type ImageReport = {
  src: string;
  loading: string;
  reserved: boolean;
  reason: string;
};

async function startCls(page: Page) {
  await page.addInitScript(() => {
    // The Web Vitals CLS metric is the largest 5s session window with
    // no gap over 1s, NOT the sum of every shift over a long scroll.
    // Keep the exact 0.1 budget and record the raw total for diagnosis.
    const metrics = window as unknown as { __cls: number; __clsRaw: number; __clsSources: Array<{ value: number; nodes: string[] }> };
    metrics.__clsSources = [];
    metrics.__cls = 0;
    metrics.__clsRaw = 0;
    let sessionValue = 0;
    let sessionStart = -1;
    let lastShift = -1;
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<
          PerformanceEntry & { hadRecentInput?: boolean; value?: number; sources?: Array<{ node?: Node }> }
        >) {
          if (entry.hadRecentInput) continue;
          const shift = entry.value ?? 0;
          if (shift === 0) continue;
          metrics.__clsRaw += shift;
          if (shift >= 0.01) metrics.__clsSources.push({ value: shift, nodes: (entry.sources ?? []).map(({ node }) => node instanceof Element ? `${node.tagName}.${node.className}`.slice(0, 200) : node?.nodeName ?? "unknown") });
          if (
            lastShift < 0 ||
            entry.startTime - lastShift > 1000 ||
            entry.startTime - sessionStart > 5000
          ) {
            sessionStart = entry.startTime;
            sessionValue = shift;
          } else {
            sessionValue += shift;
          }
          lastShift = entry.startTime;
          metrics.__cls = Math.max(metrics.__cls, sessionValue);
        }
      }).observe({ type: "layout-shift", buffered: true });
    } catch {
      /* unsupported — the assertion below simply reads 0 */
    }
  });
}

/** Scroll the full page so every lazy image is requested and decoded. */
async function scrollThroughPage(page: Page) {
  // Keep each scroll in its own browser task. A single long page.evaluate
  // can lose its execution context on route hydration/navigation and hide
  // the actual page that caused the problem.
  const origin = new URL(page.url()).pathname;
  const { step, height } = await page.evaluate(() => ({
    step: Math.max(1, Math.round(window.innerHeight * 0.8)),
    height: document.documentElement.scrollHeight,
  }));
  for (let y = 0; y < height; y += step) {
    await page.evaluate((offset) => window.scrollTo(0, offset), y);
    await page.waitForTimeout(150);
    expect(new URL(page.url()).pathname, "route changed during lazy-image audit").toBe(origin);
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(400);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(700);
}
for (const route of ROUTES) {
  test(`layout stability + image sizing — ${route.name}`, async ({ page }) => {
    // Long editorial pages require multiple deliberate scroll steps; the
    // CLS threshold remains exactly 0.1, independent of this test timeout.
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 393, height: 852 });
    await startCls(page);
    await page.goto(route.path, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => (window as Window & { __APP_READY__?: boolean }).__APP_READY__ === true, undefined, { timeout: 30_000 });
    await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => undefined);

    if (route.name === "home") {
      const covers = page.locator("#signatures a.he-image-cinema > img");
      await expect(covers).toHaveCount(4);
      for (const cover of await covers.all()) {
        await expect(cover).toHaveAttribute("loading", "lazy");
        await expect(cover).toHaveAttribute("fetchpriority", "low");
      }
      const heroPoster = page.locator('section[data-hero-cinematic] picture img');
      await expect(heroPoster).toHaveAttribute("fetchpriority", "high");
      await covers.first().scrollIntoViewIfNeeded();
      await expect.poll(() => covers.first().evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0), { timeout: 15_000 }).toBe(true);
    }

    if (route.name === "home" || route.name === "experiences") {
      const selector = route.name === "home"
        ? "#signatures a.he-image-cinema > img"
        : ".experience-card-image img";
      const responsive = page.locator(selector + '[srcset*="/tour-card-variants/"]');
      expect(await responsive.count()).toBeGreaterThanOrEqual(route.name === "home" ? 4 : 9);
      const html = await page.request.get(route.path);
      expect(html.ok()).toBe(true);
      const initialHtml = await html.text();
      expect(initialHtml).toMatch(/<img[^>]+srcset="[^"]*\/tour-card-variants\//i);
      const first = responsive.first();
      await first.scrollIntoViewIfNeeded();
      await expect.poll(() => first.evaluate((img: HTMLImageElement) =>
        img.complete && img.naturalWidth > 0 && img.currentSrc.includes("/tour-card-variants/")
      ), { timeout: 15_000 }).toBe(true);
      const candidates = (await first.getAttribute("srcset"))!.split(", ").map(item => item.split(" ")[0]);
      for (const candidate of candidates) {
        const response = await page.request.get(candidate);
        expect(response.status(), candidate).toBe(200);
        expect(response.headers()["content-type"], candidate).toContain("image/webp");
      }
    }

    await scrollThroughPage(page);

    // ── 1. Cumulative layout shift budget ───────────────────────────────
    const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls ?? 0);
    expect(
      cls,
      `${route.name} max-session CLS after scroll (raw total: ${await page.evaluate(() => (window as unknown as { __clsRaw: number }).__clsRaw ?? 0)}; sources: ${JSON.stringify(await page.evaluate(() => (window as unknown as { __clsSources: unknown[] }).__clsSources ?? []))})`,
    ).toBeLessThan(CLS_BUDGET);

    // ── 2. Every lazy image reserves space before it decodes ────────────
    const unreserved: ImageReport[] = await page.evaluate(() => {
      const out: Array<{ src: string; loading: string; reserved: boolean; reason: string }> = [];

      for (const img of Array.from(document.querySelectorAll("img"))) {
        const loading = img.getAttribute("loading") ?? "eager";
        if (loading !== "lazy") continue;

        const cs = getComputedStyle(img);
        const parent = img.parentElement;
        const parentCs = parent ? getComputedStyle(parent) : null;

        const hasAttrs = Boolean(img.getAttribute("width") && img.getAttribute("height"));
        const hasAspect = cs.aspectRatio !== "auto" && cs.aspectRatio !== "";
        const fixedHeight = cs.height !== "auto" && parseFloat(cs.height) > 0;
        const isFill =
          cs.position === "absolute" ||
          cs.position === "fixed" ||
          (parentCs?.position === "relative" && parseFloat(cs.height) > 0);
        const parentReserves = Boolean(
          parentCs &&
            (parentCs.aspectRatio !== "auto" ||
              (parentCs.height !== "auto" && parseFloat(parentCs.height) > 0)),
        );

        const reserved = hasAttrs || hasAspect || fixedHeight || isFill || parentReserves;
        if (!reserved) {
          out.push({
            src: (img.currentSrc || img.src || "(no src)").slice(-90),
            loading,
            reserved,
            reason: `computed height=${cs.height} aspect-ratio=${cs.aspectRatio} position=${cs.position}`,
          });
        }
      }
      return out;
    });

    expect(
      unreserved,
      `${route.name}: lazy images without a reserved box:\n` +
        unreserved.map((i) => ` • ${i.src} — ${i.reason}`).join("\n"),
    ).toEqual([]);

    // ── 3. Lazy images also decode async (keeps the main thread free) ───
    // Third-party vendor markup (Trustindex certificate) is out of our
    // control and is already injected lazily — only first-party images count.
    const lazyWithoutAsyncDecode = await page.evaluate(() =>
      Array.from(document.querySelectorAll('img[loading="lazy"]'))
        .filter((img) => !/trustindex\.|stripe\.com|googletagmanager/i.test((img as HTMLImageElement).src))
        .filter((img) => img.getAttribute("decoding") !== "async")
        .map((img) => (img as HTMLImageElement).src.slice(-90)),
    );
    expect(
      lazyWithoutAsyncDecode,
      `${route.name}: lazy images missing decoding="async"`,
    ).toEqual([]);

  });
}


test("all committed Signature cover variants are valid and served as WebP", async ({ request }) => {
  test.setTimeout(60_000);
  const manifest = JSON.parse(readFileSync("src/content/tour-card-variants.json", "utf8")) as {
    widths: number[];
    sources: Array<{ id: string; path: string; sha: string }>;
  };
  expect(manifest.sources).toHaveLength(11);
  expect(manifest.widths).toEqual([480, 800, 1024, 1200]);
  for (const source of manifest.sources) {
    const original = readFileSync(source.path);
    const hash = createHash("sha1").update("blob " + original.length + "\0").update(original).digest("hex");
    expect(hash, source.path).toBe(source.sha);
    for (const width of manifest.widths) {
      const url = "/tour-card-variants/" + source.id + "-" + source.sha.slice(0, 10) + "-" + width + ".webp";
      const response = await request.get(url);
      expect(response.status(), url).toBe(200);
      expect(response.headers()["content-type"], url).toContain("image/webp");
      const bytes = await response.body();
      expect(bytes.equals(readFileSync("public" + url)), url).toBe(true);
      expect(bytes.length, url).toBeLessThan(original.length);
    }
  }
});

for (const path of ["/", "/experiences"]) {
  test("recovers the original cover when the responsive derivative fails: " + path, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 393, height: 852 });
    await page.route("**/tour-card-variants/arrabida-wine-allinclusive-*.webp", route => route.abort());
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => (window as Window & { __APP_READY__?: boolean }).__APP_READY__ === true, undefined, { timeout: 30_000 });
    const first = page.locator(path === "/" ? "#signatures a.he-image-cinema > img" : ".experience-card-image img").first();
    await first.scrollIntoViewIfNeeded();
    await expect.poll(() => first.evaluate((img: HTMLImageElement) =>
      img.complete && img.naturalWidth > 0 && !img.currentSrc.includes("/tour-card-variants/") &&
      img.currentSrc === img.src
    ), { timeout: 15_000 }).toBe(true);
  });
}


// Keep actual card slots and responsive hints aligned, with fresh browser
// contexts so a cached large image cannot hide a candidate-selection issue.
for (const path of ["/experiences", "/pt/experiences"]) {
  test("intermediate WebP matches the mobile collection slot: " + path, async ({ browser, baseURL }) => {
    test.setTimeout(60_000);
    const context = await browser.newContext({ baseURL, viewport: { width: 393, height: 852 }, deviceScaleFactor: 2.75, reducedMotion: "reduce" });
    try {
      const page = await context.newPage();
      await page.goto(path, { waitUntil: "domcontentloaded" });
      const cover = page.locator('main img[srcset*="/tour-card-variants/"]').first();
      await cover.scrollIntoViewIfNeeded();
      await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0), { timeout: 15_000 }).toBe(true);
      const info = await cover.evaluate((img: HTMLImageElement) => ({ width: img.getBoundingClientRect().width, url: img.currentSrc, dpr: devicePixelRatio }));
      expect(info.width * info.dpr).toBeGreaterThan(800);
      expect(info.width * info.dpr).toBeLessThanOrEqual(1024);
      expect(info.url).toMatch(/-1024\.webp$/);
    } finally { await context.close(); }
  });
}
