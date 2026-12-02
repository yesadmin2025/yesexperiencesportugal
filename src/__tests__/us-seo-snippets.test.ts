import { describe, expect, it } from "vitest";
import { signatureTours } from "@/data/signatureTours";
import { DESTINATION_FAQ_BY_ID, WINE_TOUR_FAQ_BY_ID, getFaqForTour } from "@/content/seo-faq";
import { SIGNATURE_SEO } from "@/content/signature-seo";

/**
 * Snippet quality locks for the US market: Google truncates titles past ~60
 * characters and descriptions past ~165, and a short description wastes the
 * snippet. These ranges keep every Signature tour readable in US results.
 */
describe("Signature snippet lengths stay inside Google's US display window", () => {
  for (const tour of signatureTours) {
    it(`${tour.id} has a 45–62 character title and a 120–165 character description`, () => {
      const title = SIGNATURE_SEO[tour.id]?.title ?? tour.seoTitle ?? tour.title;
      expect(title.length).toBeGreaterThanOrEqual(45);
      expect(title.length).toBeLessThanOrEqual(62);

      const description = SIGNATURE_SEO[tour.id]?.description ?? tour.seoDescription ?? "";
      expect(description.length).toBeGreaterThanOrEqual(120);
      expect(description.length).toBeLessThanOrEqual(165);
    });
  }
});

describe("Every Signature has a unique US purchase-intent target", () => {
  it("covers the complete live catalogue without duplicate snippets", () => {
    const ids = signatureTours.map((tour) => tour.id);
    expect(Object.keys(SIGNATURE_SEO).sort()).toEqual([...ids].sort());
    expect(new Set(ids.map((id) => SIGNATURE_SEO[id]?.title)).size).toBe(ids.length);
    expect(new Set(ids.map((id) => SIGNATURE_SEO[id]?.description)).size).toBe(ids.length);
    expect(new Set(ids.map((id) => SIGNATURE_SEO[id]?.primaryKeyword)).size).toBe(ids.length);
    expect(new Set(ids.map((id) => SIGNATURE_SEO[id]?.h1)).size).toBe(ids.length);
    expect(new Set(ids.map((id) => SIGNATURE_SEO[id]?.opening)).size).toBe(ids.length);
  });

  for (const tour of signatureTours) {
    it(`${tour.id} names a real primary query and supporting intent`, () => {
      const seo = SIGNATURE_SEO[tour.id];
      expect(seo).toBeTruthy();
      expect(seo?.primaryKeyword.length).toBeGreaterThan(5);
      expect(seo?.supportingKeywords.length).toBeGreaterThanOrEqual(2);
      expect(seo?.h1.length).toBeGreaterThan(20);
      expect(seo?.opening.length).toBeGreaterThan(90);
    });
  }
});

describe("Every Signature tour ships its own US-intent FAQ overlay", () => {
  for (const tour of signatureTours) {
    it(`${tour.id} answers destination-specific questions before the shared FAQ`, () => {
      const overlay = WINE_TOUR_FAQ_BY_ID[tour.id] ?? DESTINATION_FAQ_BY_ID[tour.id] ?? [];
      expect(overlay.length).toBeGreaterThanOrEqual(2);
      // Overlay questions must lead the FAQPage schema so the specific answer
      // is the one Google can surface as a rich result.
      const faq = getFaqForTour(tour.id);
      expect(faq[0]?.q).toBe(overlay[0]?.q);
      for (const item of overlay) {
        expect(item.a.length).toBeGreaterThan(60);
      }
    });
  }
});


describe("Commercial signature snippet accuracy", () => {
  it("distinguishes a private coastal day from an exclusive boat charter", () => {
    const seo = SIGNATURE_SEO["arrabida-boat"];
    expect(seo.title).toContain("Day Tour with Boat Ride");
    expect(seo.description).toContain("included Sesimbra coastal boat ride");
    expect(seo.h1).not.toMatch(/private.*boat tour/i);
  });
  it("keeps the wine routes distinct and states their actual inclusions", () => {
    expect(SIGNATURE_SEO["arrabida-wine-allinclusive"].description).toContain("2 selected wineries");
    expect(SIGNATURE_SEO["arrabida-wine-allinclusive"].description).toContain("traditional lunch");
    expect(SIGNATURE_SEO["evora-alentejo"].description).toContain("Lunch at your own expense");
    expect(SIGNATURE_SEO["roman-heritage-alentejo"].primaryKeyword).toBe("alentejo talha wine tour");
  });
  it("distinguishes artisan workshop search intent", () => {
    expect(SIGNATURE_SEO["tiles-workshop"].description).toContain("tile firing and shipping included");
    expect(SIGNATURE_SEO["azeitao-cheese"].primaryKeyword).toBe("azeitao cheese making workshop");
  });
});


describe("Remaining public Signature snippet accuracy", () => {
  it("distinguishes the coastal picnic from other generic day trips", () => {
    const seo = SIGNATURE_SEO["wild-beaches-picnic"];
    expect(seo.primaryKeyword).toBe("arrabida beach picnic from lisbon");
    expect(seo.description).toContain("Beach stops depend on sea and weather conditions");
    expect(seo.description).not.toMatch(/kayak|small.group/i);
  });
  it("communicates Sintra ticket choice rather than promising every attraction", () => {
    expect(SIGNATURE_SEO["sintra-cascais"].description).toContain("two palace tickets or one palace plus a Colares wine visit");
  });
  it("communicates verified inclusions without altering protected titles", () => {
    expect(SIGNATURE_SEO["troia-comporta"].description).toContain("Roman ruins admission");
    expect(SIGNATURE_SEO["tomar-coimbra"].description).toContain("Joanina Library timed entry");
    expect(SIGNATURE_SEO["southwest-vicentine-coast"].description).toContain("local guide and pickup");
  });
});
