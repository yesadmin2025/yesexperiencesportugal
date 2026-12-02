import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { LOCAL_STORIES_ARTICLES } from "@/content/local-stories-articles";
import { signatureTours } from "@/data/signatureTours";
import { LISBON_REGIONS } from "@/content/lisbon-regions";
import { SIGNATURE_SEO } from "@/content/signature-seo";

function article(slug: string) {
  const found = LOCAL_STORIES_ARTICLES.find((a) => a.slug === slug);
  expect(found, `missing article ${slug}`).toBeTruthy();
  return found!;
}

describe("Meta description length locks (snippet quality)", () => {
  it("keeps the Arrábida wine tour description between 120 and 165 characters", () => {
    const tour = signatureTours.find((t) => t.id === "arrabida-wine-allinclusive");
    expect(tour).toBeTruthy();
    const description = tour!.seoDescription ?? "";
    expect(description.length).toBeGreaterThanOrEqual(120);
    expect(description.length).toBeLessThanOrEqual(165);
  });

  it("keeps the Sesimbra guide description between 120 and 165 characters", () => {
    const description = article("what-to-do-in-sesimbra").metaDescription;
    expect(description.length).toBeGreaterThanOrEqual(120);
    expect(description.length).toBeLessThanOrEqual(165);
  });
});

describe("Signature commercial intent and editorial accuracy", () => {
  const revised = ["wild-beaches-picnic", "arrabida-boat", "tiles-workshop", "azeitao-cheese", "sintra-cascais", "evora-alentejo", "fatima-nazare-obidos", "roman-heritage-alentejo"];

  it("uses concise, distinct snippets for the revised experiences", () => {
    const descriptions = revised.map((id) => SIGNATURE_SEO[id].description);
    expect(new Set(descriptions).size).toBe(revised.length);
    for (const description of descriptions) {
      expect(description.length).toBeGreaterThanOrEqual(120);
      expect(description.length).toBeLessThanOrEqual(165);
      expect(description).toMatch(/private/i);
    }
  });

  it("distinguishes the beach picnic, cheese workshop and talha routes", () => {
    expect(SIGNATURE_SEO["wild-beaches-picnic"].primaryKeyword).toContain("beach picnic");
    expect(SIGNATURE_SEO["azeitao-cheese"].primaryKeyword).toContain("cheese making");
    expect(SIGNATURE_SEO["roman-heritage-alentejo"].primaryKeyword).toContain("talha wine");
    expect(SIGNATURE_SEO["wild-beaches-picnic"].description).toContain("by car");
    expect(SIGNATURE_SEO["roman-heritage-alentejo"].description).toContain("winery lunch included");
    expect(SIGNATURE_SEO["evora-alentejo"].description).toContain("lunch at own expense");
  });

  it("retains the existing Sintra package and removes the conflicting Roman duration note", () => {
    const sintra = signatureTours.find((tour) => tour.id === "sintra-cascais");
    const roman = signatureTours.find((tour) => tour.id === "roman-heritage-alentejo");
    expect(sintra?.notes?.join(" ")).toContain("or two palace tickets per person");
    expect(roman?.durationHours).toBe("8–9h");
    expect(roman?.notes?.join(" ")).not.toContain("10–12h");
  });

  it("includes the distinct Roman Talha experience in the existing wine-context links", () => {
    const source = readFileSync("src/components/tours/TourContextLinks.tsx", "utf8");
    const ids = source.match(/const WINE_TOUR_IDS = new Set\(\[([^\]]+)\]\)/)?.[1] ?? "";
    expect(ids).toContain('"roman-heritage-alentejo"');
    expect(source).toContain('to="/lisbon-wine-tours"');
  });
});

describe("Internal link hygiene in Local Stories", () => {
  const allLinkText = LOCAL_STORIES_ARTICLES.flatMap((a) => [
    ...a.sections.map((s) => s.body),
    ...(a.relatedReads ?? []).map((r) => r.path),
  ]).join("\n");

  it("never renders internal links carrying guide attribution parameters", () => {
    expect(allLinkText).not.toContain("?ref=guide");
    expect(allLinkText).not.toContain("ref_slot");
  });

  it("supports the Arrábida boat experience from the Sesimbra guide", () => {
    const body = article("what-to-do-in-sesimbra")
      .sections.map((s) => s.body)
      .join("\n");
    const occurrences = body.split("](/tours/arrabida-boat)").length - 1;
    expect(occurrences).toBe(1);
  });
});

describe("Wine intent split contract", () => {
  const guidePath = "/local-stories/best-wine-tours-from-lisbon";
  const commercialPath = "/lisbon-wine-tours";

  it("keeps the guide owning best-wine comparison intent without changing protected signals", () => {
    const guide = article("best-wine-tours-from-lisbon");
    expect(guide.title).toBe("Best Wine Tours from Lisbon: Arrábida or Alentejo? | YES");
    expect(guide.metaDescription).toBe("Compare Arrábida, Azeitão and Alentejo wine tours from Lisbon: driving time, wineries, food, hotel pickup and links to live tour dates and prices.");
    expect(guide.h1).toBe("Best Wine Tours from Lisbon: Which Private Day to Choose");
    expect(guide.datePublished).toBe("2026-07-24");
    expect(guide.dateModified).toBe("2026-11-21");
    expect(guide.sections[0]).toMatchObject({
      heading: "The short answer: which wine tour from Lisbon is best?",
    });
    expect(guide.title).toMatch(/^Best Wine Tours from Lisbon:/);
    expect(guide.sections[0].body).toContain("[private wine tours from Lisbon](/lisbon-wine-tours)");
    expect(guide.sections.map((section) => section.heading)).toContain(
      "How we compare the best wine tours from Lisbon.",
    );
    expect(guide.faq).toHaveLength(6);
    expect(guide.sections.map((section) => section.body).join("\n")).toContain(
      `[Lisbon wine tours](${commercialPath})`,
    );
  });

  it("restores only the approved Tróia and Comporta search title", () => {
    expect(SIGNATURE_SEO["troia-comporta"].title).toBe("Private Tróia & Comporta Day Trip from Lisbon");
  });

  it("keeps the commercial hub and guide distinct, self-canonical, and cross-linked", () => {
    const guide = article("best-wine-tours-from-lisbon");
    const guideBody = guide.sections.map((section) => section.body).join("\n");
    const routeSource = readFileSync("src/routes/lisbon-wine-tours.tsx", "utf8");

    expect(guidePath).not.toBe(commercialPath);
    expect(guideBody).toContain(`[Lisbon wine tours](${commercialPath})`);
    expect(routeSource).toContain("best wine tours from Lisbon");
    expect(routeSource).toContain("best-wine-tours-from-lisbon");
    expect(routeSource).toContain('const PATH = "/lisbon-wine-tours"');
    expect(routeSource).toContain("links: [{ rel: \"canonical\", href: PAGE_URL }]");
  });

  it("keeps the Lisbon wine booking hub focused on bookable wine-led experiences", () => {
    const source = readFileSync("src/routes/lisbon-wine-tours.tsx", "utf8");
    const ids = source.match(/const WINE_IDS = \[([\s\S]*?)\] as const;/)?.[1] ?? "";
    for (const tour of [
      "arrabida-wine-allinclusive",
      "azeitao-cheese",
      "evora-alentejo",
      "roman-heritage-alentejo",
    ]) {
      expect(ids).toContain(`"${tour}"`);
    }
    expect(ids).not.toMatch(/tiles-workshop|sintra-cascais/);
    expect(source).toContain("Lunch is included only");
    expect(source).toContain("Private wine tours from Lisbon to Arrábida, Azeitão and Alentejo");
  });

  it("keeps the requested wine-source pages to one contextual guide link each", () => {
    const guide = article("best-wine-tours-from-lisbon");
    expect(guide.sections.map((section) => section.body).join("\n")).toContain(
      "/tours/arrabida-wine-allinclusive",
    );

    const setubalBody = article("setubal-wine-guide")
      .sections.map((section) => section.body)
      .join("\n");
    expect(setubalBody.split(`](${guidePath})`).length - 1).toBe(1);

    const arrabidaRegion = LISBON_REGIONS.find((region) => region.path === "/private-tours-arrabida-sesimbra");
    const azeitaoRegion = LISBON_REGIONS.find((region) => region.path === "/private-tours-azeitao-setubal");
    expect(arrabidaRegion?.guideLink?.anchor).toBe("compare wine days from Lisbon");
    expect(azeitaoRegion?.guideLink?.anchor).toBe("which Lisbon wine day suits you");
  });

  it("keeps article copy clean of retired proof, small-group positioning and guaranteed-winery claims", () => {
    const guideText = [
      article("best-wine-tours-from-lisbon").standfirst,
      ...article("best-wine-tours-from-lisbon").sections.map((section) => section.body),
      ...(article("best-wine-tours-from-lisbon").faq ?? []).flatMap((item) => [item.q, item.a]),
    ].join("\n");
    expect(guideText).not.toMatch(/700\+/);
    expect(guideText).not.toMatch(/small-group/i);
    expect(guideText).not.toMatch(/guaranteed wineries|wineries are guaranteed|guaranteed winery/i);
  });
});
