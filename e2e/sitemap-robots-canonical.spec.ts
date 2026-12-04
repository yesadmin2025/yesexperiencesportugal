import { test, expect, request } from "@playwright/test";

/**
 * Automated guardrail for robots.txt and sitemap.xml.
 *
 * Validates that:
 *  1. robots.txt contains the intended Disallow rules and the Sitemap: directive
 *     pointing at the canonical domain.
 *  2. sitemap.xml lists every intended canonical route (public, HTTP 200).
 *  3. sitemap.xml does NOT list any URL that robots.txt disallows, nor any known
 *     redirect / auth / QA / admin / noindex utility path.
 *  4. Every <loc> uses the canonical https://yesexperiencesportugal.com origin
 *     and appears at most once.
 */

// Canonical public routes that MUST appear in sitemap.xml.
const REQUIRED_CANONICAL_PATHS = [
  "/",
  "/about",
  "/press",
  "/contact",
  "/experiences",
  "/studio",
  "/day-tours",
  "/portugal-travel-designer",
  "/proposal-in-portugal",
  "/corporate",
  "/local-stories",
  "/itineraries/10-day-private-portugal-tour",
  "/how-many-days-in-portugal",
  "/portugal-for-american-travelers",
  "/portugal-tours",
  "/luxury-tours-portugal",
  "/terms",
  "/pt",
  "/pt/about",
  "/pt/contact",
  "/pt/corporate",
  "/pt/day-tours",
  "/pt/experiences",
  "/pt/reviews",
  "/pt/terms",
  "/faq",
];

// Paths that must NEVER appear in sitemap.xml (redirects, auth, QA, admin,
// transactional surfaces, and crawlable utility pages intentionally marked noindex).
const FORBIDDEN_PATHS = [
  "/admin",
  "/auth",
  "/booking-confirmed",
  "/brand-qa",
  "/builder",
  "/checkout",
  "/e2e",
  "/hero-verify",
  "/lovable",
  "/preview-check",
  "/qa",
  "/studio-drift",
  "/studio-living-atlas-preview",
  "/experience-studio",
  "/studio-v2",
  "/studio-v3",
  "/multi-day",
  "/typography-audit",
  "/unsubscribe",
  "/moments",
  "/private-tours-portugal",
  "/arrabida-wine-tour",
  "/arrabida-day-trip-from-lisbon",
  "/alentejo-wine-tour-from-lisbon",
  "/evora-alentejo-wine-tour",
  "/local-stories/$slug",
  "/privacy",
  "/cookies",
  "/pt/privacy",
  "/pt/cookies",
];

// Robots Disallow entries that MUST be present.
const REQUIRED_DISALLOWS = [
  "/admin",
  "/.lovable",
  "/.mcp",
  "/mcp",
  "/mcp-signin",
  "/auth",
  "/booking-confirmed",
  "/brand-qa",
  "/builder",
  "/checkout",
  "/e2e",
  "/hero-verify",
  "/lovable",
  "/preview-check",
  "/qa",
  "/s/",
  "/i/",
  "/studio-drift",
  "/studio-v2",
  "/typography-audit",
  "/unsubscribe",
];

const CANONICAL_ORIGIN = "https://yesexperiencesportugal.com";

async function fetchText(url: string): Promise<string> {
  const ctx = await request.newContext();
  const res = await ctx.get(url);
  expect(res.status(), `GET ${url}`).toBe(200);
  const body = await res.text();
  await ctx.dispose();
  return body;
}

function parseSitemapLocs(xml: string): string[] {
  return Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1].trim());
}

function parseRobots(text: string): { disallows: string[]; sitemaps: string[] } {
  const disallows: string[] = [];
  const sitemaps: string[] = [];
  let inStarUA = false;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;
    const [rawKey, ...rest] = line.split(":");
    const key = rawKey.trim().toLowerCase();
    const value = rest.join(":").trim();
    if (key === "user-agent") {
      inStarUA = value === "*";
    } else if (key === "disallow" && inStarUA && value) {
      disallows.push(value);
    } else if (key === "sitemap" && value) {
      sitemaps.push(value);
    }
  }
  return { disallows, sitemaps };
}

test.describe("robots.txt + sitemap.xml canonical guardrails", () => {
  test("robots.txt disallows internal routes and points at canonical sitemap", async () => {
    const body = await fetchText("/robots.txt");
    const { disallows, sitemaps } = parseRobots(body);
    for (const path of REQUIRED_DISALLOWS) {
      expect(disallows, `robots.txt missing Disallow: ${path}`).toContain(path);
    }
    expect(disallows, "robots.txt must not block the whole site").not.toContain("/");
    expect(sitemaps).toContain(`${CANONICAL_ORIGIN}/sitemap.xml`);
    expect(sitemaps).toContain(`${CANONICAL_ORIGIN}/sitemap-images.xml`);
  });


  test("sitemap-images.xml only advertises canonical Signature tour pages", async () => {
    const xml = await fetchText("/sitemap-images.xml");
    const locs = parseSitemapLocs(xml);
    expect(locs.length, "image sitemap has tour entries").toBeGreaterThan(0);

    const dupes = locs.filter((l, i) => locs.indexOf(l) !== i);
    expect(dupes, `duplicate image-sitemap <loc> entries: ${dupes.join(", ")}`).toEqual([]);

    expect(xml).not.toContain("<image:title>");
    expect(xml).not.toContain("<image:caption>");
    const imageBlocks = Array.from(xml.matchAll(/<url>([\s\S]*?)<\/url>/g));
    expect(imageBlocks.length).toBe(locs.length);
    for (const [, block] of imageBlocks) {
      const images = Array.from(block.matchAll(/<image:loc>([^<]+)<\/image:loc>/g), (m) => m[1]);
      expect(images.length, "each public tour has a stable image").toBeGreaterThan(0);
      expect(new Set(images).size).toBe(images.length);
      for (const image of images) {
        const url = new URL(image);
        expect(url.origin).toBe(CANONICAL_ORIGIN);
        expect(url.search).toBe("");
        expect(url.hash).toBe("");
        expect(url.pathname).not.toContain("/storage/v1/");
      }
      if (/\/tours\/(wild-beaches-picnic|tiles-workshop|evora-alentejo)<\/loc>/.test(block)) {
        expect(images.length, "previously underrepresented galleries include current photos").toBeGreaterThanOrEqual(5);
      }
    }

    for (const loc of locs) {
      expect(
        loc.startsWith(`${CANONICAL_ORIGIN}/tours/`),
        `image sitemap must only attach images to canonical Signature tour pages: ${loc}`,
      ).toBe(true);
    }
  });

  test("sitemap.xml includes all canonical routes and excludes disallowed or noindex utilities", async () => {
    const xml = await fetchText("/sitemap.xml");
    const locs = parseSitemapLocs(xml);
    expect(locs.length, "sitemap has entries").toBeGreaterThan(0);

    for (const loc of locs) {
      expect(loc.startsWith(`${CANONICAL_ORIGIN}/`), `non-canonical origin: ${loc}`).toBe(true);
    }

    const dupes = locs.filter((l, i) => locs.indexOf(l) !== i);
    expect(dupes, `duplicate <loc> entries: ${dupes.join(", ")}`).toEqual([]);

    const paths = new Set(locs.map((l) => l.slice(CANONICAL_ORIGIN.length) || "/"));

    for (const path of REQUIRED_CANONICAL_PATHS) {
      expect(paths.has(path), `sitemap missing canonical: ${path}`).toBe(true);
    }

    const forbiddenPrefixes = [
      "/admin",
      "/builder",
      "/checkout",
      "/lovable",
      "/qa",
      "/e2e",
      "/studio-v2",
    ];
    for (const p of paths) {
      expect(FORBIDDEN_PATHS.includes(p), `sitemap includes forbidden path: ${p}`).toBe(false);
      for (const pref of forbiddenPrefixes) {
        expect(
          p === pref || p.startsWith(`${pref}/`),
          `sitemap includes forbidden prefix ${pref}: ${p}`,
        ).toBe(false);
      }
    }

    const robots = parseRobots(await fetchText("/robots.txt"));
    for (const p of paths) {
      for (const dis of robots.disallows) {
        const blocked = dis.endsWith("/")
          ? p.startsWith(dis)
          : p === dis || p.startsWith(`${dis}/`);
        expect(blocked, `sitemap path ${p} is Disallow'd by robots.txt rule ${dis}`).toBe(false);
      }
    }
  });
});



test.describe("branded service identity in initial HTML", () => {
  const pages = [
    ["/experiences", "Signature Experiences in Portugal | YES Experiences Portugal"],
    ["/studio", "YES Experience Studio | Design Your Private Portugal Day"],
    ["/portugal-travel-designer", "Portugal Travel Designer | YES Experiences Portugal"],
    ["/portugal-tours", "Private Tours in Portugal | YES Experiences Portugal"],
  ] as const;

  for (const [path, title] of pages) {
    test(path + " has a distinct branded title and self canonical", async () => {
      const html = await fetchText(path);
      expect(html).toContain("<title>" + title + "</title>");
      expect(html).toMatch(new RegExp('<link\\b(?=[^>]*\\brel="canonical")(?=[^>]*\\bhref="' + CANONICAL_ORIGIN.replace(/\./g, "\\.") + path + '")[^>]*>'));
      const robots = html.match(/<meta\b(?=[^>]*\bname="robots")[^>]*>/gi) ?? [];
      expect(robots.join(" ")).not.toMatch(/noindex/i);
    });
  }

  test("Studio offers real onward service links in its visible FAQ, not only SSR-only content", async () => {
    const html = await fetchText("/studio");
    const faq = html.match(/<section\b(?=[^>]*data-testid="studio-visible-faq")[\s\S]*?<\/section>/i)?.[0];
    expect(faq).toBeTruthy();
    expect(faq).toContain("About the YES Experience Studio");
    expect(faq).toMatch(/<a\b[^>]*href="\/experiences"[^>]*>Explore Signature Experiences<\/a>/);
    expect(faq).toMatch(/<a\b[^>]*href="\/portugal-travel-designer"[^>]*>Work with our Portugal Travel Designer<\/a>/);
  });

  test("homepage emits direct commercial links without requiring menu interaction", async () => {
    const html = await fetchText("/");
    for (const path of ["/experiences", "/studio", "/portugal-travel-designer", "/corporate"]) {
      expect(html).toMatch(new RegExp('<a\\b[^>]*\\bhref="' + path + '"[^>]*>'));
    }
  });
});
