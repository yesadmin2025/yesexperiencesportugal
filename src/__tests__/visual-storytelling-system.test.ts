import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const read = (p: string) => readFileSync(resolve(process.cwd(), p), "utf8");

const tourRoute = read("src/routes/tours.$tourId.tsx");
const styles = read("src/styles.css");
const home = read("src/routes/index.tsx");
const journey = read("src/components/home/RecentJourney.tsx");
const intro = read("src/components/ui/EditorialChapterIntro.tsx");
const proposal = read("src/routes/proposal-in-portugal.tsx");
const composition = read("src/components/booking/CompositionField.tsx");

describe("decorative gold ornament removed", () => {
  it("Signature itinerary no longer renders the RouteThread ornament", () => {
    expect(tourRoute).not.toMatch(/RouteThread/);
  });

  it("itinerary ordinals are neutral, not gold", () => {
    const itinerary = tourRoute.slice(tourRoute.indexOf("function ItineraryTimeline"));
    expect(itinerary).toMatch(/tabular-nums text-\[color:var\(--charcoal-soft\)\]/);
    expect(itinerary).not.toMatch(/--gold-ink/);
  });

  it("public eyebrow rules are a neutral hairline, not gold", () => {
    const idx = styles.indexOf("\n  .he-eyebrow-bar::before {\n    content:");
    const bar = styles.slice(idx > -1 ? idx : styles.indexOf(".he-eyebrow-bar::before"));
    const block = bar.slice(0, bar.indexOf("}") + 1);
    expect(block).toMatch(/color-mix\(in oklab, var\(--charcoal\)/);
    expect(block).not.toMatch(/--gold/);
  });

  it("proposal hero uses the shared Moments label and local notes use a neutral border", () => {
    const hero = proposal.slice(proposal.indexOf('className="page-hero'), proposal.indexOf("{/* Service blocks */}"));
    expect(hero).toMatch(/A proposal in Portugal,/);
    expect(hero).toContain("<Eyebrow flank>Moments &amp; Celebrations</Eyebrow>");
    expect(hero.match(/<Eyebrow\b/g)).toHaveLength(1);
    expect(proposal).not.toMatch(/border-l-2 border-\[color:var\(--gold\)\]/);
  });

  it("the Add a child affordance is no longer a gold underline", () => {
    expect(composition).not.toMatch(/border-b border-\[color:var\(--gold\)\]/);
    expect(composition).toMatch(/border-b border-\[color:var\(--teal\)\]\/45/);
  });
});

describe("shared public label -> title breath contract", () => {
  it("is owned by the shared 20px spacing token across section variants and scene wrappers", () => {
    const contract = styles.slice(styles.indexOf("VISUAL STORYTELLING SYSTEM"));
    expect(contract).toMatch(/\.editorial-chapter-open/);
    expect(styles.match(/--editorial-label-gap:\s*20px;/g)).toHaveLength(1);
    expect(styles.match(/--editorial-label-gap\s*:/g)).toHaveLength(1);
    expect(styles).toContain("--editorial-title-copy-gap: var(--editorial-label-gap);");
    expect(contract).toContain("margin-top: var(--editorial-label-gap)");
    for (const scope of [".section-y-major", ".section-y-sm", ".section-y-lg", ".scene-title"]) {
      expect(contract).toContain(scope);
    }
    expect(contract).toMatch(/margin-bottom: 0/);
  });

  it("keeps About's opening on one left-aligned reading axis without changing its story or metadata", () => {
    const about = read("src/routes/about.tsx");
    expect(about).toContain("public-page-header--start");
    expect(styles).toMatch(/\.public-page-header--start h1\s*\{[^}]*max-width: none;[^}]*margin-inline: 0;/);
    expect(styles).toMatch(/\.public-page-header--start \.page-header-support\s*\{[^}]*margin-inline: 0;/);
    expect(about).toContain('const TITLE = "About YES Experiences Portugal | Travel Design & Studio"');
    // Protect the new brand story rather than the superseded tour-operator title.
    expect(about).toContain("founder-led travel design brand");
    expect(about).toContain("Portugal is the stage.");
    expect(about).toContain("travel should feel personal.");
  });

  it("tour and route-map chapter openers opt into the contract", () => {
    expect(tourRoute.match(/editorial-chapter-open/g)?.length ?? 0).toBeGreaterThanOrEqual(4);
    expect(read("src/components/SignatureRouteMap.tsx")).toMatch(/editorial-chapter-open/);
    expect(read("src/components/SignatureRouteMapShell.tsx")).toMatch(/editorial-chapter-open/);
  });
});

describe("homepage story motion", () => {
  it("Signature title reveals as two intentional lines", () => {
    expect(home).toMatch(/<EditorialChapterIntro/);
    expect(intro).toMatch(/home-story-intro/);
    expect(intro).toMatch(/<SplitLines/);
    const block = home.slice(home.indexOf('id="signatures-title"'));
    expect(block).toMatch(/"Designed by us\."/);
    expect(block).toMatch(/Made personal by you\./);
  });

  it("Travel Designer title reveals as two lines with one concise supporting beat", () => {
    expect(journey).toMatch(/<EditorialChapterIntro/);
    expect(journey).toMatch(/"Portugal,"/);
    expect(journey).toMatch(/written around you\./);
    expect(intro.match(/story-beat/g)?.length ?? 0).toBe(1);
    expect(journey).toContain("Private multi-day journeys across Portugal, thoughtfully designed around your interests and pace.");
    expect(journey).toContain("Every detail, brought together by your dedicated local Travel Designer.");
    expect(journey).toContain("Personally designed journeys");
    expect(journey).toContain("Handpicked stays & private aviation");
    expect(journey).toContain("Boutique hotels, private villas and jet charters through specialist partners, subject to availability and quoted on request.");
    expect(journey).toContain("Your personal Travel Book");
    expect(journey).toMatch(/const TOTAL_PAGES = 23;/);
    expect(journey).toContain('to="/portugal-travel-designer"');
    expect(journey).not.toContain("One journey. One designer.");
  });

  it("the travel file arrives after the copy and pillars stagger", () => {
    expect(journey).toMatch(/travel-file-settle/);
    expect(journey).toMatch(/home-pillars/);
    const contract = styles.slice(styles.indexOf("VISUAL STORYTELLING SYSTEM"));
    expect(contract).toContain("transition-duration: var(--editorial-reveal-duration)");
    expect(contract).toContain("translate3d(0, var(--editorial-reveal-distance), 0)");
    expect(styles).not.toContain(".signature-chapter-intro .motion-split-line");
    expect(contract).toMatch(/120ms/);
  });

  it("reduced motion resolves to the final state immediately", () => {
    const contract = styles.slice(styles.indexOf("VISUAL STORYTELLING SYSTEM"));
    const reduced = contract.slice(contract.indexOf("prefers-reduced-motion"));
    expect(reduced).toMatch(/opacity: 1/);
    expect(reduced).toMatch(/clip-path: none/);
    expect(reduced).toMatch(/transform: none/);
    expect(reduced).toMatch(/transition-delay: 0ms/);
  });
});