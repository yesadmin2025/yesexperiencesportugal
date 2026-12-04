import { expect, test, type Page } from "@playwright/test";

const TRUST_STRIP = "#five-paths";

async function openHome(page: Page) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator(TRUST_STRIP)).toBeVisible({ timeout: 20_000 });
}

test.describe("homepage conversion paths", () => {
  test("exposes all five services in their real commercial sections, not duplicate cards", async ({ page }) => {
    await openHome(page);
    await expect(page.locator("[data-home-primary-path]")).toHaveCount(0);
    for (const [section, href] of [["#signatures", "/experiences"], ["#builder", "/studio"], ["#multi-day", "/portugal-travel-designer"], ["#special-occasions", "/proposal-in-portugal"], ["#special-occasions", "/corporate"]]) {
      await expect(page.locator(`${section} a[href="${href}"]`).first()).toBeVisible();
    }
  });

  test("puts bookable products before the full reviews on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await openHome(page);
    const order = await page.evaluate(() => [
      "five-paths", "signatures", "builder", "reviews", "special-occasions", "plan-map", "journal",
    ].map((id) => document.getElementById(id)?.getBoundingClientRect().top ?? -1));
    expect(order.every((top) => top >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    const trustBox = await page.locator(TRUST_STRIP).boundingBox();
    expect(trustBox).not.toBeNull();
    expect(trustBox!.height).toBeLessThanOrEqual(108);
    await expect(page.locator("#five-paths + #signatures")).toHaveCount(1);
    await expect(page.locator("[data-home-primary-path]")).toHaveCount(0);
    await expect(page.locator(".home-quick-trust a")).toHaveAttribute("href", "#reviews");
    await expect(page.locator('[data-hero-field="primaryCta"]')).toHaveAttribute("href", "/experiences");
    await expect(page.locator('[data-hero-field="secondaryCta"]')).toHaveAttribute("href", "/studio");
    const firstCard = page.locator("#signatures article").first();
    for (const width of [320, 375, 390, 393, 414]) {
      await page.setViewportSize({ width, height: 852 });
      await expect(firstCard.locator(".home-signature-highlights li")).toHaveCount(3);
      for (const item of await firstCard.locator(".home-signature-highlights li").all()) await expect(item).toBeVisible();
      await expect(firstCard.getByTestId("signature-pickup")).toBeVisible();
      await expect(firstCard.getByTestId("signature-card-price")).toBeVisible();
      const intro = page.locator(".signature-chapter-intro");
      const title = intro.locator("h2");
      const copy = intro.locator("p.scene-body");
      const gap = await page.evaluate(() => { const a = document.querySelector(".signature-chapter-intro h2")!, b = document.querySelector(".signature-chapter-intro p.scene-body")!; return b.getBoundingClientRect().top - a.getBoundingClientRect().bottom; });
      expect(gap).toBeGreaterThanOrEqual(12);
      await expect(title).toBeVisible();
      await expect(copy).toBeVisible();
    }
    await expect(firstCard.locator(".home-signature-highlights li").first()).toContainText("Two wineries");
    await expect(page.locator("#signatures").getByText(/tailor selected details/i)).toBeVisible();
    await expect(page.locator("#why-yes li")).toHaveCount(3);
    await expect(firstCard.getByRole("link", { name: /Tailor this day/i })).toHaveAttribute("href", "/tours/arrabida-wine-allinclusive/tailor");
    await expect(page.locator("#builder ol[aria-label='Why the Studio']")).toHaveCount(0);
    await expect(page.locator("#home-final-cta").getByRole("link", { name: "Explore Signature Experiences" })).toHaveAttribute("href", "/experiences");
    await expect(page.locator("#signatures").getByRole("link", { name: /See dates and reserve/ }).first()).toHaveAttribute("href", "/tours/arrabida-wine-allinclusive#book");
  });

  test("keeps the first screen cinematic and trust handoff free of blank bands", async ({ page }, testInfo) => {
    // Six full navigations each exercise the intentional 4.2s opening score.
    // Preserve all geometry and opacity assertions; budget for the full loop.
    test.setTimeout(90_000);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    for (const [width, height] of [[320,568],[375,812],[390,844],[393,852],[414,896],[393,650]]) {
      await page.setViewportSize({ width, height });
      await openHome(page);
      await page.evaluate(async () => { await document.fonts.ready; await new Promise<void>(r => requestAnimationFrame(() => requestAnimationFrame(() => r()))); });
      const measure = () => page.evaluate(() => {
        const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
        const hero = rect('[data-hero-cinematic="true"]'), trust = rect("#five-paths"), signature = rect("#signatures");
        const title = rect('[data-hero-stanza="true"]'), first = rect('[data-hero-field="primaryCta"]'), last = rect('[data-hero-field="secondaryCta"]');
        return { height: hero.height, viewport: innerHeight, gap: trust.top - hero.bottom, nextGap: signature.top - trust.bottom, trustHeight: trust.height, titleTop: title.top - hero.top, firstTop: first.top - hero.top, lastBottom: last.bottom - hero.top };
      });
      const initial = await measure();
      expect(Math.abs(initial.gap), "hero/trust seam").toBeLessThanOrEqual(2);
      expect(Math.abs(initial.nextGap), "trust/signature seam").toBeLessThanOrEqual(2);
      const consent = page.getByRole("button", { name: "Essential only", exact: true });
      // SSR is visible before hydration; wait for the real consent decision,
      // not a race against the first visibility frame.
      if (!(await page.evaluate(() => localStorage.getItem("yes.cookieConsent.v1")))) {
        await expect(consent).toBeVisible({ timeout: 20_000 });
        await expect.poll(() => page.evaluate(() => document.documentElement.dataset.cookieConsentOpen)).toBe("true");
        await expect.poll(() => page.evaluate(() => {
          const banner = document.querySelector("[data-cookie-card]");
          const cta = document.querySelector('[data-hero-field="secondaryCta"]');
          return banner && cta ? banner.getBoundingClientRect().top - cta.getBoundingClientRect().bottom : -1000;
        })).toBeGreaterThanOrEqual(-1);
        await testInfo.attach("cinematic-consent-open-" + width + "x" + height, { body: await page.screenshot({fullPage:false, animations:"disabled"}), contentType:"image/png" });
        await consent.click();
      }
      await expect(page.locator("[data-cookie-consent-dialog]")).toHaveCount(0);
      await expect.poll(() => page.evaluate(() => document.documentElement.dataset.cookieConsentOpen ?? "")).toBe("");
      await page.evaluate(() => window.scrollTo(0,0));
      await expect.poll(async () => (await measure()).height).toBeGreaterThanOrEqual(height - 2);
      const m = await measure();
      expect(Math.abs(m.height - m.viewport), "full viewport hero").toBeLessThanOrEqual(2);
      expect(m.trustHeight).toBeLessThanOrEqual(108);
      expect(m.titleTop, "title clears fixed navigation").toBeGreaterThanOrEqual(64);
      expect(m.firstTop).toBeGreaterThan(m.titleTop);
      expect(m.lastBottom, "both CTAs inside the film").toBeLessThanOrEqual(m.height);
      await expect.poll(() => page.locator('[data-hero-field="headlineLine2"]').evaluate(el => Number(getComputedStyle(el).opacity))).toBeGreaterThanOrEqual(.99);
      await testInfo.attach("cinematic-first-screen-" + width + "x" + height, { body: await page.screenshot({fullPage:false, animations:"disabled"}), contentType:"image/png" });
    }
  });

  test("keeps both hero actions above desktop cookie consent", async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    for (const [width, height] of [[768, 1024], [1024, 768], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => (window as Window & { __APP_READY__?: boolean }).__APP_READY__ === true, undefined, { timeout: 30_000 });
      const consent = page.getByRole("button", { name: "Essential only", exact: true });
      const card = page.locator("[data-cookie-card]");
      await expect(consent).toBeVisible({ timeout: 20_000 });
      await expect.poll(() => page.evaluate(() => document.documentElement.dataset.cookieConsentOpen)).toBe("true");
      for (const field of ["primaryCta", "secondaryCta"]) {
        const cta = page.locator(`[data-hero-field="${field}"]`);
        await expect(cta).toBeVisible();
        await expect.poll(async () => (await card.boundingBox())!.y - ((await cta.boundingBox())!.y + (await cta.boundingBox())!.height)).toBeGreaterThanOrEqual(4);
        await cta.click({ trial: true });
      }
      await testInfo.attach("desktop-consent-open-" + width, { body: await page.screenshot({fullPage:false, animations:"disabled"}), contentType:"image/png" });
    }
    await page.getByRole("button", { name: "Essential only", exact: true }).click();
    await expect(page.locator("[data-cookie-consent-dialog]")).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.documentElement.dataset.cookieConsentOpen ?? "")).toBe("");
    for (const field of ["primaryCta", "secondaryCta"]) {
      await page.locator(`[data-hero-field="${field}"]`).click({ trial: true });
    }
    await testInfo.attach("desktop-consent-closed", { body: await page.screenshot({fullPage:false, animations:"disabled"}), contentType:"image/png" });
  });

  test("settles animated editorial introductions to their resting geometry", async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await openHome(page);
    // SSR content is visible before the reveal observers and consent UI mount.
    // Start scrolling only after hydration and the consent scroll lock settle.
    await page.waitForFunction(() => (window as Window & { __APP_READY__?: boolean }).__APP_READY__ === true, undefined, { timeout: 30_000 });
    const consent = page.getByRole("button", { name: "Essential only", exact: true });
    if (!(await page.evaluate(() => localStorage.getItem("yes.cookieConsent.v1")))) {
      await expect(consent).toBeVisible({ timeout: 20_000 });
      await consent.click();
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.dataset.cookieConsentOpen ?? "")).toBe("");
    for (const id of ["signatures", "builder", "multi-day"]) {
      const intro = page.locator("#" + id + " .home-major-intro");
      await expect.poll(() => intro.evaluate(el => el.hasAttribute("data-scene-ready") || el.getAttribute("data-scene") === "in")).toBe(true);
      await intro.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
      await expect(intro).toBeInViewport({ ratio: 0.3 });
      await expect(intro).toHaveAttribute("data-scene", "in", { timeout: 15000 });
      await expect.poll(async () => intro.evaluate(el => {
        const parts = [el.querySelector(".scene-atmosphere"), el.querySelector(".scene-body")];
        return parts.map(part => {
          if (!part) return null;
          const transform = getComputedStyle(part).transform;
          return transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;
        });
      }), { timeout: 10000 }).toEqual([0, 0]);
      const gaps = await intro.evaluate(el => {
        const label = el.querySelector(".scene-atmosphere")!.getBoundingClientRect();
        const title = el.querySelector("h2")!.getBoundingClientRect();
        const copy = el.querySelector("p")!.getBoundingClientRect();
        return [title.top - label.bottom, copy.top - title.bottom];
      });
      expect(gaps[0], id + " settled label/title").toBeCloseTo(20, 0);
      expect(gaps[1], id + " settled title/copy").toBeCloseTo(20, 0);
    }
  });

  test("keeps consistent typography and intentional chapter transitions", async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openHome(page);
    const consent = page.getByRole("button", { name: "Essential only", exact: true });
    if (await consent.isVisible()) await consent.click();
    const sections = ["signatures", "builder", "multi-day", "reviews", "special-occasions", "why-yes", "plan-map", "journal"];
    for (const width of [320, 393, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(async () => { await document.fonts.ready; await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))); });
      // Force each offscreen chapter to lay out at the new viewport before taking measurements.
      for (const id of sections) await page.locator("#" + id).scrollIntoViewIfNeeded();
      await page.evaluate(async () => { await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))); });
      const measured = await page.evaluate((ids) => ids.map((id) => {
        const section = document.getElementById(id)!;
        const intro = section.querySelector(".home-major-intro, .home-editorial-intro")!;
        const h = intro.querySelector("h2")!;
        const cs = getComputedStyle(h);
        return { id, size: cs.fontSize, leading: cs.lineHeight, top: getComputedStyle(section).paddingTop, bottom: getComputedStyle(section).paddingBottom };
      }), sections);
      for (const item of measured) {
        expect(item.size, item.id).toBe(measured[0].size);
        expect(item.leading, item.id).toBe(measured[0].leading);
        const expected = width < 768 ? [64, 64] : [96, 96];
        expect(parseFloat(item.top), item.id + " top").toBe(expected[0]);
        expect(parseFloat(item.bottom), item.id + " bottom").toBe(expected[1]);
      }
      for (const [from, to, mobileGap] of [["signatures", "builder", 128], ["builder", "multi-day", 128], ["multi-day", "reviews", 128], ["reviews", "special-occasions", 128], ["special-occasions", "why-yes", 128], ["plan-map", "journal", 128]] as const) {
        const gap = await page.evaluate(([from, to]) => {
          const a = document.querySelector("#" + from + " > .container-x")!.getBoundingClientRect();
          const b = document.querySelector("#" + to + " > .container-x")!.getBoundingClientRect();
          return b.top - a.bottom;
        }, [from, to]);
        const expected = width < 768 ? mobileGap : 192;
        expect(gap, from + " → " + to).toBeGreaterThanOrEqual(expected - 2);
        expect(gap, from + " → " + to).toBeLessThanOrEqual(expected + 4);
        // Also measure visible content, rather than just wrapper padding.
        const visibleGap = await page.evaluate(([from, to]) => {
          const previous = document.querySelector("#" + from + " > .container-x")!;
          const next = document.querySelector("#" + to + " .home-major-intro, #" + to + " .home-editorial-intro")!;
          const children = Array.from(previous.children).filter(el => el.getBoundingClientRect().height > 0 && getComputedStyle(el).visibility !== "hidden");
          const lastBottom = Math.max(...children.map(el => el.getBoundingClientRect().bottom));
          const first = next.querySelector(".scene-atmosphere, .he-eyebrow-bar, h2")!;
          return first.getBoundingClientRect().top - lastBottom;
        }, [from, to]);
        expect(visibleGap, from + " → " + to + " actual content").toBeGreaterThanOrEqual(expected - 2);
      }
      const gutter = await page.locator("#signatures > .container-x").evaluate(el => getComputedStyle(el).paddingLeft);
      expect(gutter).toBe(width <= 360 ? "16px" : width < 768 ? "24px" : "48px");
      for (const id of ["signatures", "builder", "multi-day"]) {
        const gaps = await page.locator("#" + id + " .home-major-intro").evaluate((intro) => {
          const label = intro.querySelector(".scene-atmosphere")!.getBoundingClientRect();
          const title = intro.querySelector("h2")!.getBoundingClientRect();
          const copy = intro.querySelector("p")!.getBoundingClientRect();
          return { label: title.top - label.bottom, copy: copy.top - title.bottom };
        });
        if (width < 768) {
          expect(gaps.label, id + " label/title").toBeCloseTo(20, 0);
        } else {
          expect(gaps.label, id + " label/title").toBeGreaterThanOrEqual(18);
          expect(gaps.label, id + " label/title").toBeLessThanOrEqual(22);
        }
        expect(gaps.copy, id + " title/copy").toBeGreaterThanOrEqual(19);
        expect(gaps.copy, id + " title/copy").toBeLessThanOrEqual(21);
        const offsets = await page.locator("#" + id + " .home-major-intro").evaluate((intro) => {
          const center = intro.getBoundingClientRect().left + intro.getBoundingClientRect().width / 2;
          if (innerWidth >= 1024 && intro.classList.contains("home-editorial-intro--rail")) return [0];
          return Array.from(intro.querySelectorAll(".motion-split-line, .scene-atmosphere, p")).map((line) => {
            const rect = line.getBoundingClientRect();
            return Math.abs(rect.left + rect.width / 2 - center);
          });
        });
        expect(offsets.length).toBeGreaterThan(0);
        for (const offset of offsets) expect(offset, id).toBeLessThanOrEqual(3);
      }
      if (width !== 320) {
        for (const id of sections) await page.locator("#" + id).scrollIntoViewIfNeeded();
        // Scroll the actual FAQ landmark, not its outer homepage anchor wrapper.
        await page.locator('section[aria-labelledby="faq-title"]').scrollIntoViewIfNeeded();
        await page.locator("footer").scrollIntoViewIfNeeded();
        await page.evaluate(() => window.scrollTo(0, 0));
        await testInfo.attach("homepage-editorial-" + width, { body: await page.screenshot({ fullPage: true, animations: "disabled" }), contentType: "image/png" });
      }
    }
    await expect(page.locator("#faq")).toHaveCount(1);
    await expect(page.locator("footer").getByText(/shown the way a local shows a friend/i)).toBeVisible();
  });

  test("keeps FAQ and closing commercial chapter visually distinct", async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 393, height: 852 });
    await openHome(page);
    await page.waitForFunction(() => (window as Window & { __APP_READY__?: boolean }).__APP_READY__ === true, undefined, { timeout: 30_000 });
    const consent = page.getByRole("button", { name: "Essential only", exact: true });
    if (!(await page.evaluate(() => localStorage.getItem("yes.cookieConsent.v1")))) {
      await expect(consent).toBeVisible({ timeout: 20_000 });
      await consent.click();
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.dataset.cookieConsentOpen ?? "")).toBe("");
    await expect(page.locator("#faq + #home-final-cta")).toHaveCount(1);
    for (const width of [320, 375, 390, 393, 430, 1440]) {
      await page.setViewportSize({ width, height: 852 });
      const final = page.locator("#home-final-cta");
      await final.scrollIntoViewIfNeeded();
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("#home-faq-content .homepage-faq-trigger").first()).toHaveCSS("font-size", "16px");
      const moreFaq = page.getByTestId("home-more-faqs");
      if ((await moreFaq.getAttribute("open")) === null) await moreFaq.locator("summary").click();
      for (const state of ["closed", "open"]) {
        const last = page.locator("#home-faq-content .homepage-faq-trigger").last();
        if ((await last.getAttribute("data-state")) !== state) await last.click();
        await expect(last).toHaveAttribute("data-state", state);
        await expect.poll(async () => page.evaluate(() => {
          const rect = (q: string) => document.querySelector(q)!.getBoundingClientRect();
          const faq = rect("#home-faq-content"), rule = rect(".home-final-rule"), title = rect("#home-final-title"), copy = rect(".home-final-intro > p"), actions = rect(".home-final-actions");
          return { seam: Math.round(rule.top - faq.bottom), headingGap: Math.round(title.top-rule.bottom), copyGap: Math.round(copy.top-title.bottom), actionGap: Math.round(actions.top-copy.bottom) };
        })).toEqual({ seam: width < 768 ? 96 : 128, headingGap: 24, copyGap: 20, actionGap: 32 });
        const buttons = final.locator(".home-final-actions > .premium-cta");
        await expect(buttons).toHaveCount(2);
        const sizes = await buttons.evaluateAll(nodes => nodes.map(node => {
          const label = node.querySelector(".cta-label")!;
          const rect = node.getBoundingClientRect();
          return { width: rect.width, height: rect.height, textAlign: getComputedStyle(label).textAlign, overflows: node.scrollWidth > node.clientWidth + 1 };
        }));
        expect(Math.abs(sizes[0].width - sizes[1].width)).toBeLessThanOrEqual(1);
        expect(Math.abs(sizes[0].height - sizes[1].height)).toBeLessThanOrEqual(1);
        expect(sizes.every(item => item.height >= 48 && item.textAlign === "left" && !item.overflows)).toBe(true);
      }
      await expect(final.locator('a[href="/experiences"]')).toBeVisible();
      await expect(final.locator('a[href="/studio"]')).toBeVisible();
      await expect(final.locator('a[href="/portugal-travel-designer"]')).toBeVisible();
      await testInfo.attach("closing-chapter-" + width, { body: await final.screenshot({ animations: "disabled" }), contentType: "image/png" });
    }
  });

  test("keeps commercial footer links visible and secondary navigation accessible", async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await openHome(page);
    await page.waitForFunction(() => (window as Window & { __APP_READY__?: boolean }).__APP_READY__ === true, undefined, { timeout: 30_000 });
    const footer = page.locator("footer").first();
    const nav = footer.getByRole("navigation", { name: "Explore YES Experiences Portugal services and company" });
    await expect(nav.locator("[data-testid=footer-primary-navigation] a")).toHaveCount(6);
    await expect(nav.getByRole("button")).toHaveCount(2);
    await expect(footer.getByRole("navigation", { name: "Legal information" }).getByRole("link")).toHaveCount(3);
    for (const href of ["/experiences", "/studio", "/portugal-travel-designer", "/proposal-in-portugal", "/corporate", "/trade"]) {
      await expect(nav.locator(`a[href="${href}"]`).first()).toBeVisible();
    }
    await expect(nav.getByRole("link", { name: "For Travel Advisors & Agencies" })).toHaveAttribute("href", "/trade");
    const consent = page.getByRole("button", { name: "Essential only", exact: true });
    if (await consent.isVisible()) await consent.click();
    for (const [name, id] of [["Explore Portugal", "explore-portugal"], ["About & Guest Information", "guest-information"]]) {
      const toggle = nav.getByRole("button", { name, exact: true });
      const group = nav.locator(`#footer-group-${id}`);
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(group).toBeHidden();
      expect(await group.locator("a").count()).toBeGreaterThan(0);
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await expect(group).toBeVisible();
      await toggle.click();
      await expect(group).toBeHidden();
    }
    await expect(footer.getByRole("link", { name: "WhatsApp", exact: true }).first()).toBeVisible();
    await expect(footer.getByRole("link", { name: /guest reviews/i }).first()).toBeVisible();
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const [name, id] of [["Explore Portugal", "explore-portugal"], ["About & Guest Information", "guest-information"]]) {
      const toggle = nav.getByRole("button", { name, exact: true });
      const group = nav.locator(`#footer-group-${id}`);
      await expect(toggle).toBeVisible();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(group).toBeHidden();
      expect(await group.locator("a").count()).toBeGreaterThan(0);
      await toggle.click();
      await expect(group).toBeVisible();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await toggle.click();
      await expect(group).toBeHidden();
    }
    for (const href of ["/experiences", "/studio", "/portugal-travel-designer", "/proposal-in-portugal", "/corporate", "/trade"]) {
      await expect(nav.locator(`a[href="${href}"]`).first()).toBeVisible();
    }
    await expect(nav.getByRole("link", { name: "For Travel Advisors & Agencies" })).toBeVisible();
  });

  test("shows five essential homepage FAQs and retains all remaining questions on demand", async ({ page }) => {
    await openHome(page);
    await page.waitForFunction(() => (window as Window & { __APP_READY__?: boolean }).__APP_READY__ === true, undefined, { timeout: 30_000 });
    const consent = page.getByRole("button", { name: "Essential only", exact: true });
    if (!(await page.evaluate(() => localStorage.getItem("yes.cookieConsent.v1")))) {
      await expect(consent).toBeVisible({ timeout: 20_000 });
      await consent.click();
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.dataset.cookieConsentOpen ?? "")).toBe("");
    const extra = page.getByTestId("home-more-faqs");
    await expect(page.locator("#home-faq-content .homepage-faq-trigger")).toHaveCount(10);
    await expect(extra.locator(".homepage-faq-trigger").first()).toBeHidden();
    await extra.locator("summary").click();
    await expect(extra).toHaveAttribute("open", "");
    const question = extra.locator(".homepage-faq-trigger").first();
    await expect(question).toBeVisible();
    await question.click();
    await expect(question).toHaveAttribute("data-state", "open");
    await expect(question).toHaveAttribute("aria-expanded", "true");
    await expect(extra.getByText(/Our Lisbon-area Signature days/)).toBeVisible();
    await question.click();
    await expect(question).toHaveAttribute("aria-expanded", "false");
  });

  test("keeps one direct Studio action and contextual links accessible on demand", async ({ page }) => {
    await openHome(page);
    const studio = page.locator("#builder");
    await expect(studio.locator('a[href="/studio"]')).toHaveCount(1);
    await expect(studio.locator('a[href="/studio"]')).toBeVisible();
    const related = page.locator("#signatures details").filter({ hasText: "More private tours from Lisbon" });
    await expect(related.locator("nav")).toBeHidden();
    await related.locator("summary").click();
    await expect(related.locator('a[href="/lisbon-wine-tours"]')).toBeVisible();
    await expect(related.locator('a[href="/lisbon-private-tours"]')).toBeVisible();
    await related.locator("summary").click();
    await expect(related.locator("nav")).toBeHidden();
    const winter = page.locator('section[aria-labelledby="winter-days-title"] details');
    await expect(winter.locator("ul")).toBeHidden();
    await winter.locator("summary").click();
    await expect(winter.locator("ul a")).toHaveCount(4);
    await expect(winter.locator("ul a").first()).toBeVisible();
  });

  test("does not pretend a generic visitor has a Studio draft", async ({ page }) => {
    await openHome(page);
    await expect(page.locator('[data-testid="home-smart-start-resume"]')).toHaveCount(0);
    await expect(page.getByText("Your Studio draft is waiting", { exact: true })).toHaveCount(0);
  });

  test("navigates directly to Studio from the custom-day path", async ({ page }) => {
    await openHome(page);
    const studio = page.locator("#builder a[href='/studio']").first();
    // The page is SSR-first and the Studio route is dynamically imported.
    // Wait for the homepage load event before the interaction, then assert
    // that the *real click* navigates; never replace it with page.goto().
    await page.waitForLoadState("load");
    // Full load can precede hydration in the SSR dev server. The public
    // app explicitly signals when links are interactive; never click early.
    await page.waitForFunction(() => (window as Window & { __APP_READY__?: boolean }).__APP_READY__ === true, undefined, { timeout: 30_000 });
    await expect(studio).toHaveAttribute("href", "/studio");
    await studio.scrollIntoViewIfNeeded();
    await studio.click();
    await expect(page).toHaveURL(/\/studio(?:[?#].*)?$/, { timeout: 20_000 });
  });

  test("recognises a privacy-safe saved Studio draft", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => {
      const now = Date.now();
      window.localStorage.setItem(
        "yes.studio-v3.draft.v1",
        JSON.stringify({
          version: 1,
          updatedAt: new Date(now).toISOString(),
          expiresAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
          state: {
            phase: "rhythm",
            feeling: "coastal",
            companions: "couple",
            rhythm: "slow",
          },
        }),
      );
    });
    await page.reload({ waitUntil: "domcontentloaded" });

    const resume = page.locator('[data-testid="home-smart-start-resume"]');
    await expect(resume).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/Coastal · Couple · Slow/)).toBeVisible();
    await expect(resume).toHaveAttribute("href", "/studio");
    await expect(resume).toHaveAttribute("data-smart-start-recommended", "true");
  });
});