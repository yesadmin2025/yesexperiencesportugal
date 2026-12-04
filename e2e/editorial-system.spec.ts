import { expect, test } from "@playwright/test";

const routes = [
  "/", "/experiences", "/tours/arrabida-wine-allinclusive",
  "/tours/arrabida-wine-allinclusive/tailor", "/portugal-travel-designer",
  "/proposal-in-portugal", "/corporate", "/trade", "/about", "/day-tours",
  "/lisbon-wine-tours", "/regions-of-portugal", "/local-stories",
  "/local-stories/troia-comporta-guide", "/contact", "/reviews", "/faq", "/press",
  "/itineraries/10-day-private-portugal-tour", "/pt", "/pt/experiences",
  "/pt/about", "/pt/corporate", "/studio",
];

// Visual evidence must show the real lazy-loaded photography, not a
// placeholder that happens to have the correct geometry.
async function verifyHomepagePhotography(page: import("@playwright/test").Page, testInfo?: import("@playwright/test").TestInfo) {
  for (const [section, expectedCount] of [["#special-occasions", 2], ["#journal", 3]] as const) {
    const images = page.locator(section + " img");
    await expect(images).toHaveCount(expectedCount);
    for (let i = 0; i < expectedCount; i++) {
      const img = images.nth(i);
      await img.scrollIntoViewIfNeeded();
      await expect(img).toBeVisible();
      await expect.poll(() => img.evaluate(node => {
        const image = node as HTMLImageElement;
        return image.complete && image.naturalWidth > 0 && image.naturalHeight > 0;
      }), { timeout: 10000, message: section + " image " + i + " must be decoded from a real source" }).toBe(true);
      await img.evaluate(node => (node as HTMLImageElement).decode());
      await expect.poll(() => img.evaluate(node => {
        const hidden: string[] = [];
        for (let p: Element | null = node; p; p = p.parentElement) {
          const css = getComputedStyle(p);
          if (Number(css.opacity) < 0.99 || css.visibility === "hidden" || css.display === "none") {
            hidden.push(p.tagName + " " + p.className + " opacity=" + css.opacity + " visibility=" + css.visibility + " display=" + css.display);
          }
        }
        return hidden;
      }), { timeout: 5000, message: section + " image " + i + " must have no hidden ancestor" }).toEqual([]);
      if (testInfo) await testInfo.attach(section.slice(1) + "-image-" + i + "-painted", {
        body: await img.screenshot({ animations: "allow", scale: "css" }), contentType: "image/png",
      });
    }
  }
}

// CSS-pixel captures avoid device-scale inflation beyond the renderer's
// maximum image height. Exceptionally long pages are captured in overlapping
// viewport segments rather than silently dropping their lower chapters.
async function attachPageEvidence(
  page: import("@playwright/test").Page,
  testInfo: import("@playwright/test").TestInfo,
  name: string,
  animations: "allow" | "disabled",
) {
  const size = await page.evaluate(() => ({
    height: document.documentElement.scrollHeight,
    viewport: innerHeight,
  }));
  if (size.height <= 30000) {
    await testInfo.attach(name, {
      body: await page.screenshot({ fullPage: true, animations, scale: "css" }), contentType: "image/png",
    });
    return;
  }
  const stride = Math.max(1, size.viewport - 120);
  const end = Math.max(0, size.height - size.viewport);
  for (let y = 0; ; y = Math.min(end, y + stride)) {
    await page.evaluate(pos => window.scrollTo({ top: pos, behavior: "instant" }), y);
    await page.waitForTimeout(750);
    await testInfo.attach(name + "-segment-" + y, {
      body: await page.screenshot({ animations, scale: "css" }), contentType: "image/png",
    });
    if (y === end) break;
  }
}

test.use({ reducedMotion: "reduce" });
for (const path of routes) {
  for (const width of ["/", "/experiences", "/portugal-travel-designer", "/proposal-in-portugal", "/corporate", "/tours/arrabida-wine-allinclusive", "/tours/arrabida-wine-allinclusive/tailor", "/pt/experiences", "/pt/corporate"].includes(path) ? [320, 393, 430, 834, 1440] : [393, 1440]) {
    test(path + " editorial geometry at " + width, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      const response = await page.goto(path, { waitUntil: "domcontentloaded" });
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible({ timeout: 20_000 });
      await page.evaluate(() => document.fonts.ready);
      const consent = page.locator(".cookie-consent-card button").filter({ hasText: /essential only|só essenciais|apenas essenciais/i }).first();
      if (await consent.isVisible()) await consent.click();
      const readings = await page.evaluate(() => {
        const root = document.querySelector("main[data-editorial-page]");
        if (!root) return [];
        const pairs = root.querySelectorAll(".he-eyebrow-bar + h2, .scene-atmosphere + h2, [data-eyebrow] + h2");
        return Array.from(pairs).filter(h => !h.closest(".hero-cinematic, article, form, #book, #reserve") && h.getBoundingClientRect().height > 0).map(h => {
          const label = h.previousElementSibling!;
          const a = label.getBoundingClientRect(), b = h.getBoundingClientRect();
          const css = getComputedStyle(h);
          return { label: label.textContent?.trim(), title: h.textContent?.trim(), gap: b.top - a.bottom, marginTop: parseFloat(css.marginTop), size: parseFloat(css.fontSize), leading: css.lineHeight };
        });
      });
      for (const reading of readings) {
        expect(reading.gap, reading.title).toBeGreaterThanOrEqual(width >= 768 ? 18 : 15.5);
        if (width < 768) expect(reading.marginTop, reading.title).toBe(20);
        expect(reading.gap, reading.title).toBeLessThanOrEqual(36);
        expect(reading.size, reading.title).toBe(width >= 768 ? 40 : 30);
      }
      if (path === "/") {
        // Labels remain on the three core service chapters; secondary chapters lead with a title.
        expect(readings.length).toBeGreaterThanOrEqual(3);
        for (const id of ["reviews", "why-yes", "plan-map", "journal", "special-occasions"]) {
          await expect(page.locator("#" + id + " .home-editorial-intro > .he-eyebrow-bar")).toHaveCount(0);
        }
        await expect(page.locator("#faq")).toHaveCount(1);
        // Compare actual rendered roles, not merely the presence of CSS tokens.
        for (const id of ["signatures", "builder", "multi-day"]) {
          const title = page.locator("#" + id + " h2").first();
          const emphasis = title.locator(".italic").first();
          const label = page.locator("#" + id + " .he-eyebrow-bar").first();
          await expect(title).toHaveCSS("font-family", /Fraunces/i);
          await expect(title).toHaveCSS("font-weight", "500");
          await expect(emphasis).toHaveCSS("font-weight", "500");
          await expect(emphasis).toHaveCSS("font-style", "italic");
          await expect(label).toHaveCSS("font-size", "12px");
          await expect(label).toHaveCSS("letter-spacing", "1.44px");
        }
        for (const [id, href] of [["builder", "/studio"], ["multi-day", "/portugal-travel-designer"]]) {
          const action = page.locator("#" + id + ' a.premium-cta--primary[href="' + href + '"]').first();
          await expect(action).toBeVisible();
          await expect(action).toHaveCSS("font-size", "12px");
          await expect(action).toHaveCSS("letter-spacing", "1.44px");
        }
        await expect(page.locator("#special-occasions .editorial-card-label").first()).toHaveCSS("font-size", "12px");
        // Dec 4 owner review: editorial and product card headings share the 22/26px ramp.
        await expect(page.locator("#special-occasions article h3").first()).toHaveCSS("font-size", width < 768 ? "22px" : "26px");
        await expect(page.locator("#multi-day .home-pillars h3").first()).toHaveCSS("font-size", width < 768 ? "22px" : "26px");
        for (const id of ["signatures", "builder", "multi-day", "reviews", "special-occasions", "why-yes", "plan-map", "journal"]) {
          const section = page.locator("#" + id);
          const chapterPadding = width < 768 ? "64px" : "96px";
          await expect(section).toHaveCSS("padding-top", chapterPadding);
          await expect(section).toHaveCSS("padding-bottom", chapterPadding);
          if (["signatures", "builder", "multi-day"].includes(id)) {
            await expect(section.locator(".editorial-chapter-intro")).toHaveCSS("text-align", id === "builder" && width >= 1024 ? "left" : "center");
          }
        }
        if (width < 768) {
          await expect(page.locator("#faq")).toHaveCSS("padding-top", "48px");
          await expect(page.locator(".home-signature-content").first()).toHaveCSS("padding-left", "20px");
          await expect(page.locator(".home-signature-content h3").first()).toHaveCSS("font-size", "22px");
          await expect(page.locator(".home-signature-promise").first()).toHaveCSS("font-size", "14px");
          await expect(page.locator("#home-faq-content")).toHaveCSS("padding-top", "0px");
          await expect(page.locator("#faq .homepage-faq-trigger").first()).toHaveCSS("font-size", "16px");
          await expect(page.locator("#why-yes h3").first()).toHaveCSS("font-size", "15px");
          await expect(page.locator("#signatures .home-major-intro > p")).toHaveCSS("font-size", "16px");
          await expect(page.locator("#builder .home-editorial-intro > p")).toHaveCSS("font-size", "16px");
          const studioIntro = await page.locator("#builder .studio-chapter-intro").boundingBox();
          const studioPreview = await page.locator("#builder .studio-chapter-preview").boundingBox();
          const studioAction = await page.locator("#builder .studio-chapter-action").boundingBox();
          expect(studioIntro && studioPreview && studioAction).toBeTruthy();
          expect(studioPreview!.y - (studioIntro!.y + studioIntro!.height), "Studio intro to proof").toBeCloseTo(32, 0);
          expect(studioAction!.y - (studioPreview!.y + studioPreview!.height), "Studio proof to action").toBeCloseTo(32, 0);
          // Grid slots own static geometry; reveal is applied only inside each slot.
          // Verify the visible, settled content still follows the exact same rhythm.
          const previewContent = page.locator("#builder .studio-chapter-preview > .reveal");
          const actionContent = page.locator("#builder .studio-chapter-action > .reveal");
          await previewContent.scrollIntoViewIfNeeded();
          await expect(previewContent).toHaveCSS("opacity", "1");
          await actionContent.scrollIntoViewIfNeeded();
          await expect(actionContent).toHaveCSS("opacity", "1");
          await expect.poll(async () => {
            const intro = await page.locator("#builder .studio-chapter-intro").boundingBox();
            const proof = await previewContent.boundingBox();
            const action = await actionContent.boundingBox();
            if (!intro || !proof || !action) return Infinity;
            return Math.max(Math.abs(proof.y - intro.y - intro.height - 32),
              Math.abs(action.y - proof.y - proof.height - 32));
          }, { message: "Painted Studio chapter retains both 32px gaps after reveal" }).toBeLessThan(0.5);
          await expect(page.locator("#multi-day .home-major-intro > p")).toHaveCSS("font-size", "16px");
          await expect(page.locator("#multi-day .home-pillars li")).toHaveCount(3);
        }
      }
      if (path === "/pt") {
        const chapters = page.locator("section.section-y-major");
        expect(await chapters.count()).toBe(5);
        for (const chapter of await chapters.all()) {
          await expect(chapter).toHaveCSS("padding-top", width < 768 ? "64px" : "96px");
          await expect(chapter).toHaveCSS("padding-bottom", width < 768 ? "64px" : "96px");
        }
      }
      if (path === "/experiences" && width < 768) {
        await expect(page.locator(".experience-card-title").first()).toHaveCSS("font-size", "22px");
        await expect(page.locator(".experience-card-meta").first()).toHaveCSS("font-size", "13px");
        await expect(page.locator(".experience-card-content").first()).toHaveCSS("padding-left", "20px");
        await expect(page.locator(".experience-card-promise").first()).toHaveCSS("font-size", "14px");
      }
      if (path.startsWith("/pt")) {
        const footer = page.locator("footer");
        await expect(footer.locator('a[href="/pt/experiences"]').first()).toBeVisible();
        await expect(footer.locator('a[href="/pt/corporate"]').first()).toBeVisible();
        const advisors = footer.getByRole("link", { name: "Para consultores de viagens e agências", exact: true });
        await expect(advisors).toBeVisible();
        await expect(advisors).toHaveAttribute("href", /^(?:\/pt)?\/trade\/?$/);
      }
      // Check the rendered text itself, not only box geometry or document
      // scrollWidth (overflow-x:clip can hide the evidence).
      const textBounds = await page.evaluate(() => {
        const root = document.querySelector("main[data-editorial-page]");
        if (!root) return [];
        const selector = "h1, h2.editorial-title-safe, .chapter-flow h2, .motion-split-line, .experience-card-title";
        return Array.from(root.querySelectorAll(selector)).flatMap(el => {
          if (el.closest(".hero-cinematic, form, #book, #reserve, [aria-hidden=true], [role=dialog]")) return [];
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height || getComputedStyle(el).visibility === "hidden") return [];
          // Offscreen carousel items intentionally sit beyond the viewport.
          for (let ancestor = el.parentElement; ancestor && ancestor !== root; ancestor = ancestor.parentElement) {
            if (["auto", "scroll"].includes(getComputedStyle(ancestor).overflowX)) return [];
          }
          const range = document.createRange();
          range.selectNodeContents(el);
          const ink = range.getBoundingClientRect();
          if (!ink.width || !ink.height) return [];
          const css = getComputedStyle(el);
          const clipped = ink.left < -1 || ink.right > document.documentElement.clientWidth + 1 ||
            (["hidden", "clip"].includes(css.overflowX) && (ink.left < r.left - 1 || ink.right > r.right + 1));
          return [{ title: el.textContent?.trim(), clipped, left: ink.left, right: ink.right, width: r.width }];
        });
      });
      expect(textBounds.filter(item => item.clipped), path + " clipped editorial headings").toEqual([]);
      await testInfo.attach("editorial-measurements", { body: JSON.stringify({ path, width, readings, textBounds }, null, 2), contentType: "application/json" });
      // Visit each public content chapter to trigger its real lazy images and reveals.
      if (path !== "/studio") {
        for (const section of await page.locator("main section").all()) {
          if (await section.isVisible()) await section.scrollIntoViewIfNeeded();
        }
      }
      await page.evaluate(async () => {
        await Promise.race([
          Promise.all(Array.from(document.images).filter(img => img.complete && img.naturalWidth > 0).map(img => img.decode().catch(() => undefined))),
          new Promise(resolve => setTimeout(resolve, 1500)),
        ]);
        window.scrollTo(0, 0);
      });
      if (path === "/") {
        await verifyHomepagePhotography(page);
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      }
      await attachPageEvidence(page, testInfo, "editorial-" + path.replace(/[^a-z0-9]+/gi, "-") + "-" + width, "disabled");
    });
  }
}


// Active motion is a separate acceptance pass. Do not replace the reduced
// motion suite: customers use both modes, and the static geometry tests
// deliberately exercise reduced motion.
test.describe("active-motion production composition", () => {
  test.use({ reducedMotion: "no-preference" });
  const signatures = [
    "arrabida-wine-allinclusive", "wild-beaches-picnic", "arrabida-boat",
    "tiles-workshop", "azeitao-cheese", "sintra-cascais", "troia-comporta",
    "evora-alentejo", "tomar-coimbra", "fatima-nazare-obidos",
    "roman-heritage-alentejo", "southwest-vicentine-coast",
  ];
  const visualRoutes = Array.from(new Set([
    ...routes,
    ...signatures.map(id => "/tours/" + id),
  ]));
  for (const path of visualRoutes) {
    test(path + " mobile live-motion review", async ({ page }, testInfo) => {
      test.setTimeout(60_000);
      await page.setViewportSize({ width: 393, height: 852 });
      const response = await page.goto(path, { waitUntil: "domcontentloaded" });
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible({ timeout: 20_000 });
      await page.evaluate(() => document.fonts.ready);
      const consent = page.locator(".cookie-consent-card button").filter({ hasText: /essential only|só essenciais|apenas essenciais/i }).first();
      if (await consent.isVisible()) await consent.click();
      // Scroll through actual chapters with normal reveal motion enabled.
      // No forced opacity, disabled animations or modified reveal classes.
      await page.evaluate(async () => {
        document.documentElement.style.scrollBehavior = "auto";
        const step = Math.max(320, Math.round(innerHeight * 0.72));
        for (let y = 0; y < document.documentElement.scrollHeight && y < 26000; y += step) {
          window.scrollTo(0, y);
          await new Promise(resolve => setTimeout(resolve, 90));
        }
      });
      await page.waitForTimeout(1100);
      if (path === "/") {
        // Check the effective shared reveal rule, not just a declared token.
        // This catches a later homepage selector silently replacing the
        // approved 18px / 580ms mobile cadence.
        await expect(page.locator("html")).toHaveClass(/\breveal-ready\b/);
        const revealReadings = await page.evaluate(() => {
          const root = getComputedStyle(document.documentElement);
          const controls = Array.from(document.querySelectorAll("#builder .reveal, #builder .reveal-stagger"));
          return {
            distance: root.getPropertyValue("--editorial-reveal-distance").trim(),
            duration: root.getPropertyValue("--editorial-reveal-duration").trim(),
            controls: controls.map(el => {
              const css = getComputedStyle(el);
              const properties = css.transitionProperty.split(",").map(value => value.trim());
              const durations = css.transitionDuration.split(",").map(value => value.trim());
              const index = properties.indexOf("transform");
              return { property: css.transitionProperty, transformDuration: index >= 0 ? durations[index % durations.length] : null };
            }),
          };
        });
        expect(revealReadings.distance).toBe("18px");
        const milliseconds = (value: string | null) => value === null ? NaN : parseFloat(value) * (value.endsWith("ms") ? 1 : 1000);
        expect(milliseconds(revealReadings.duration)).toBeCloseTo(580, 5);
        expect(revealReadings.controls.length).toBeGreaterThan(0);
        for (const reading of revealReadings.controls) {
          expect(milliseconds(reading.transformDuration), reading.property).toBeCloseTo(580, 5);
        }
        // A geometry-only assertion can pass even when opacity or an ink
        // mask leaves the complete introduction blank. Visit it at a real
        // viewport position, then verify every actual painted text beat.
        // Both introductions must have revealed during the fast scroll,
        // before a targeted scroll can accidentally repair the missed entry.
        for (const section of ["#signatures", "#builder", "#multi-day"]) {
          const intro = page.locator(section + " .home-story-intro");
          await expect(intro).toHaveAttribute("data-scene", "in");
          await expect(intro.locator("h2.motion-split")).toHaveClass(/\bis-visible\b/);
        }
        for (const [section, attachment] of [
          ["#signatures", "signatures-intro-painted-393"],
          ["#builder", "studio-intro-painted-393"],
          ["#multi-day", "travel-designer-intro-painted-393"],
        ]) {
        const intro = page.locator(section + " .home-story-intro");
        await intro.scrollIntoViewIfNeeded();
        await expect(intro).toHaveAttribute("data-scene", "in");
        await expect(intro.locator("h2.motion-split")).toHaveClass(/\bis-visible\b/);
        const painted = intro.locator(".scene-atmosphere, .motion-split-line, .scene-body");
        expect(await painted.count()).toBeGreaterThanOrEqual(4);
        for (const el of await painted.all()) {
          await expect(el).toHaveCSS("opacity", "1", { timeout: 5000 });
        }
        await expect.poll(async () => intro.evaluate(el => {
          return Array.from(el.querySelectorAll(".scene-atmosphere, .motion-split-line, .scene-body")).every(node => {
            for (let p: Element | null = node; p; p = p.parentElement) {
              const css = getComputedStyle(p);
              if (Number(css.opacity) < 0.99 || css.visibility === "hidden") return false;
            }
            const clip = getComputedStyle(node).clipPath;
            return clip === "none" || !/100%/.test(clip);
          });
        }), {timeout: 5000}).toBe(true);
        await testInfo.attach(attachment, {
          body: await intro.screenshot({ animations: "allow", scale: "css" }),
          contentType: "image/png",
        });
        }
        const studio = page.locator('#builder a.premium-cta--primary[href="/studio"]').first();
        const designer = page.locator('#multi-day a.premium-cta--primary[href="/portugal-travel-designer"]').first();
        for (const action of [studio, designer]) {
          await expect(action).toBeVisible();
          await expect(action).toHaveCSS("font-size", "12px");
          await expect(action).toHaveCSS("min-height", "48px");
          await action.scrollIntoViewIfNeeded();
          await page.waitForTimeout(750);
        }
        const a = await studio.boundingBox(), b = await designer.boundingBox();
        expect(a && b, "both primary chapter actions have geometry").toBeTruthy();
        expect(Math.abs(a!.width - b!.width), "peer chapter action width").toBeLessThanOrEqual(2);
        expect(a!.height).toBeGreaterThanOrEqual(47);
        expect(b!.height).toBeGreaterThanOrEqual(47);
        const faq = page.locator("#faq .homepage-faq-trigger:visible").last();
        const finalTitle = page.locator("#home-final-cta h2").first();
        const q = await faq.boundingBox(), h = await finalTitle.boundingBox();
        expect(q && h, "FAQ and closing CTA have geometry").toBeTruthy();
        expect(h!.y - (q!.y + q!.height), "visible FAQ-to-CTA pause").toBeGreaterThanOrEqual(64);
        await verifyHomepagePhotography(page, testInfo);
      }
      const clipped = await page.evaluate(() => {
        const root = document.querySelector("main[data-editorial-page]") ?? document.querySelector("main");
        if (!root) return [];
        const failures: string[] = [];
        for (const el of Array.from(root.querySelectorAll("h1, h2.editorial-title-safe, .chapter-flow h2, .motion-split-line, .experience-card-title"))) {
          if (el.closest(".hero-cinematic, form, #book, #reserve, [aria-hidden=true], [role=dialog]")) continue;
          const box = el.getBoundingClientRect();
          if (!box.width || !box.height || getComputedStyle(el).visibility === "hidden") continue;
          let scrolling = false;
          for (let p = el.parentElement; p && p !== root; p = p.parentElement) {
            if (["auto", "scroll"].includes(getComputedStyle(p).overflowX)) { scrolling = true; break; }
          }
          if (scrolling) continue;
          const range = document.createRange();
          range.selectNodeContents(el);
          const ink = range.getBoundingClientRect();
          if (ink.width && (ink.left < -1 || ink.right > document.documentElement.clientWidth + 1)) {
            failures.push(el.textContent?.trim() ?? "");
          }
        }
        return failures;
      });
      expect(clipped, path + " active-motion horizontal text bounds").toEqual([]);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(1100);
      if (path === "/studio") {
        // A visible H1 or FAQ alone does not establish that the real Studio
        // is usable. Check the hydrated first phase, the entire shell, the
        // actual painted choices and an unobstructed hit target.
        await expect(page.getByTestId("living-atlas-app")).toHaveAttribute("data-hydrated", "true");
        await expect(page.getByTestId("studio-v3-root")).toHaveAttribute("data-phase", "feeling");
        const shell = page.getByTestId("studio-v3-phase-shell");
        await expect(shell).toHaveCSS("opacity", "1", { timeout: 10000 });
        const title = shell.getByRole("heading", { name: /How would you like Portugal to feel/i });
        const choices = shell.getByTestId("studio-v3-choice");
        await expect(title).toBeVisible();
        expect(await choices.count()).toBeGreaterThan(1);
        for (const choice of await choices.all()) {
          await expect(choice).toBeVisible();
          await expect(choice).toBeEnabled();
        }
        await expect.poll(async () => shell.evaluate(el => {
          const nodes = Array.from(el.querySelectorAll("h1, [data-testid=studio-v3-choice]"));
          return nodes.length > 2 && nodes.every(node => {
            for (let p: Element | null = node; p; p = p.parentElement) {
              const css = getComputedStyle(p);
              if (Number(css.opacity) < 0.99 || css.visibility === "hidden" || css.display === "none") return false;
            }
            return true;
          });
        }), {timeout: 10000}).toBe(true);
        await choices.first().click({ trial: true, timeout: 10000 });
        await page.evaluate(() => window.scrollTo(0, 0));
        await testInfo.attach("studio-first-question-painted-393", {
          body: await shell.screenshot({ animations: "allow", scale: "css" }),
          contentType: "image/png",
        });
      }
      await attachPageEvidence(page, testInfo, "active-motion-" + path.replace(/[^a-z0-9]+/gi, "-") + "-393", "allow");
    });
  }
});
