import { expect, test } from "@playwright/test";

test.describe("cinematic opening art direction", () => {
  test.use({ reducedMotion: "no-preference" });
  test("live score, reading pause, brand material and first-screen usability", async ({ page }, testInfo) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const hero = page.locator('[data-hero-cinematic="true"]');
    const first = hero.locator('[data-hero-field="headlineLine1"]');
    const second = hero.locator('[data-hero-field="headlineLine2"]');
    const primary = hero.locator('.hero-cta--primary');
    const secondary = hero.locator('.hero-cta--ghost');
    await expect(hero).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const opening = await hero.evaluate(el => {
      const phrase = (key: string) => el.querySelector<HTMLElement>('[data-hero-field="' + key + '"]')!;
      const a = getComputedStyle(phrase("headlineLine1"));
      const b = getComputedStyle(phrase("headlineLine2"));
      return {firstDelay:a.animationDelay, secondDelay:b.animationDelay, duration:a.animationDuration,
        parentAnimation:getComputedStyle(el.querySelector("h1")!).animationName,
        primaryFill:getComputedStyle(el.querySelector(".hero-cta--primary")!, "::before").backgroundColor,
        expectedGold: (() => { const probe = document.createElement("span"); probe.style.backgroundColor = "color-mix(in oklab, var(--gold) 70%, var(--gold-soft))"; el.appendChild(probe); const fill = getComputedStyle(probe).backgroundColor; probe.remove(); return fill; })()};
    });
    expect(opening).toMatchObject({firstDelay:"0.8s",secondDelay:"2.8s",duration:"1.4s",parentAnimation:"none"});
    expect(opening.primaryFill).toBe(opening.expectedGold);
    expect(opening.primaryFill).not.toBe("rgb(41, 91, 97)");
    // Seek the real CSS animations, preserving film, gradients, typography and all
    // other styles. This records the actual rendered opening frames, not a mockup.
    for (const [at, expectedFirst, expectedSecond] of [[200,0,0],[1500,0.5,0],[2500,1,0],[4200,1,1],[4650,1,1],[5100,1,1]] as const) {
      const opacity = await hero.evaluate((el, at) => {
        return ["headlineLine1","headlineLine2"].map(key => {
          const node=el.querySelector<HTMLElement>('[data-hero-field="' + key + '"]')!;
          const animation=node.getAnimations().find(a => (a as CSSAnimation).animationName === "heroApprovedReveal");
          if(!animation) throw new Error("Missing live phrase animation: " + key);
          animation.pause();
          animation.currentTime=at;
          return Number(getComputedStyle(node).opacity);
        });
      }, at);
      if(expectedFirst===0.5) expect(opacity[0]).toBeGreaterThan(0.2);
      else expect(opacity[0]).toBeCloseTo(expectedFirst,1);
      expect(opacity[1]).toBeCloseTo(expectedSecond,1);
      const frame = await hero.evaluate((el, at) => {
        const group = el.querySelector<HTMLElement>(".hero-cta-group")!;
        const score = group.getAnimations().find(a => (a as CSSAnimation).animationName === "heroActionSettle");
        if (!score) throw new Error("Missing live action reveal");
        score.pause();
        score.currentTime = at;
        const style = getComputedStyle(group);
        const first = el.querySelector<HTMLElement>('[data-hero-field="headlineLine1"]')!;
        return {opacity:Number(style.opacity), pointerEvents:style.pointerEvents, mask:getComputedStyle(first).clipPath};
      }, at);
      if (at <= 4200) {
        expect(frame.opacity).toBeCloseTo(0, 2);
        expect(frame.pointerEvents).toBe("none");
      } else if (at === 4650) {
        expect(frame.opacity).toBeGreaterThan(0);
        expect(frame.opacity).toBeLessThan(1);
      } else {
        expect(frame.opacity).toBeCloseTo(1, 2);
        expect(frame.pointerEvents).toBe("auto");
      }
      if (at === 200) expect(frame.mask).toContain("100%");
      if (at === 1500) expect(frame.mask).not.toContain("100%");
      if ([1500,2500,4200,4650,5100].includes(at)) await testInfo.attach("cinematic-"+at+"ms",{body:await page.screenshot({animations:"allow",scale:"css"}),contentType:"image/png"});
    }
    const a=await first.boundingBox(), b=await second.boundingBox();
    expect(a && b).toBeTruthy();
    expect(b!.y-(a!.y+a!.height)).toBeGreaterThanOrEqual(16);
    expect(Math.abs(a!.x+a!.width/2-b!.x-b!.width/2)).toBeLessThanOrEqual(2);
    for(const action of [primary,secondary]){
      await expect(action).toBeVisible();
      await expect(action).toHaveCSS("pointer-events","auto");
      const box=await action.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.y+box!.height).toBeLessThanOrEqual((await page.evaluate(()=>innerHeight))+1);
    }
    await testInfo.attach("opening-contract",{body:JSON.stringify(opening,null,2),contentType:"application/json"});
  });

  test("keyboard focus reveals the actions immediately", async ({ page }) => {
    await page.goto("/", {waitUntil:"domcontentloaded"});
    const group = page.locator(".hero-cta-group");
    await group.locator(".hero-cta--primary").focus();
    await expect(group).toHaveCSS("opacity","1");
    await expect(group).toHaveCSS("pointer-events","auto");
  });

  test("reduced motion presents both phrases immediately", async ({ page }) => {
    await page.emulateMedia({ reducedMotion:"reduce" });
    await page.goto("/",{waitUntil:"domcontentloaded"});
    for(const key of ["headlineLine1","headlineLine2"]){
      const line=page.locator('[data-hero-stanza] [data-hero-field="'+key+'"]');
      await expect(line).toHaveCSS("opacity","1");
      await expect(line).toHaveCSS("animation-name","none");
    }
    await expect(page.locator(".hero-cta-group")).toHaveCSS("opacity","1");
    await expect(page.locator(".hero-cta-group")).toHaveCSS("pointer-events","auto");
  });
});
