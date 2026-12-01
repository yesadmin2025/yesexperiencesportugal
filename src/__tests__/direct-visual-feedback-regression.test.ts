import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { getSignatureCardHighlights } from "@/lib/signatureCardHighlights";

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("latest direct visual feedback", () => {
  it("selects the requested canonical decision highlights", () => {
    expect(getSignatureCardHighlights("arrabida-wine-allinclusive")).toEqual([
      "Two wineries & regional wine tastings",
      "Traditional Azeitão lunch included",
      "Arrábida Natural Park & Atlantic views",
    ]);
    expect(getSignatureCardHighlights("sintra-cascais")).toEqual([
      "One palace plus wine tasting, or two palace tickets",
      "Azenhas do Mar, Cabo da Roca and Cascais",
      "Flexible palace selection with expert guide",
    ]);
    for (const id of ["troia-comporta", "roman-heritage-alentejo", "wild-beaches-picnic"]) {
      expect(getSignatureCardHighlights(id)).toHaveLength(3);
    }
  });

  it("keeps direct human contact prominent in the About close", () => {
    const about = read("src/routes/about.tsx");
    expect(about).toContain("Talk to us directly");
    expect(about).toContain("Talk to a local");
    expect(about).toContain('<CtaButton href={whatsappUrl()}');
    expect(about).toContain('<Link to="/contact"');
    expect(about).toContain('<Link to="/studio"');
  });

  it("uses the requested chapter rhythm and existing Scene sequence", () => {
    const home = read("src/routes/index.tsx");
    const ways = read("src/components/home/FiveWaysIn.tsx");
    const journey = read("src/components/home/RecentJourney.tsx");
    const css = read("src/styles.css");
    expect(css).toContain("--section-gap-mobile: 64px;");
    expect(css).toContain("--section-gap-desktop: 96px;");
    expect(css).toContain("--section-y-major: var(--editorial-chapter-space);");
    for (const id of ["signatures", "builder", "reviews", "special-occasions", "why-yes", "plan-map", "journal"]) {
      const section = home.match(new RegExp('<section\\b[^>]*id="' + id + '"[^>]*>'))?.[0];
      expect(section, id).toBeDefined();
      expect(section).toContain("section-y-major");
      expect(section).not.toMatch(/\\b(?:py|pt|pb)-\\d+/);
    }
    // The approved compact trust strip replaces the duplicate card grid.
    expect(ways).toContain("py-3 md:py-4");
    expect(ways).toContain("home-quick-trust");
    expect(ways).not.toContain("data-home-primary-path");
    expect(journey).toContain("section-enter section-y-major");
    const intro = read("src/components/ui/EditorialChapterIntro.tsx");
    expect(home).toContain("<EditorialChapterIntro");
    expect(intro).toContain("home-major-intro home-story-intro editorial-chapter-intro");
    expect(intro).toContain("<Scene");
    expect(intro).toContain("<SplitLines");
    expect(ways).toContain("SITE_RATING_LABEL");
    expect(journey).toContain("<EditorialChapterIntro");
    expect(journey).toContain("scene-item he-card-lift");
  });
});